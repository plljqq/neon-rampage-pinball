// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 120 updates a second, so a fast ball never tunnels. */
export const STEP = 1 / 120;

/** How many balls a game gives before it ends. */
export const BALLS = 3;

/** What each scoring event pays, before the multiplier. */
export const SCORE = {
  bumper: 100,
  bumperTop: 250,
  slingshot: 50,
  target: 300,
  ramp: 1500,
  bothTargets: 2000,
  ballSaved: 500,
};

/** How long the two targets stay down before they pop back up. */
export const TARGET_RESET = 6;

/** How long the ramp stays lit after both targets fall. */
export const RAMP_LIT = 8;

export const PALETTE = {
  backdrop: '#0b0d12',
  cabinet: '#151922',
  rail: '#2b3242',
  playfield: '#1a2030',
  playfieldDeep: '#141926',
  lane: '#202839',
  bumperLeft: '#4fc3f7',
  bumperTop: '#f2c94c',
  slingshot: '#e5534b',
  target: '#9b7bff',
  ramp: '#5ddba0',
  flipper: '#e8eef8',
  flipperEdge: '#8b93a3',
  ball: '#f4f7fb',
  ballShade: '#8b93a3',
  panel: '#1b2130',
  panelEdge: '#39435a',
  text: '#eef1f5',
  muted: '#8b93a3',
  gold: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-rampage.best';
