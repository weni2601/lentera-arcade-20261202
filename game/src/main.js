// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=start|play|wave|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.

import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CATCH, EVENT_GOLD, EVENT_GRAZE, EVENT_HIT, EVENT_OVER, EVENT_WAVE } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { playCatch, playGold, playGraze, playHit, playOver, playWave, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Debug hook for the screenshot script: the staged state, in plain numbers.
  window.__shotState = {
    name,
    screen: scene.screen,
    lives: world.state.lives,
    wave: world.state.wave,
    score: world.state.score,
    combo: world.state.combo,
    elapsed: Math.round(world.state.elapsed * 10) / 10,
  };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.multiplier(world.state.combo));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Debug/testing handle (also how the play-test drives the live game); harmless in play.
  window.__game = { world, screen: () => screen, best: () => best };

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    unlockAudio();
    announce(`Playing. ${LIVES} lives.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    playOver();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const frameSeconds = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const edges = input.consumeEdges();
    if (edges.pause && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
      screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Playing.');
    }
    if (screen === SCREEN_TITLE && edges.confirm) startGame();
    else if (screen === SCREEN_OVER && edges.restart) startGame();
    else if (screen === SCREEN_OVER && edges.confirm) startGame();
    else if (screen === SCREEN_PLAY && edges.restart) startGame();

    if (screen === SCREEN_PLAY) {
      accumulator += frameSeconds;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const move = input.direction(world.state.player.x, world.state.player.width);
        const events = world.step(STEP, move, edges.dash);
        edges.dash = false;
        if (events & EVENT_CATCH) playCatch(world.state.combo);
        if (events & EVENT_GOLD) playGold();
        if (events & EVENT_GRAZE) playGraze();
        if (events & EVENT_WAVE) playWave();
        if (events & EVENT_HIT) playHit();
        if (events & EVENT_OVER) {
          endGame();
          break;
        }
      }
    }
    renderer.draw(world.state, screen, best, world.multiplier(world.state.combo));
  }

  requestAnimationFrame(loop);
}

if (shot !== null) runShot(shot);
else runGame();
