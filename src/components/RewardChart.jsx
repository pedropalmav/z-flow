import { useMemo, useState, useCallback, useEffect } from 'react'

function MaximizeIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
    </svg>
  )
}

function MinimizeIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3v5H3M21 8h-5V3M3 16h5v5M16 21v-5h5"/>
    </svg>
  )
}

// Fixed drawing surface; margins leave room for the axes and their tick labels
// (wide on the left for y values, tall on the bottom for x values). The SVG
// scales to the panel width, which is ~1:1 with these viewBox units.
const VB_W = 240
const VB_H = 132
const M = { top: 10, right: 12, bottom: 24, left: 42 }
const PLOT_W = VB_W - M.left - M.right
const PLOT_H = VB_H - M.top - M.bottom
const PLOT_BOTTOM = M.top + PLOT_H

const CURRENT_COLOR = '#f59e0b' // matches the graph's isCurrent highlight

// "Nice" axis step (1/2/5 × 10ⁿ) so ticks land on round numbers.
function niceStep(span, count) {
  const raw = span / count
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const norm = raw / mag
  const nice = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10
  return nice * mag
}

// Evenly spaced "nice" reward ticks covering the (padded) domain [lo, hi], with
// the decimal precision needed to keep adjacent labels distinct. Adapts to tiny
// reward ranges (~1e-2) instead of collapsing to a single 2-decimal value.
function yAxisTicks(rMin, rMax, lo, hi) {
  if (!(rMax - rMin > 1e-9)) {
    // Constant reward: one reference tick, with a couple of significant decimals.
    const d = Math.min(4, Math.max(2, 1 - Math.floor(Math.log10(Math.abs(rMin) || 1))))
    return { ticks: [rMin], fmt: (v) => v.toFixed(d) }
  }
  const step = niceStep(hi - lo, 4)
  const start = Math.ceil(lo / step - 1e-6) * step
  const ticks = []
  for (let v = start; v <= hi + step * 1e-6; v += step) ticks.push(Math.round(v / step) * step)
  const d = Math.min(4, Math.max(0, -Math.floor(Math.log10(step))))
  return { ticks, fmt: (v) => v.toFixed(d) }
}

// Evenly spaced integer timestep ticks across [tMin, tMax] on a "nice" step.
function xAxisTicks(tMin, tMax, count = 4) {
  if (tMax <= tMin) return [tMin]
  const step = Math.max(1, Math.round(niceStep(tMax - tMin, count)))
  const start = Math.ceil(tMin / step) * step
  const ticks = []
  for (let v = start; v <= tMax + 1e-9; v += step) ticks.push(v)
  return [...new Set(ticks)]
}

