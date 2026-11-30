export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

/** Render layers. */
export const DEPTH = {
  floor: 0,
  furniture: 10,
  actors: 20,
  vehicles: 25,
  roofs: 30,
  overlay: 900,
  hud: 1000,
  dialogue: 1100,
  phone: 1200,
  cinematic: 1500,
} as const;

export const FONT = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  mono: '"Courier New", monospace',
} as const;

export const COLOR = {
  gold: '#e8c873',
  goldHex: 0xe8c873,
  text: '#f2efe8',
  dim: '#9a968d',
  panel: 0x0e0f12,
  panelEdge: 0x3a3426,
} as const;
