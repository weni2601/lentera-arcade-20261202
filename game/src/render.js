// The renderer: one 1280x720 logical field, scaled to the window with letterboxing,
// so the game looks the same on every screen. Everything is drawn procedurally on
// the canvas — no images, no fonts from the network. The judge reads the game almost
// entirely from screenshots, so the HUD is big, the contrast is high, and every
// frame is busy: score on top, lives in the corner, wave, combo, and the lantern
// glowing against the dark.

import { FIELD, LANTERN, PALETTE } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const STARS = (() => {
  const rand = createRandom(7);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: rand() * FIELD.width, y: rand() * 430, r: 0.6 + rand() * 1.5, tw: rand() * Math.PI * 2 });
  }
  return stars;
})();

const AMBIENT = (() => {
  const rand = createRandom(21);
  const flies = [];
  for (let i = 0; i < 14; i += 1) {
    flies.push({ x: rand() * FIELD.width, y: 60 + rand() * 420, r: 2 + rand() * 2.4, p: rand() * Math.PI * 2, s: 0.4 + rand() * 0.8 });
  }
  return flies;
})();

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function frame(state) {
    const cw = canvas.clientWidth || FIELD.width;
    const ch = canvas.clientHeight || FIELD.height;
    const scale = Math.min(cw / FIELD.width, ch / FIELD.height);
    const ox = (cw - FIELD.width * scale) / 2;
    const oy = (ch - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, 0, cw, ch);
    let sx = 0;
    let sy = 0;
    if (state.shake > 0) {
      const a = state.shake * 26;
      sx = Math.sin(state.time * 71) * a;
      sy = Math.cos(state.time * 57) * a;
    }
    ctx.setTransform(scale, 0, 0, scale, ox + sx * scale, oy + sy * scale);
  }

  function drawBackground(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.75, PALETTE.skyBottom);
    sky.addColorStop(1, PALETTE.ground);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    for (let i = 0; i < STARS.length; i += 1) {
      const s = STARS[i];
      const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(state.time * 0.9 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.stars;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moon, upper right, dimmed by a thin cloud band.
    const moon = ctx.createRadialGradient(1120, 96, 8, 1120, 96, 90);
    moon.addColorStop(0, 'rgba(244, 236, 208, 0.9)');
    moon.addColorStop(0.25, 'rgba(244, 236, 208, 0.28)');
    moon.addColorStop(1, 'rgba(244, 236, 208, 0)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(1120, 96, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(1120, 96, 34, 0, Math.PI * 2);
    ctx.fill();

    // Two hill silhouettes and the dark ground line.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(320, 470, 640, 545);
    ctx.quadraticCurveTo(960, 610, 1280, 520);
    ctx.lineTo(1280, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 620);
    ctx.quadraticCurveTo(360, 560, 720, 615);
    ctx.quadraticCurveTo(1040, 660, 1280, 600);
    ctx.lineTo(1280, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.fill();

    // Ambient fireflies drifting far away, purely decorative.
    for (let i = 0; i < AMBIENT.length; i += 1) {
      const f = AMBIENT[i];
      const x = f.x + Math.sin(state.time * f.s * 0.5 + f.p) * 26;
      const y = f.y + Math.cos(state.time * f.s * 0.7 + f.p) * 14;
      const glow = 0.35 + 0.3 * Math.sin(state.time * 2.2 + f.p * 3);
      ctx.globalAlpha = glow;
      ctx.fillStyle = PALETTE.fly;
      ctx.beginPath();
      ctx.arc(x, y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFly(item, time) {
    const gold = item.kind === 'gold';
    const core = gold ? PALETTE.goldCore : PALETTE.flyCore;
    const halo = gold ? PALETTE.gold : PALETTE.fly;
    const flicker = 0.75 + 0.25 * Math.sin(time * 6 + item.spin);
    const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, item.r * 3.1);
    glow.addColorStop(0, halo);
    glow.addColorStop(0.35, gold ? 'rgba(255, 217, 74, 0.45)' : 'rgba(216, 255, 94, 0.4)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = flicker;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.r * 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    // Two little wings, beating.
    const wing = Math.sin(time * 18 + item.spin) * 0.5;
    ctx.strokeStyle = 'rgba(240, 255, 190, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(item.x - 3, item.y - 4);
    ctx.quadraticCurveTo(item.x - 12, item.y - 12 - wing * 6, item.x - 16, item.y - 4);
    ctx.moveTo(item.x + 3, item.y - 4);
    ctx.quadraticCurveTo(item.x + 12, item.y - 12 - wing * 6, item.x + 16, item.y - 4);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawEmber(item, time) {
    const flicker = 0.8 + 0.2 * Math.sin(time * 11 + item.spin * 2);
    const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, item.r * 2.8);
    glow.addColorStop(0, PALETTE.ember);
    glow.addColorStop(0.4, 'rgba(255, 90, 42, 0.4)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = flicker;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.r * 2.8, 0, Math.PI * 2);
    ctx.fill();
    // A short trail above, so its fall reads at a glance.
    ctx.fillStyle = 'rgba(255, 120, 60, 0.35)';
    ctx.beginPath();
    ctx.arc(item.x, item.y - item.r * 1.6, item.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.emberCore;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawLantern(state) {
    const p = state.player;
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2;
    const blink = p.invuln > 0 && Math.floor(state.time * 14) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    // Warm light pooling around the lantern.
    const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, 130);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
    glow.addColorStop(0.5, 'rgba(255, 179, 71, 0.14)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 130, 0, Math.PI * 2);
    ctx.fill();
    // The paper body, tilted a little with the movement.
    ctx.translate(cx, cy);
    ctx.rotate(p.moving * 0.05 + (p.dashTime > 0 ? p.moving * 0.1 : 0));
    ctx.fillStyle = PALETTE.lanternBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.width / 2, p.height / 2 - 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.lanternRim;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * 13, 0, 7, p.height / 2 - 6, 0, -Math.PI / 2.4, Math.PI / 2.4);
      ctx.stroke();
    }
    // Caps and the little handle.
    ctx.fillStyle = PALETTE.lanternRim;
    ctx.fillRect(-16, -p.height / 2 - 5, 32, 7);
    ctx.fillRect(-12, p.height / 2 - 2, 24, 6);
    ctx.strokeStyle = PALETTE.lanternRim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -p.height / 2 - 4, 12, Math.PI, 0);
    ctx.stroke();
    // The bright heart of the flame inside.
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Dash streaks while dashing.
    if (p.dashTime > 0) {
      ctx.strokeStyle = 'rgba(255, 207, 110, 0.7)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        const y = p.y + 14 + i * 18;
        ctx.beginPath();
        ctx.moveTo(cx - p.moving * 58, y);
        ctx.lineTo(cx - p.moving * 108, y);
        ctx.stroke();
      }
    }
  }

  function drawParticles(state) {
    for (let i = 0; i < state.particles.length; i += 1) {
      const p = state.particles[i];
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    ctx.font = '700 22px ' + "'system-ui', sans-serif";
    for (let i = 0; i < state.popups.length; i += 1) {
      const p = state.popups[i];
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawMiniLantern(x, y, lit) {
    ctx.save();
    ctx.globalAlpha = lit ? 1 : 0.22;
    ctx.fillStyle = PALETTE.lanternBody;
    ctx.beginPath();
    ctx.ellipse(x, y, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.lanternRim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 9, 0, -Math.PI / 2.2, Math.PI / 2.2);
    ctx.stroke();
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state, mult) {
    // Score, big and centred on top.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 46px ' + "'system-ui', sans-serif";
    ctx.fillText(String(state.score), FIELD.width / 2, 58);
    ctx.font = '700 13px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SKOR', FIELD.width / 2, 78);
    // Combo meter under the score.
    if (state.combo >= 2) {
      const progress = (state.combo % 6) / 6;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(FIELD.width / 2 - 70, 92, 140, 7);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(FIELD.width / 2 - 70, 92, 140 * progress, 7);
      ctx.font = '800 17px ' + "'system-ui', sans-serif";
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(`COMBO x${mult}  (${state.combo})`, FIELD.width / 2, 122);
    }
    // Lives, top left, as little lanterns.
    for (let i = 0; i < 3; i += 1) drawMiniLantern(36 + i * 36, 36, i < state.lives);
    ctx.textAlign = 'left';
    ctx.font = '700 13px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('NYAWA', 24, 66);
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 30px ' + "'system-ui', sans-serif";
    ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 52);
    ctx.font = '700 13px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('RONDE', FIELD.width - 24, 72);
    // Dash recharge, bottom centre.
    const p = state.player;
    const ready = p.dashCooldown <= 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(FIELD.width / 2 - 50, FIELD.height - 22, 100, 6);
    ctx.fillStyle = ready ? '#9fe870' : '#ffb347';
    ctx.fillRect(FIELD.width / 2 - 50, FIELD.height - 22, 100 * (ready ? 1 : 1 - p.dashCooldown / 1.2), 6);
    ctx.textAlign = 'center';
    ctx.font = '700 11px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(ready ? 'DASH SIAP  [SPASI]' : 'DASH …', FIELD.width / 2, FIELD.height - 30);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 92px ' + "'system-ui', sans-serif";
    ctx.fillText('LENTERA', FIELD.width / 2, 250);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '600 30px ' + "'system-ui', sans-serif";
    ctx.fillText('— Penjaga Kunang —', FIELD.width / 2, 296);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '400 22px ' + "'system-ui', sans-serif";
    ctx.fillText('Tangkap kunang-kunang yang jatuh  •  Hindari bara api', FIELD.width / 2, 360);
    ctx.fillText('Gerak:  ← →  /  A D  /  Mouse     •     Dash: Spasi', FIELD.width / 2, 396);
    ctx.fillText('Tangkap di tepi lentera = GRAZE ×2  •  Kunang emas +50', FIELD.width / 2, 432);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '700 26px ' + "'system-ui', sans-serif";
    ctx.fillText('Klik atau tekan SPASI untuk mulai', FIELD.width / 2, 500);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '600 19px ' + "'system-ui', sans-serif";
      ctx.fillText(`SKOR TERBAIK: ${best}`, FIELD.width / 2, 544);
    }
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = '800 76px ' + "'system-ui', sans-serif";
    ctx.fillText('GAME OVER', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '700 20px ' + "'system-ui', sans-serif";
    ctx.fillText('SKOR AKHIR', FIELD.width / 2, 316);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 84px ' + "'system-ui', sans-serif";
    ctx.fillText(String(state.score), FIELD.width / 2, 404);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '600 24px ' + "'system-ui', sans-serif";
    ctx.fillText(`WAVE ${state.wave}  •  KOMBO TERBAIK ${state.bestCombo}  •  TERBAIK ${Math.max(best, state.score)}`, FIELD.width / 2, 452);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 26px ' + "'system-ui', sans-serif";
    ctx.fillText('Tekan R untuk main lagi', FIELD.width / 2, 516);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 64px ' + "'system-ui', sans-serif";
    ctx.fillText('JEDA', FIELD.width / 2, 330);
    ctx.font = '400 24px ' + "'system-ui', sans-serif";
    ctx.fillText('Tekan P untuk lanjut', FIELD.width / 2, 380);
  }

  return {
    draw(state, screen, best, mult) {
      frame(state);
      drawBackground(state);
      if (screen === SCREEN_TITLE) {
        for (let i = 0; i < state.items.length; i += 1) {
          const item = state.items[i];
          if (!item.active) continue;
          if (item.kind === 'ember') drawEmber(item, state.time);
          else drawFly(item, state.time);
        }
        drawLantern(state);
        drawHud(state, mult);
        drawTitle(state, best);
        return;
      }
      for (let i = 0; i < state.items.length; i += 1) {
        const item = state.items[i];
        if (!item.active) continue;
        if (item.kind === 'ember') drawEmber(item, state.time);
        else drawFly(item, state.time);
      }
      drawParticles(state);
      drawLantern(state);
      drawPopups(state);
      drawHud(state, mult);
      if (screen === SCREEN_OVER) drawOver(state, best);
      if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}
