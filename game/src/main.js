// Boot: build the game, then either stage a screenshot (?shot=name&seed=N)
// or run the loop. A staged shot paints twice and sets window.__shotReady
// for the screenshot tool; the live game runs on requestAnimationFrame.
import { createGame } from './game.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const { game, frame } = createGame(canvas);

// Deterministic seed for staged shots (and for the play-test hooks).
if (shot) game.resetRun(seed);

if (shot) {
  const screen = stageShot(shot, game);
  let painted = 0;
  function paint() {
    game.render();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  // Keep the scene alive behind a staged shot (leaves drift, knife swings).
  window.__game = game;
} else {
  window.__game = game;
  requestAnimationFrame(frame);
}
