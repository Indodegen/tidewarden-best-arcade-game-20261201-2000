// TIDEWARDEN tuning: every number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. The Heart Coral sits at the bottom centre; ink eels spiral in from
// the edges toward it, and the Tidewarden swims anywhere to shoot them down.

export const FIELD = { width: 1280, height: 720, sandY: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The Heart Coral the player protects: its centre and the radius eels must reach to bite. */
export const CORAL = { x: 640, y: 612, radius: 64 };

export const PLAYER = {
  radius: 17,
  speed: 370,
  /** Seconds of mercy after the coral is bitten, during which eels cannot bite again. */
  coralGrace: 1.0,
};

export const BULLET = {
  radius: 6,
  speed: 760,
  /** Seconds between shots while the trigger is held. */
  interval: 0.14,
};

export const LIVES = 3;

/** One eel kind: hit points, swim speed, body radius and the base points it pays. */
export const EEL = {
  normal: { hp: 1, speed: 64, radius: 16, points: 10 },
  swift: { hp: 1, speed: 108, radius: 12, points: 15 },
  armored: { hp: 2, speed: 50, radius: 21, points: 20 },
  splitter: { hp: 1, speed: 58, radius: 18, points: 15 },
  mini: { hp: 1, speed: 86, radius: 9, points: 5 },
};

/** How many eels a wave throws, and how fast they arrive. */
export const WAVE = {
  baseCount: 6,
  perWave: 4,
  /** Seconds between spawns at wave 1, shrinking each wave to this floor. */
  spawnInterval: 0.95,
  spawnShrink: 0.07,
  minSpawnInterval: 0.3,
  /** Speed multiplier per wave after the first. */
  speedPerWave: 0.05,
  /** Seconds of calm between one wave's last eel and the next wave's banner. */
  lull: 3.0,
  swiftFrom: 2,
  armoredFrom: 3,
  splitterFrom: 4,
};

/** Risk pays: a kill close to the coral earns up to this many bonus points. */
export const PROXIMITY_BONUS = 40;
/** Combo multiplier grows 0.25 per hit in a row, capped here; a missed shot resets it. */
export const COMBO_STEP = 0.25;
export const COMBO_MAX = 5;

/** A pearl drifts in this often, alternating bomb and heart. */
export const PEARL = { interval: 17, radius: 16, drift: 26 };

/** Pool sizes, allocated once at boot; nothing in the loop allocates after that. */
export const POOL = { eels: 48, bullets: 64, particles: 256, pearls: 4 };

export const PALETTE = {
  deep: '#06283d',
  waterTop: '#0e6f8e',
  waterMid: '#0a4d68',
  waterDeep: '#06283d',
  sand: '#c9a86a',
  sandDark: '#a8854e',
  ray: 'rgba(140, 230, 255, 0.10)',
  coral: '#ff6f91',
  coralHot: '#ff9e5e',
  coralHurt: '#8e4a5e',
  coralGlow: 'rgba(255, 111, 145, 0.35)',
  eel: '#241a33',
  eelBelly: '#3d2b52',
  eelEye: '#ffe066',
  ink: 'rgba(40, 24, 60, 0.55)',
  diver: '#ffd166',
  diverSuit: '#118ab2',
  bubble: 'rgba(190, 240, 255, 0.85)',
  bullet: '#7df9ff',
  pearl: '#fff3f8',
  pearlRing: '#ffb3d9',
  heart: '#ff5d8f',
  heartEmpty: '#3a2b3d',
  text: '#f4feff',
  muted: '#bfe8ef',
  panel: 'rgba(4, 32, 48, 0.82)',
  banner: '#ffe066',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'tidewarden.best';
