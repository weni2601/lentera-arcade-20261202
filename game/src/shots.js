// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (look ahead each way the lantern could move, keep clear of embers,
// chase the lowest firefly when that is safe), so the frame is what a real game
// looks like and the same seed always gives the same frame.

import { FIELD, LANTERN, STEP, WAVE } from './config.js';
import { createRandom } from './random.js';
import { EVENT_OVER, KIND_EMBER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const WAVE_TARGET = 5;
const WAVE_LIMIT_SECONDS = 240;

/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the play
 * scene's pilot looks well ahead and keeps all its lives; the end scene's looks only
 * a moment ahead, so it is caught out once the embers speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.2;
const HORIZON_WAVE = 0.12;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
/** Extra room, each side, it keeps between the lantern and an ember. */
const MARGIN = 12;

/** Seconds until moving in `direction` (-1, 0, 1) runs the lantern into an ember; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * LANTERN.speed * t));
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active || item.kind !== KIND_EMBER) continue;
      const y = item.y + item.vy * t;
      const fx = item.x0 + Math.sin((state.time + t + item.phase) * item.swayFreq) * item.swayAmp;
      const core = item.r * 0.8;
      if (y + core > player.y + 6 && y - core < player.y + player.height - 6
        && fx + core > x + 6 - MARGIN && fx - core < x + player.width - 6 + MARGIN) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest firefly (or the centre); else the one that is hit last. */
export function autopilot(state, horizon, ignoreGold) {
  const player = state.player;
  let target = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active || item.kind === KIND_EMBER) continue;
    if (ignoreGold && item.kind === 'gold') continue;
    if (target === null || item.y > target.y) target = item;
  }
  const aim = target === null ? FIELD.width / 2 : target.x;
  const centre = player.x + player.width / 2;
  const wanted = aim > centre + 8 ? 1 : aim < centre - 8 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let index = 0; index < DIRECTIONS.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, DIRECTIONS[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = DIRECTIONS[index];
    }
  }
  return best;
}

/** True when an ember is closing in just above the lantern. */
function emberClose(state) {
  const player = state.player;
  for (let i = 0; i < state.items.length; i += 1) {
    const item = state.items[i];
    if (item.active && item.kind === KIND_EMBER && item.y > player.y - 150 && item.y < player.y
      && item.x > player.x - 60 && item.x < player.x + player.width + 60) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Names: start (title), play (mid-game), wave (high wave, one life),
 * end (game over); any other name is start.
 */
export function stageShot(name, world) {
  const random = createRandom(99);
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      if (world.step(STEP, autopilot(world.state, HORIZON_PLAY, false), false) & EVENT_OVER) break;
    }
    return { screen: world.state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'wave') {
    // Play well until the target wave, then play badly (short sight + panic) until
    // exactly one life is left. Lives only fall one at a time and invulnerability
    // guards the gap between hits, so checking after every step cannot overshoot.
    let steps = 0;
    while (world.state.wave < WAVE_TARGET && steps < WAVE_LIMIT_SECONDS / STEP) {
      world.step(STEP, autopilot(world.state, HORIZON_PLAY, false), false);
      steps += 1;
    }
    steps = 0;
    while (world.state.lives > 1 && steps < WAVE_LIMIT_SECONDS / STEP) {
      let move = autopilot(world.state, HORIZON_WAVE, true);
      if (emberClose(world.state) && random() < 0.6) {
        move = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)];
      }
      if (world.step(STEP, move, false) & EVENT_OVER) break;
      steps += 1;
    }
    return { screen: world.state.lives === 0 ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // end: a short-sighted pilot that also panics when an ember closes in.
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    let move = autopilot(world.state, HORIZON_END, true);
    if (emberClose(world.state) && random() < 0.5) move = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)];
    if (world.step(STEP, move, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
