// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. LENTERA — Penjaga Kunang: catch the fireflies, dodge the embers.

export const FIELD = { width: 1280, height: 720, floorY: 648 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LANTERN = {
  width: 96,
  height: 64,
  speed: 580,
  dashSpeed: 1280,
  dashTime: 0.28,
  dashCooldown: 1.2,
  invulnerable: 1.6,
  y: 600,
};

export const LIVES = 3;

/** Seconds of play per wave; difficulty stops growing after the last wave. */
export const WAVE = { seconds: 14, max: 8 };

/** Falling things: fireflies to catch, embers to dodge, golden fireflies rare. */
export const FLY = {
  radius: 13,
  speed: 150,
  speedPerWave: 16,
  interval: 0.85,
  intervalScale: 0.9,
  minInterval: 0.34,
  points: 10,
};

export const GOLD = {
  radius: 17,
  speed: 120,
  chance: 0.07,
  points: 50,
};

export const EMBER = {
  radius: 15,
  speed: 210,
  speedPerWave: 22,
  interval: 1.5,
  intervalScale: 0.86,
  minInterval: 0.5,
  emberShare: 0.3,
};

/** Combo: every 6 catches raises the multiplier, up to x5. */
export const COMBO = { perMultiplier: 6, maxMultiplier: 5, grazeBonus: 5 };

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  skyTop: '#070b1d',
  skyBottom: '#182344',
  stars: '#cdd8ff',
  moon: '#f4ecd0',
  hillFar: '#101a33',
  hillNear: '#0b1226',
  ground: '#05070f',
  fly: '#d8ff5e',
  flyCore: '#f6ff9e',
  gold: '#ffd94a',
  goldCore: '#fff3b0',
  ember: '#ff5a2a',
  emberCore: '#ffb14a',
  lanternBody: '#ffcf6e',
  lanternGlow: '#ffb347',
  lanternRim: '#8a5a1e',
  text: '#f4f1e4',
  muted: '#9aa7c7',
  danger: '#ff6b4a',
  panel: 'rgba(8, 12, 28, 0.72)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lentera.best';
