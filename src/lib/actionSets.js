// Per-environment control schemes for live mode.
//
// `idx` MUST match the environment's own action indexing on the backend
// (the value sent as `action_idx` and one-hotted into the action vector).
// `keys` are the KeyboardEvent.key values that trigger the action; `key` is
// the short label shown on the button (first/primary binding).

// MiniGrid goal-grid envs (random_goal / fixed_goal): 7 discrete actions.
const MINIGRID = {
  id: 'minigrid',
  actions: [
    { label: 'Turn Left', key: '←', keys: ['ArrowLeft'], idx: 0 },
    { label: 'Turn Right', key: '→', keys: ['ArrowRight'], idx: 1 },
    { label: 'Forward', key: '↑', keys: ['ArrowUp'], idx: 2 },
    { label: 'Pickup', key: 'P', keys: ['p'], idx: 3 },
    { label: 'Drop', key: 'D', keys: ['d'], idx: 4 },
    { label: 'Toggle', key: 'Space', keys: [' '], idx: 5 },
    { label: 'Done', key: '↵', keys: ['Enter'], idx: 6 },
  ],
  // Reset keyboard shortcut is free (no action binds 'r').
  resetShortcut: 'R',
}

// Crafter: 17 discrete actions in the canonical order reported by
// `crafter.Env().action_names`. Movement uses WASD (Crafter convention) with
// arrow keys as aliases; crafting is on the number row. Note that 'r' and 'f'
// are Crafter actions here (place_stone / place_furnace), so they take
// priority over z-flow's global reset/fullscreen shortcuts in Crafter mode —
// use the Reset button and the observation Maximize button instead.
const CRAFTER = {
  id: 'crafter',
  actions: [
    { label: 'Noop', key: '·', keys: ['`'], idx: 0 },
    { label: 'Left', key: 'A', keys: ['a', 'ArrowLeft'], idx: 1 },
    { label: 'Right', key: 'D', keys: ['d', 'ArrowRight'], idx: 2 },
    { label: 'Up', key: 'W', keys: ['w', 'ArrowUp'], idx: 3 },
    { label: 'Down', key: 'S', keys: ['s', 'ArrowDown'], idx: 4 },
    { label: 'Do', key: 'Space', keys: [' '], idx: 5 },
    { label: 'Sleep', key: 'Tab', keys: ['Tab'], idx: 6 },
    { label: 'Place Stone', key: 'R', keys: ['r'], idx: 7 },
    { label: 'Place Table', key: 'T', keys: ['t'], idx: 8 },
    { label: 'Place Furnace', key: 'F', keys: ['f'], idx: 9 },
    { label: 'Place Plant', key: 'G', keys: ['g'], idx: 10 },
    { label: 'Wood Pickaxe', key: '1', keys: ['1'], idx: 11 },
    { label: 'Stone Pickaxe', key: '2', keys: ['2'], idx: 12 },
    { label: 'Iron Pickaxe', key: '3', keys: ['3'], idx: 13 },
    { label: 'Wood Sword', key: '4', keys: ['4'], idx: 14 },
    { label: 'Stone Sword', key: '5', keys: ['5'], idx: 15 },
    { label: 'Iron Sword', key: '6', keys: ['6'], idx: 16 },
  ],
  // 'r' is place_stone in Crafter; the reset shortcut is unavailable here.
  resetShortcut: null,
}

// Choose the control scheme from the backend's `metadata.env` (e.g.
// "crafter_reward", "random_goal"). Defaults to MiniGrid for unknown envs.
export function getActionSet(envName) {
  if (typeof envName === 'string' && envName.toLowerCase().startsWith('crafter')) {
    return CRAFTER
  }
  return MINIGRID
}

// Flatten an action set into a { KeyboardEvent.key -> action idx } lookup.
export function buildKeyMap(actionSet) {
  const map = {}
  for (const action of actionSet.actions) {
    for (const k of action.keys) map[k] = action.idx
  }
  return map
}
