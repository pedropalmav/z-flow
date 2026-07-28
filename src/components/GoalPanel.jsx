// The encoded image goal the agent is chasing (agent standing on the green
// square), plus a facing selector — the goal z depends on which direction the
// agent faces, so changing it re-encodes the goal on the backend.
// Directions follow MiniGrid's convention: 0=right, 1=down, 2=left, 3=up.
const DIRS = [
  { d: 3, label: '↑' },
  { d: 0, label: '→' },
  { d: 1, label: '↓' },
  { d: 2, label: '←' },
]

export function GoalPanel({ image, dir, onDirChange }) {
  if (!image) return null

  return (
    <div style={{
      position: 'absolute',
      top: 48,
      left: 224,
      width: 168,
      zIndex: 15,
      background: 'var(--bg-surface)',
      border: '1px solid var(--border)',
      borderRadius: 8,
      overflow: 'hidden',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      fontFamily: 'inherit',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '3px 8px',
        fontSize: 10, color: 'var(--text-secondary)',
        borderBottom: '1px solid var(--border)',
      }}>
        <span>goal · on square</span>
      </div>

      <img
        src={`data:image/png;base64,${image}`}
        alt="goal"
        draggable={false}
        style={{ width: '100%', display: 'block' }}
      />

      <div style={{ display: 'flex', gap: 4, padding: '6px 8px', justifyContent: 'center' }}>
        {DIRS.map(({ d, label }) => {
          const active = d === dir
          return (
            <button
              key={d}
              onClick={() => onDirChange(d)}
              title={`facing ${d}`}
              style={{
                width: 26, height: 22,
                borderRadius: 4,
                border: '1px solid var(--border)',
                cursor: 'pointer',
                fontSize: 12,
                fontFamily: 'inherit',
                background: active ? 'var(--accent)' : 'transparent',
                color: active ? 'var(--accent-fg)' : 'var(--text-primary)',
              }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'var(--bg-surface-hover)' }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent' }}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
