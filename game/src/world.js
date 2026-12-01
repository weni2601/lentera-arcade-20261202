// The world: one lantern, falling fireflies to catch, embers to dodge. Everything
// advances in fixed 1/60 s steps from a seeded random stream, so the same seed and
// the same inputs always give the same game — that is what makes the screenshot
// scenes repeatable. No clock, no environment reads, no network: pure rules.

import { COMBO, EMBER, FIELD, FLY, GOLD, LANTERN, LIVES, POOL_SIZE, WAVE } from './config.js';
import { range } from './random.js';

export const KIND_FLY = 'fly';
export const KIND_GOLD = 'gold';
export const KIND_EMBER = 'ember';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_CATCH = 8;
export const EVENT_GRAZE = 16;
export const EVENT_GOLD = 32;

const GRAZE_EDGE = 0.22;
const NEAR_MISS = 34;

export function createWorld(random) {
  const world = { state: null, random };

  function freshState() {
    return {
      time: 0,
      elapsed: 0,
      wave: 1,
      score: 0,
      combo: 0,
      bestCombo: 0,
      lives: LIVES,
      player: {
        x: (FIELD.width - LANTERN.width) / 2,
        y: LANTERN.y,
        width: LANTERN.width,
        height: LANTERN.height,
        invuln: 0,
        dashTime: 0,
        dashCooldown: 0,
        moving: 0,
      },
      items: [],
      popups: [],
      particles: [],
      shake: 0,
      flyTimer: 0.6,
      emberTimer: 1.4,
      over: false,
    };
  }

  world.reset = function reset() {
    world.state = freshState();
  };

  function waveOf(elapsed) {
    return Math.min(Math.floor(elapsed / WAVE.seconds) + 1, WAVE.max);
  }

  function spawnInterval(base, scale, min, wave) {
    return Math.max(min, base * Math.pow(scale, wave - 1));
  }

  function spawnItem(kind, x, y, wave) {
    const state = world.state;
    let item = null;
    for (let i = 0; i < state.items.length; i += 1) {
      if (!state.items[i].active) { item = state.items[i]; break; }
    }
    if (item === null) {
      if (state.items.length >= POOL_SIZE) return;
      item = {};
      state.items.push(item);
    }
    const speed = kind === KIND_EMBER
      ? EMBER.speed + EMBER.speedPerWave * (wave - 1)
      : kind === KIND_GOLD ? GOLD.speed : FLY.speed + FLY.speedPerWave * (wave - 1);
    item.active = true;
    item.kind = kind;
    item.x0 = x;
    item.x = x;
    item.y = y;
    item.r = kind === KIND_EMBER ? EMBER.radius : kind === KIND_GOLD ? GOLD.radius : FLY.radius;
    item.vy = speed * range(random, 0.9, 1.1);
    item.phase = random() * Math.PI * 2;
    item.swayFreq = 0;
    item.swayAmp = 0;
    if (wave >= 2 && kind !== KIND_EMBER) {
      item.swayAmp = range(random, 26, 64);
      item.swayFreq = range(random, 1.4, 2.4);
    }
    if (wave >= 3 && kind === KIND_EMBER) {
      item.swayAmp = range(random, 20, 55);
      item.swayFreq = range(random, 1.2, 2.0);
    }
    item.spin = random() * Math.PI * 2;
    item.grazed = false;
  }

  function spawnWave(wave) {
    const state = world.state;
    // A cluster now and then from wave 3: a little arc of fireflies at once.
    if (wave >= 3 && random() < 0.25) {
      const cx = range(random, 140, FIELD.width - 140);
      const n = 3 + Math.floor(random() * 3);
      for (let i = 0; i < n; i += 1) {
        spawnItem(KIND_FLY, cx + (i - (n - 1) / 2) * 44, -20 - Math.abs(i - (n - 1) / 2) * 26, wave);
      }
      return;
    }
    const roll = random();
    const kind = roll < GOLD.chance ? KIND_GOLD : KIND_FLY;
    spawnItem(kind, range(random, 30, FIELD.width - 30), -24, wave);
  }

  function spawnEmber(wave) {
    spawnItem(KIND_EMBER, range(random, 30, FIELD.width - 30), -24, wave);
  }

  function addPopup(x, y, text, color) {
    const state = world.state;
    state.popups.push({ x, y, text, color, t: 0, life: 0.95 });
    if (state.popups.length > 24) state.popups.shift();
  }

  function burst(x, y, color, n) {
    const state = world.state;
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = range(random, 40, 190);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: range(random, 0.35, 0.7), color, size: range(random, 2, 4.5) });
    }
    if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
  }

  function multiplier(combo) {
    return 1 + Math.min(Math.floor(combo / COMBO.perMultiplier), COMBO.maxMultiplier - 1);
  }

  function catchItem(item, events) {
    const state = world.state;
    const player = state.player;
    const edge = item.x < player.x + player.width * GRAZE_EDGE || item.x > player.x + player.width * (1 - GRAZE_EDGE);
    const mult = multiplier(state.combo);
    let points = (item.kind === KIND_GOLD ? GOLD.points : FLY.points) * mult;
    let kind = EVENT_CATCH;
    if (edge) {
      points *= 2;
      state.combo += 2;
      kind = EVENT_GRAZE;
      addPopup(item.x, item.y - 18, `GRAZE +${points}`, '#ffe9a8');
    } else {
      state.combo += 1;
      addPopup(item.x, item.y - 18, `+${points}`, '#eaffb0');
    }
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    state.score += points;
    burst(item.x, item.y, item.kind === KIND_GOLD ? '#ffd94a' : '#d8ff5e', item.kind === KIND_GOLD ? 14 : 9);
    if (item.kind === KIND_GOLD) kind |= EVENT_GOLD;
    item.active = false;
    return events | kind;
  }

  function hitEmber(item, events) {
    const state = world.state;
    const player = state.player;
    state.lives -= 1;
    state.combo = 0;
    player.invuln = LANTERN.invulnerable;
    state.shake = 0.4;
    burst(player.x + player.width / 2, player.y + player.height / 2, '#ff5a2a', 18);
    addPopup(player.x + player.width / 2, player.y - 26, state.lives > 0 ? 'TERKENA BARA!' : 'HABIS!', '#ff8a6b');
    item.active = false;
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  /** Advance the world one fixed step. `move` is -1, 0 or 1; `dash` is a one-frame edge. */
  world.step = function step(dt, move, dash) {
    const state = world.state;
    if (state.over) return EVENT_OVER;
    let events = 0;
    state.time += dt;
    state.elapsed += dt;

    const wave = waveOf(state.elapsed);
    if (wave !== state.wave) {
      state.wave = wave;
      events |= EVENT_WAVE;
      addPopup(FIELD.width / 2, 190, `WAVE ${wave}`, '#ffe9a8');
    }

    const player = state.player;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.dashTime > 0) player.dashTime -= dt;
    if (dash && player.dashCooldown <= 0) {
      player.dashTime = LANTERN.dashTime;
      player.dashCooldown = LANTERN.dashCooldown;
    }
    const speed = player.dashTime > 0 ? LANTERN.dashSpeed : LANTERN.speed;
    player.x = Math.min(FIELD.width - player.width, Math.max(0, player.x + move * speed * dt));
    player.moving = move;

    state.flyTimer -= dt;
    if (state.flyTimer <= 0) {
      spawnWave(state.wave);
      state.flyTimer = spawnInterval(FLY.interval, FLY.intervalScale, FLY.minInterval, state.wave);
    }
    state.emberTimer -= dt;
    if (state.emberTimer <= 0) {
      spawnEmber(state.wave);
      state.emberTimer = spawnInterval(EMBER.interval, EMBER.intervalScale, EMBER.minInterval, state.wave);
    }

    const top = player.y;
    const bottom = player.y + player.height;
    for (let i = 0; i < state.items.length; i += 1) {
      const item = state.items[i];
      if (!item.active) continue;
      const prevY = item.y;
      item.y += item.vy * dt;
      item.x = item.x0 + Math.sin((state.time + item.phase) * item.swayFreq) * item.swayAmp;
      item.spin += dt * 3;
      if (item.y - item.r > FIELD.height + 40) { item.active = false; continue; }

      if (item.kind === KIND_EMBER) {
        // A hit: the ember's core overlaps the lantern's core (a little forgiving).
        const core = item.r * 0.8;
        if (player.invuln <= 0
          && item.y + core > top + 6 && item.y - core < bottom - 6
          && item.x + core > player.x + 6 && item.x - core < player.x + player.width - 6) {
          events = hitEmber(item, events);
          if (state.over) break;
          continue;
        }
        // A near miss: it slips past the lantern's bottom edge, close but untouched.
        if (!item.grazed && prevY - item.r <= bottom && item.y - item.r > bottom) {
          const gap = item.x < player.x ? player.x - (item.x + item.r) : item.x > player.x + player.width ? (item.x - item.r) - (player.x + player.width) : 0;
          if (gap >= 0 && gap < NEAR_MISS) {
            item.grazed = true;
            state.combo += 1;
            state.score += COMBO.grazeBonus;
            addPopup(item.x, item.y - 16, `GRAZE +${COMBO.grazeBonus}`, '#ffc9a8');
            events |= EVENT_GRAZE;
          }
        }
      } else {
        // A catch: the firefly's centre enters the lantern's glow.
        if (item.y + item.r > top && item.y - item.r < bottom
          && item.x + item.r > player.x && item.x - item.r < player.x + player.width) {
          events = catchItem(item, events);
        }
      }
    }

    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const p = state.popups[i];
      p.t += dt;
      p.y -= 34 * dt;
      if (p.t >= p.life) state.popups.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      if (p.t >= p.life) state.particles.splice(i, 1);
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    return events;
  };

  world.multiplier = multiplier;
  world.reset();
  return world;
}