// Compact reward-vs-timestep line chart for the Trajectory Builder. Grows one
// point per step; the amber marker tracks the current step, and hovering the
// plot reveals the reward at the nearest step. `data` is an ordered array of
// { t, reward }.
export function RewardChart({ data, currentStep, shifted = false }) {
  const [hoverIdx, setHoverIdx] = useState(null)
  const [fullscreen, setFullscreen] = useState(false)

  // Escape leaves fullscreen (matches the observation window).
  useEffect(() => {
    if (!fullscreen) return
    const onKey = (e) => { if (e.key === 'Escape') setFullscreen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fullscreen])

  const geom = useMemo(() => {
    if (!data || data.length === 0) return null
    const pts = [...data].sort((a, b) => a.t - b.t)

    let tMin = Infinity, tMax = -Infinity, rMin = Infinity, rMax = -Infinity
    for (const p of pts) {
      if (p.t < tMin) tMin = p.t
      if (p.t > tMax) tMax = p.t
      if (p.reward < rMin) rMin = p.reward
      if (p.reward > rMax) rMax = p.reward
    }
    // Pad the reward range so a flat series still has vertical breathing room.
    const rSpan = Math.max(rMax - rMin, 1e-6)
    const rPad = rSpan * 0.1
    const yLo = rMin - rPad
    const yHi = rMax + rPad
    const tSpan = Math.max(tMax - tMin, 1e-6)

    const x = (t) => M.left + ((t - tMin) / tSpan) * PLOT_W
    const y = (r) => M.top + (1 - (r - yLo) / (yHi - yLo)) * PLOT_H

    return { pts, tMin, tMax, rMin, rMax, yLo, yHi, tSpan, x, y }
  }, [data])

  // Map a mouse position to the nearest data point (by timestep).
  const onMove = useCallback((e) => {
    if (!geom) return
    const rect = e.currentTarget.getBoundingClientRect()
    const vbX = ((e.clientX - rect.left) / rect.width) * VB_W
    const tHover = geom.tMin + ((vbX - M.left) / PLOT_W) * geom.tSpan
    let best = 0, bestD = Infinity
    geom.pts.forEach((p, i) => {
      const d = Math.abs(p.t - tHover)
      if (d < bestD) { bestD = d; best = i }
    })
    setHoverIdx(best)
  }, [geom])

  const onLeave = useCallback(() => setHoverIdx(null), [])

  if (!geom) return null

  const { pts, tMin, tMax, yLo, yHi, x, y } = geom
  const polyline = pts.map((p) => `${x(p.t)},${y(p.reward)}`).join(' ')
  const showZero = yLo <= 0 && yHi >= 0
  const last = pts[pts.length - 1]

  // Current-step marker: use currentStep when in range, else fall back to the
  // latest point so the cursor always has a home.
  const markerT = (currentStep != null && currentStep >= tMin && currentStep <= tMax)
    ? currentStep
    : last.t
  const markerPt = pts.find((p) => p.t === markerT) ?? last
  const markerX = x(markerT)

  const hoverPt = hoverIdx != null ? pts[hoverIdx] : null

  // Tooltip box, clamped inside the plot and flipped to whichever side has room.
  let tip = null
  if (hoverPt) {
    const label = `t=${hoverPt.t}  r=${hoverPt.reward.toFixed(4)}`
    const tipW = 7 + label.length * 4.6
    const tipH = 15
    const px = x(hoverPt.t)
    const py = y(hoverPt.reward)
    let tipX = px + 6
    if (tipX + tipW > VB_W - 2) tipX = px - 6 - tipW
    let tipY = py - tipH - 4
    if (tipY < M.top) tipY = py + 4
    tip = { label, tipW, tipH, tipX, tipY, cx: tipX + tipW / 2, cy: tipY + tipH / 2 }
  }

  const { ticks: yTicks, fmt: yFmt } = yAxisTicks(geom.rMin, geom.rMax, yLo, yHi)
  const xTicks = xAxisTicks(tMin, tMax)

  return (
    <>
      {fullscreen && (
        <div
          onClick={() => setFullscreen(false)}
          style={{ position: 'absolute', inset: 0, zIndex: 19, background: 'rgba(0,0,0,0.45)' }}
        />
      )}

      <div style={fullscreen ? {
        position: 'absolute',
        top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 'min(80vw, 760px)',
        zIndex: 20,
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
        overflow: 'hidden',
        fontFamily: 'inherit',
      } : {
        position: 'absolute',
        bottom: 12,
        right: shifted ? 284 : 12,
        width: 240,
        zIndex: 12,
        background: 'var(--bg-surface)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        overflow: 'hidden',
        fontFamily: 'inherit',
      }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: fullscreen ? '8px 12px' : '6px 10px',
        borderBottom: '1px solid var(--border)',
      }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>
          reward
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 10, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
            r = {last.reward.toFixed(2)}
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); setFullscreen((v) => !v) }}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 18, height: 18,
              border: 'none', borderRadius: 3,
              background: 'transparent',
              color: 'var(--text-secondary)',
              cursor: 'pointer', padding: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-surface-hover)' }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
            title={fullscreen ? 'Minimize' : 'Maximize'}
          >
            {fullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
          </button>
        </div>
      </div>

      {/* Chart */}
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
      >
        {/* Y axis + ticks */}
        <line
          x1={M.left} x2={M.left}
          y1={M.top} y2={PLOT_BOTTOM}
          stroke="var(--border-strong)" strokeWidth={1}
        />
        {yTicks.map((v, i) => (
          <g key={`y${i}`}>
            <line
              x1={M.left - 3} x2={M.left}
              y1={y(v)} y2={y(v)}
              stroke="var(--border-strong)" strokeWidth={1}
            />
            <text
              x={M.left - 5} y={y(v)}
              textAnchor="end" dominantBaseline="central"
              fontSize={8} fontFamily="monospace" fill="var(--text-secondary)"
            >
              {yFmt(v)}
            </text>
          </g>
        ))}

        {/* X axis + ticks */}
        <line
          x1={M.left} x2={VB_W - M.right}
          y1={PLOT_BOTTOM} y2={PLOT_BOTTOM}
          stroke="var(--border-strong)" strokeWidth={1}
        />
        {xTicks.map((t, i) => (
          <g key={`x${i}`}>
            <line
              x1={x(t)} x2={x(t)}
              y1={PLOT_BOTTOM} y2={PLOT_BOTTOM + 3}
              stroke="var(--border-strong)" strokeWidth={1}
            />
            <text
              x={x(t)} y={PLOT_BOTTOM + 12}
              textAnchor="middle" dominantBaseline="central"
              fontSize={8} fontFamily="monospace" fill="var(--text-secondary)"
            >
              {t}
            </text>
          </g>
        ))}

        {/* Zero baseline (only when the range straddles zero) */}
        {showZero && (
          <line
            x1={M.left} x2={VB_W - M.right}
            y1={y(0)} y2={y(0)}
            stroke="var(--border-strong)" strokeWidth={1}
            strokeDasharray="3 3" strokeOpacity={0.6}
          />
        )}

        {/* Current-step cursor */}
        <line
          x1={markerX} x2={markerX}
          y1={M.top} y2={PLOT_BOTTOM}
          stroke={CURRENT_COLOR} strokeWidth={1} strokeOpacity={0.6}
        />

        {/* Reward series */}
        <polyline
          points={polyline}
          fill="none"
          stroke="var(--accent)" strokeWidth={1.5}
          strokeLinecap="round" strokeLinejoin="round"
        />

        <circle cx={markerX} cy={y(markerPt.reward)} r={2.5} fill={CURRENT_COLOR} />

        {/* Hover crosshair + highlighted point + tooltip */}
        {hoverPt && (
          <g pointerEvents="none">
            <line
              x1={x(hoverPt.t)} x2={x(hoverPt.t)}
              y1={M.top} y2={PLOT_BOTTOM}
              stroke="var(--text-secondary)" strokeWidth={1} strokeDasharray="2 2"
            />
            <circle
              cx={x(hoverPt.t)} cy={y(hoverPt.reward)} r={3}
              fill="var(--accent)" stroke="var(--bg-surface)" strokeWidth={1}
            />
            <rect
              x={tip.tipX} y={tip.tipY} width={tip.tipW} height={tip.tipH} rx={3}
              fill="var(--bg-surface)" stroke="var(--border)" strokeWidth={1}
            />
            <text
              x={tip.cx} y={tip.cy}
              textAnchor="middle" dominantBaseline="central"
              fontSize={8.5} fontFamily="monospace" fill="var(--text-primary)"
            >
              {tip.label}
            </text>
          </g>
        )}

        {/* Transparent capture layer for hover, painted last so it always
            receives the mouse across the whole plot area. */}
        <rect
          x={M.left} y={M.top} width={PLOT_W} height={PLOT_H}
          fill="transparent"
          onMouseMove={onMove}
          onMouseLeave={onLeave}
        />
      </svg>
      </div>
    </>
  )
}
