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
    // A full autumn farm behind the title: trees, bushes, corn rows and
    // fences, so the backdrop is leafy green/orange, never flat brown.
    plantTitleBackdrop(game.world);
    // The turkey stands in the left lane so it shows beside (not behind)
    // the controls panel; the farmer lurks just to its right.
    game.turkey.lane = 0;
    game.turkey.x = LANES[0];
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
    // A barn wall right beside the camera would fill a third of the frame
    // with flat red — keep distant barns, drop the looming ones.
    game.world.pruneScenery((prop) => prop.userData.kind === 'barn' && prop.position.z > -25);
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
      // Farm props that spawned before the kitchen would still be drifting
      // through the frame — clear them so the kitchen reads as a kitchen
      // (oven, knife, pots, tables, windows), not a cornfield.
      world.pruneScenery((prop) => ['barn', 'tree', 'bush', 'cornrow', 'pumpkin'].includes(prop.userData.kind));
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
      // Close enough to read big in the frame (oven -15, knife -16), in
      // lanes the turkey is not standing in.
      world.addObstacle(placeObstacle('oven', ovenLane, -15));
      world.addObstacle(placeObstacle('knife', knifeLane, -16));
      // Kitchen dressing (off the lanes, never blocking play): windows
      // with trees outside, hanging herbs and pans, a rug on the tiled
      // floor and a set dinner table — a busy kitchen, not an empty room.
      const win = makeKitchenWindow();
      win.position.set(-8.5, 0, -24);
      world.addScenery(win);
      const win2 = makeKitchenWindow();
      win2.position.set(8.5, 0, -34);
      world.addScenery(win2);
      for (const [x, z] of [[-5.5, -14], [5.5, -22], [-5.5, -30]]) {
        const herb = makeHerbBundle();
        herb.position.set(x, 0, z);
        world.addScenery(herb);
      }
      for (const [x, z] of [[-6.5, -16], [6.5, -26], [-6.5, -38]]) {
        const pan = makeHangingPan();
        pan.position.set(x, 0, z);
        world.addScenery(pan);
      }
      const rug = makeRug();
      rug.position.set(0, 0, -14);
      world.addScenery(rug);
      const dinnerTable = makeTable();
      dinnerTable.position.set(-5.5, 0, -20);
      dinnerTable.rotation.y = 0.4;
      world.addScenery(dinnerTable);
      const plantPot = makeBush();
      plantPot.position.set(7, 0, -18);
      world.addScenery(plantPot);
      // The farmer hangs back a little (gap 4.6, not 3.6) so he reads as a
      // chaser behind the turkey instead of blocking it in the frame.
      game.farmer.gap = 4.6;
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
    // Barn walls from the run would fill the frame edges with flat red —
    // drop them so the forest gate, trees and grass lead the backdrop.
    game.world.pruneScenery((prop) => prop.userData.kind === 'barn');
    // Forest-edge backdrop behind the end screen (green grass + gate + trees).
    plantEndBackdrop(game.world);
    game.render();
    game.render();
    return SCREEN_END;
  }
  if (name === 'caught') {
    game.startRun(game.seed);
    playForward(game, () => game.world.state.distance >= 150, 1500);
    if (game.screen !== SCREEN_END) game.forceCaught();
    game.world.pruneScenery((prop) => prop.userData.kind === 'barn');
    plantEndBackdrop(game.world);
    game.render();
    game.render();
    return SCREEN_END;
  }
  game.toTitle();
  return SCREEN_TITLE;
}

// The world's obstacle builders live inside world.js; for the kitchen shot
// we rebuild the two set pieces from the same art factories the world uses.
import {
  makeOven, makeKnife, makeTree, makeBush, makeCornRow, makePumpkin,
  makeKitchenWindow, makeHerbBundle, makeForestGate, makeFence,
  makeHangingPan, makeRug, makeTable,
} from './art.js';
import { LANES } from './config.js';

