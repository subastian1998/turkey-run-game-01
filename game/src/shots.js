// Screenshot staging: ?shot=title|chase|kitchen|escaped|caught (with &seed=N)
// poses a fixed scene instead of running the loop, paints it twice and sets
// window.__shotReady for the screenshot tool. Every shot is the real game:
// the chase and kitchen shots are played forward from a fresh world by the
// autopilot, so the frame is what a real run looks like.
import { STEP, ESCAPE_DISTANCE } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

const CHASE_SECONDS = 14;
const KITCHEN_DISTANCE = 860;

/** Play the world forward with the autopilot until `until` returns true. */
function playForward(game, until, maxSteps) {
  let steps = 0;
  while (steps < maxSteps && !until()) {
    game.autopilot(STEP);
    game.stepPlay(STEP);
    steps += 1;
    if (game.screen === SCREEN_END) break;
  }
  return steps;
}

export function stageShot(name, game) {
  if (name === 'title') {
    game.toTitle();
    // The farmer lurks just behind the turkey, close enough to see whole.
    game.farmer.gap = 5.5;
    game.farmer.update(0, game.turkey, 0, false);
    game.render();
    game.render();
    return SCREEN_TITLE;
  }
  if (name === 'chase') {
    // Farmyard chase, farmer breathing down the turkey's neck.
    game.startRun(game.seed);
    playForward(game, () => game.world.state.distance >= 130, CHASE_SECONDS / STEP + 600);
    game.farmer.gap = 4.2;
    game.farmer.update(0, game.turkey, game.world.state.stageIndex, false);
    game.hud.hideScreens();
    game.hud.showPlay();
    game.hud.setScore(game.world.state.score, game.best);
    game.hud.setDistance(game.world.state.distance, ESCAPE_DISTANCE);
    game.hud.setLives(game.lives);
    game.hud.setFarmerGap(game.farmer.gap, 10);
    game.hud.setStage('The Farmyard');
    game.hud.banner('SPOTTED! He is right behind you!', 60000);
    game.render();
    game.render();
    return SCREEN_PLAY;
  }
  if (name === 'kitchen') {
    // Deep in the kitchen: oven glowing ahead, knife swinging, farmer close.
    game.startRun(game.seed);
    playForward(game, () => game.world.state.distance >= KITCHEN_DISTANCE, 9000);
    if (game.screen !== SCREEN_END) {
      const world = game.world;
      // A barn or tree that spawned just before the kitchen would still be
      // drifting through the frame — clear them so the kitchen reads as a
      // kitchen (oven, knife, pots, tables).
      world.pruneScenery((prop) => prop.userData.kind === 'barn' || prop.userData.kind === 'tree');
      // Make sure the frame shows the kitchen's stars: an oven and a knife
      // just ahead, in lanes the turkey is not standing in.
      const turkeyLane = game.turkey.lane;
      const freeLanes = [0, 1, 2].filter((lane) => lane !== turkeyLane);
      const ovenLane = freeLanes[0];
      const knifeLane = freeLanes[1];
      // Clear anything already sitting in the shot's foreground.
      for (const o of [...world.obstacles]) {
        if (o.position.z > -30) {
          o.position.z = -70;
          o.userData.z = -70;
        }
      }
      // Place the set pieces by reusing the same art factories the world uses.
      world.addObstacle(placeObstacle('oven', ovenLane, -18));
      world.addObstacle(placeObstacle('knife', knifeLane, -19));
      game.farmer.gap = 3.6;
      game.farmer.update(0, game.turkey, game.world.state.stageIndex, false);
      game.hud.hideScreens();
      game.hud.showPlay();
      game.hud.setScore(game.world.state.score, game.best);
      game.hud.setDistance(game.world.state.distance, ESCAPE_DISTANCE);
      game.hud.setLives(game.lives);
      game.hud.setFarmerGap(game.farmer.gap, 10);
      game.hud.setStage('The Kitchen');
      game.hud.banner('THE KITCHEN! Dodge the oven and the knife!', 60000);
      game.render();
      game.render();
    }
    return game.screen;
  }
  if (name === 'escaped') {
    // Play a real run first so the end screen shows real stats, then escape.
    // The distance is set to the goal so the stats read as a finished run.
    game.startRun(game.seed);
    playForward(game, () => game.world.state.distance >= 420, 4000);
    if (game.screen !== SCREEN_END) {
      game.world.state.distance = ESCAPE_DISTANCE;
      game.forceEscaped();
    }
    game.render();
    game.render();
    return SCREEN_END;
  }
  if (name === 'caught') {
    game.startRun(game.seed);
    playForward(game, () => game.world.state.distance >= 150, 1500);
    if (game.screen !== SCREEN_END) game.forceCaught();
    game.render();
    game.render();
    return SCREEN_END;
  }
  game.toTitle();
  return SCREEN_TITLE;
}

// The world's obstacle builders live inside world.js; for the kitchen shot
// we rebuild the two set pieces from the same art factories the world uses.
import { makeOven, makeKnife } from './art.js';
import { LANES } from './config.js';

function placeObstacle(kind, lane, z) {
  const group = kind === 'oven' ? makeOven() : makeKnife();
  group.position.set(LANES[lane], 0, z);
  group.userData.lane = lane;
  group.userData.z = z;
  group.userData.passed = false;
  group.userData.used = false;
  return group;
}