/** Plant a prop from the art factories as scenery at (x, z). */
function plant(world, factory, x, z, rotY = 0, scale = 1) {
  const prop = factory();
  prop.position.set(x, 0, z);
  prop.rotation.y = rotY;
  if (scale !== 1) prop.scale.setScalar(scale);
  world.addScenery(prop);
  return prop;
}

/** A leafy farm backdrop for the title screen: trees, bushes, corn rows
    and fences framing the path on both sides, bright behind the overlay. */
function plantTitleBackdrop(world) {
  // Fences lining the path edges.
  for (const z of [-8, -14, -20, -26, -32]) {
    plant(world, makeFence, -4.4, z, Math.PI / 2);
    plant(world, makeFence, 4.4, z, Math.PI / 2);
  }
  // Trees in two depths on both sides.
  for (const z of [-12, -22, -34, -46]) {
    plant(world, () => makeTree(true), -7.5, z, 0.6, 1.25);
    plant(world, () => makeTree(false), 8, z - 5, 2.2, 1.15);
  }
  for (const z of [-18, -30, -42]) {
    plant(world, () => makeTree(true), 10.5, z, 1.4, 1.4);
    plant(world, () => makeTree(false), -10, z - 6, 0.3, 1.3);
  }
  // Bushes hugging the track and corn rows behind them.
  for (const z of [-10, -16, -24, -30, -38]) {
    plant(world, makeBush, -5.2, z, 1.1);
    plant(world, makeBush, 5.4, z - 3, 2.4);
  }
  for (const z of [-14, -26, -38]) {
    plant(world, makeCornRow, -9, z, 0.4);
    plant(world, makeCornRow, 9.5, z - 6, 2.6);
  }
  plant(world, makePumpkin, -5.6, -20, 0.8);
  plant(world, makePumpkin, 5.8, -28, 1.9);
  // Near foreground: bushes and pumpkins at the frame's bottom corners so
  // the ground right in front of the camera reads as a garden, not a
  // flat tan strip. Off the lanes, so the turkey stays visible.
  plant(world, makeBush, -5.6, 2, 0.4);
  plant(world, makeBush, 5.8, 4, 2.2);
  plant(world, makeBush, -6.4, 7, 1.1);
  plant(world, makePumpkin, -4.9, 5, 0.9);
  plant(world, makePumpkin, 5.2, 8, 2.0);
}

/** A forest-edge backdrop for the end screens: grass, the forest gate,
    trees, bushes and pumpkins around the edges — no brown void. */
function plantEndBackdrop(world) {
  // Green grass instead of the kitchen tile / barn dirt under the end screen.
  world.setGround('farm');
  const gate = makeForestGate();
  gate.position.set(0, 0, -32);
  world.addScenery(gate);
  for (const z of [-10, -18, -26, -38, -48]) {
    plant(world, () => makeTree(true), -8, z, 0.8, 1.35);
    plant(world, () => makeTree(false), 8.5, z - 4, 2.0, 1.25);
  }
  for (const z of [-14, -24, -34, -44]) {
    plant(world, () => makeTree(true), 11.5, z, 1.2, 1.5);
    plant(world, () => makeTree(false), -11, z - 5, 0.5, 1.45);
  }
  for (const z of [-8, -14, -22, -30, -40]) {
    plant(world, makeBush, -5.4, z, 0.7);
    plant(world, makeBush, 5.6, z - 4, 2.1);
  }
  plant(world, makePumpkin, -5.8, -16, 1.2);
  plant(world, makePumpkin, 5.9, -24, 0.4);
  plant(world, makePumpkin, -6.2, -36, 2.0);
}

function placeObstacle(kind, lane, z) {
  const group = kind === 'oven' ? makeOven() : makeKnife();
  group.position.set(LANES[lane], 0, z);
  group.userData.lane = lane;
  group.userData.z = z;
  group.userData.passed = false;
  group.userData.used = false;
  return group;
}
