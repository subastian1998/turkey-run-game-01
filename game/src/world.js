// The world: the scrolling farm. The turkey stays near z = 0 and the world
// moves past it — obstacles, corn and scenery spawn ahead (z = -70) and are
// recycled once they pass the camera. Spawning is seeded, so ?seed=N replays
// the same farm. Every spawn row leaves at least one lane open.
import * as THREE from 'three';
import {
  ESCAPE_DISTANCE, LANES, STAGES, PALETTE, SKIES, COMBO_WINDOW, COMBO_BONUS_PER,
} from './config.js';
import {
  makeFence, makeHayBale, makePumpkin, makeCrate, makeBarrel, makePitchforkTrap,
  makeOven, makeKnife, makePot, makeTable, makeCorn, makeTree, makeBarn, makeGroundSlab,
  makeBush, makeCornRow, makeHerbBundle, makeCloud, makeBird, makeMud,
  makeHangingPan, makeRug,
} from './art.js';

const SPAWN_Z = -70;
const DESPAWN_Z = 14;
const TURKEY_HALF = 0.55;
const OBSTACLE_HALF = 0.85;

const STAGE_OBSTACLES = {
  FARMYARD: ['fence', 'hay', 'pumpkin', 'mud'],
  BARN: ['crate', 'barrel', 'pitchfork', 'hay', 'mud'],
  KITCHEN: ['oven', 'knife', 'pot', 'table'],
};

function obstacleHeight(kind) {
  switch (kind) {
    case 'fence': return 1.0;
    case 'hay': return 1.5;
    case 'pumpkin': return 0.9;
    case 'crate': return 1.1;
    case 'barrel': return 1.1;
    case 'pitchfork': return 1.4;
    case 'mud': return 0.15;
    case 'oven': return 2.0;
    case 'knife': return 2.6;
    case 'pot': return 0.7;
    case 'table': return 0.95;
    default: return 1.0;
  }
}

function buildObstacle(kind, lane, z) {
  let group;
  switch (kind) {
    case 'fence': group = makeFence(); break;
    case 'hay': group = makeHayBale(); break;
    case 'pumpkin': group = makePumpkin(); break;
    case 'crate': group = makeCrate(); break;
    case 'barrel': group = makeBarrel(); break;
    case 'pitchfork': group = makePitchforkTrap(); break;
    case 'oven': group = makeOven(); break;
    case 'knife': group = makeKnife(); break;
    case 'pot': group = makePot(); break;
    case 'table': group = makeTable(); break;
    case 'mud': group = makeMud(); break;
    default: group = makeFence();
  }
  group.position.set(LANES[lane], 0, z);
  group.userData.lane = lane;
  group.userData.z = z;
  group.userData.passed = false;
  group.userData.used = false; // haystacks: hide used once
  return group;
}

export function createWorld(scene, random) {
  // The RNG is swappable: resetRun hands in a fresh seed without rebuilding
  // the scene (ground slabs, leaves and scenery stay put).
  let rng = random;
  const state = {
    distance: 0,
    speed: STAGES[0].speed,
    stageIndex: 0,
    score: 0,
    corn: 0,
    goldCorn: 0,
    spawnedRows: 0,
    nextSpawnAt: 25,
    nextCornAt: 12,
    combo: 0,
    comboTimer: 0,
    comboBonus: 0,
    goldenStreak: false,
  };

  const obstacles = [];
  const corns = [];
  const scenery = [];
  const leaves = [];

  // --- Sky: a real gradient sky, a sun, drifting clouds and birds.
  // The old flat tan background is gone — the top of the frame is now a
  // morning sky (stage 0), a dusk sky (stage 1) or warm kitchen light.
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 16;
  skyCanvas.height = 512;
  const skyCtx = skyCanvas.getContext('2d');
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  let skyStage = -1;
  const SUN_DISC_POS = [[20, 26], [-24, 13], [16, 24]];
  const sunGroup = new THREE.Group();
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff2d0, fog: false }),
  );
  const sunHalo = new THREE.Mesh(
    new THREE.CircleGeometry(5.6, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.35, fog: false }),
  );
  sunHalo.position.z = -0.5;
  sunGroup.add(sunHalo, sunDisc);
  sunGroup.position.set(20, 26, -75);
  scene.add(sunGroup);
  const clouds = [];
  for (let i = 0; i < 9; i += 1) {
    const c = makeCloud();
    // High and far so clouds frame the sky, never loom over the HUD.
    c.position.set(-35 + random.next() * 70, 17 + random.next() * 10, -70 + random.next() * 55);
    c.scale.setScalar(1.5 + random.next() * 1.6);
    scene.add(c);
    clouds.push(c);
  }
  const birds = [];
  for (let i = 0; i < 3; i += 1) {
    const b = makeBird();
    b.position.set(-30 + random.next() * 50, 12 + random.next() * 6, -45 + random.next() * 25);
    b.userData.speed = 2.5 + random.next() * 1.5;
    b.userData.phase = random.next() * Math.PI * 2;
    scene.add(b);
    birds.push(b);
  }
  function setSkyStage(index) {
    if (index === skyStage) return;
    skyStage = index;
    const mood = SKIES[index];
    const grad = skyCtx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, mood.top);
    grad.addColorStop(0.55, mood.horizon);
    grad.addColorStop(1, mood.horizon);
    skyCtx.fillStyle = grad;
    skyCtx.fillRect(0, 0, 16, 512);
    skyTex.needsUpdate = true;
    scene.fog.color.setHex(mood.fog);
    sunDisc.material.color.set(mood.sun);
    sunGroup.position.set(SUN_DISC_POS[index][0], SUN_DISC_POS[index][1], -75);
  }
  setSkyStage(0);

  // --- Ground: three slabs recycled under the turkey. ---
  const slabs = [];
  for (let i = 0; i < 3; i += 1) {
    const slab = makeGroundSlab('farm');
    slab.position.set(0, 0, -20 - i * 40);
    slab.userData.kind = 'farm';
    scene.add(slab);
    slabs.push(slab);
  }

  // --- Falling autumn leaves (one InstancedMesh, 220 leaves). ---
  const leafGeo = new THREE.PlaneGeometry(0.16, 0.22);
  const leafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, 220);
  leafMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const leafData = [];
  const leafColors = [PALETTE.leafOrange, PALETTE.leafGold, PALETTE.leafRed];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < 220; i += 1) {
    // Leaves drift at the sides of the path, never right in front of the
    // camera lens, where a close leaf reads as a giant diamond.
    const side = random.chance(0.5) ? -1 : 1;
    leafData.push({
      x: side * (3.5 + random.next() * 9.5),
      y: random.next() * 9 + 1,
      z: -random.next() * 70,
      fall: 0.6 + random.next() * 0.9,
      sway: random.next() * Math.PI * 2,
      spin: (random.next() - 0.5) * 3,
    });
    color.setHex(leafColors[i % 3]);
    leafMesh.setColorAt(i, color);
  }
  scene.add(leafMesh);
  leaves.push(leafMesh);

  // --- Scenery: trees, bushes, corn rows, pumpkins and a barn, recycled
  // ahead of the camera. Two props per slot, one on each side of the track,
  // so the track edges are always leafy — no bare brown stretch. The
  // scenery follows the stage: farmyard and barn get trees, bushes, corn
  // rows and pumpkins; the kitchen gets pots, tables, crates and herbs
  // instead — a barn has no business indoors.
  function spawnScenery(z) {
    const kitchen = state.stageIndex === 2;
    for (const side of [-1, 1]) {
      const roll = rng.next();
      let prop;
      if (kitchen) {
        if (roll < 0.10) prop = makeHerbBundle();
        else if (roll < 0.24) prop = makeHangingPan();
        else if (roll < 0.44) prop = makePot();
        else if (roll < 0.62) prop = makeTable();
        else if (roll < 0.76) prop = makeCrate();
        else if (roll < 0.88) prop = makeRug();
        else prop = makeHangingPan();
      } else if (roll < 0.34) prop = makeTree(true);
      else if (roll < 0.52) prop = makeBush();
      else if (roll < 0.66) prop = makeCornRow();
      else if (roll < 0.8) prop = makePumpkin();
      else if (roll < 0.88 && z < -40) prop = makeBarn();
      else prop = makeTree(rng.chance(0.7));
      // Bushes hug the track edge; everything else stands further out so
      // no prop ever blocks a lane or the turkey's view of it.
      const near = prop.userData.kind === 'bush';
      const x = side * (near ? 4.6 + rng.next() * 1.2 : 5.5 + rng.next() * 6);
      prop.position.set(x, 0, z + (side < 0 ? 0 : -2 - rng.next() * 3));
      if (prop.userData.kind === 'barn') prop.position.x = side * 11;
      prop.rotation.y = rng.next() * Math.PI * 2;
      scene.add(prop);
      scenery.push(prop);
    }
  }
  for (let z = -10; z > -75; z -= 6) spawnScenery(z);

  function stageFor(distance) {
    for (let i = STAGES.length - 1; i >= 0; i -= 1) {
      if (distance >= STAGES[i].start) return i;
    }
    return 0;
  }

  function spawnRow() {
    const stage = STAGES[state.stageIndex];
    const kinds = STAGE_OBSTACLES[stage.name];
    const lanes = [0, 1, 2];
    // Shuffle lanes with the seeded RNG.
    for (let i = lanes.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng.next() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }
    const count = rng.chance(0.3) ? 2 : 1;
    const chosen = lanes.slice(0, count);
    for (const lane of chosen) {
      const kind = rng.pick(kinds);
      const obstacle = buildObstacle(kind, lane, SPAWN_Z);
      scene.add(obstacle);
      obstacles.push(obstacle);
    }
    // A haystack hide-spot sometimes rides along in the free lane.
    if (rng.chance(0.22) && count === 1) {
      const freeLane = lanes[2];
      const hay = buildObstacle('hay', freeLane, SPAWN_Z - 4);
      scene.add(hay);
      obstacles.push(hay);
    }
    state.spawnedRows += 1;
  }

  function spawnCornRow() {
    const lane = Math.floor(rng.next() * 3);
    // A golden streak: the whole row is golden corn — a combo feast.
    const streak = rng.chance(0.1);
    if (streak) state.goldenStreak = true;
    const golden = streak || rng.chance(0.12);
    const n = 3 + Math.floor(rng.next() * 3);
    for (let i = 0; i < n; i += 1) {
      const cob = makeCorn(streak || (golden && i === 0));
      cob.position.set(LANES[lane], 0, SPAWN_Z - i * 2.2);
      cob.userData.lane = lane;
      cob.userData.z = SPAWN_Z - i * 2.2;
      scene.add(cob);
      corns.push(cob);
    }
  }

  function removeFromScene(list, item) {
    scene.remove(item);
    const index = list.indexOf(item);
    if (index !== -1) list.splice(index, 1);
  }

  /** Swap every ground slab to the given stage floor (grass / dirt / tile). */
  function setSlabKind(kind) {
    for (let i = 0; i < slabs.length; i += 1) {
      const old = slabs[i];
      if (old.userData.kind === kind) continue;
      scene.remove(old);
      const fresh = makeGroundSlab(kind);
      fresh.position.copy(old.position);
      fresh.userData.kind = kind;
      scene.add(fresh);
      slabs[i] = fresh;
    }
  }

  return {
    state,
    obstacles,
    corns,
    reseed(newRandom) {
      rng = newRandom;
    },
    /** Add a pre-built obstacle group to the scene and the live list. */
    addObstacle(group) {
      scene.add(group);
      obstacles.push(group);
    },
    /** Plant a scenery prop (used by screenshot staging for backdrops). */
    addScenery(group) {
      scene.add(group);
      scenery.push(group);
    },
    /** Swap the ground slabs to a stage floor (used by end-screen shots). */
    setGround(kind) {
      setSlabKind(kind);
    },
    /** Repaint the sky for a stage (used by the game on stage changes). */
    setSky(index) {
      setSkyStage(index);
    },
    /** Remove scenery props matching `test` (used to keep a staged shot clean). */
    pruneScenery(test) {
      for (const prop of [...scenery]) {
        if (test(prop)) removeFromScene(scenery, prop);
      }
    },
    reset() {
      for (const o of [...obstacles]) removeFromScene(obstacles, o);
      for (const c of [...corns]) removeFromScene(corns, c);
      state.distance = 0;
      state.speed = STAGES[0].speed;
      state.stageIndex = 0;
      state.score = 0;
      state.corn = 0;
      state.goldCorn = 0;
      state.spawnedRows = 0;
      state.nextSpawnAt = 25;
      state.nextCornAt = 12;
      state.combo = 0;
      state.comboTimer = 0;
      state.comboBonus = 0;
      state.goldenStreak = false;
      setSlabKind('farm');
      setSkyStage(0);
    },

    /** Advance the world one fixed step. Returns events for the game loop. */
    step(dt, turkey) {
      const events = { hitKind: null, corn: false, goldCorn: false, stageChanged: -1, escaped: false, slow: false, combo: 0, goldenStreak: false };
      const stage = STAGES[state.stageIndex];
      const targetSpeed = Math.min(stage.speed + state.distance * 0.004, 20);
      state.speed += (targetSpeed - state.speed) * dt * 0.5;
      const move = state.speed * dt;
      state.distance += move;
      if (state.comboTimer > 0) {
        state.comboTimer -= dt;
        if (state.comboTimer <= 0) state.combo = 0;
      }
      state.score = Math.floor(state.distance) + state.corn * 50 + state.goldCorn * 150 + state.stageIndex * 200 + state.comboBonus;
      if (state.goldenStreak) {
        state.goldenStreak = false;
        events.goldenStreak = true;
      }

      // Sky life: clouds drift, birds flap across. Cheap ambient motion so
      // the top of the frame is never a dead flat band.
      for (const c of clouds) {
        c.position.x += dt * 0.35;
        if (c.position.x > 45) c.position.x = -45;
      }
      const now = performance.now() / 1000;
      for (const b of birds) {
        b.position.x += b.userData.speed * dt;
        const flap = Math.sin(now * 9 + b.userData.phase) * 0.45;
        b.userData.wingL.rotation.z = 0.5 + flap;
        b.userData.wingR.rotation.z = -0.5 - flap;
        if (b.position.x > 38) {
          b.position.x = -38;
          b.position.y = 12 + rng.next() * 6;
          b.position.z = -45 + rng.next() * 25;
        }
      }

      const newStage = stageFor(state.distance);
      if (newStage !== state.stageIndex) {
        state.stageIndex = newStage;
        events.stageChanged = newStage;
        // Swap the ground slabs to the new stage's floor.
        setSlabKind(newStage === 2 ? 'kitchen' : newStage === 1 ? 'barn' : 'farm');
        if (newStage === 2) {
          // Farm props have no business indoors: clear trees, bushes, corn
          // rows, pumpkins and barns so the kitchen reads as a kitchen
          // instead of a cornfield drifting through the walls.
          for (const prop of [...scenery]) {
            if (['tree', 'bush', 'cornrow', 'pumpkin', 'barn'].includes(prop.userData.kind)) {
              removeFromScene(scenery, prop);
            }
          }
        }
      }

      // Spawn rows as the turkey covers ground.
      if (state.distance >= state.nextSpawnAt) {
        spawnRow();
        state.nextSpawnAt = state.distance + stage.spawnGap + rng.next() * 6;
      }
      if (state.distance >= state.nextCornAt) {
        spawnCornRow();
        state.nextCornAt = state.distance + 26 + rng.next() * 20;
      }

      // Move + collide obstacles.
      for (const obstacle of [...obstacles]) {
        obstacle.position.z += move;
        obstacle.userData.z = obstacle.position.z;
        const kind = obstacle.userData.kind;
        // The carving knife swings: its blade is only dangerous while low.
        if (kind === 'knife') {
          const t = performance.now() / 1000;
          obstacle.userData.pivot.rotation.x = Math.sin(t * 2.2 + obstacle.position.z) * 0.85;
        }
        if (obstacle.position.z > DESPAWN_Z) {
          removeFromScene(obstacles, obstacle);
          continue;
        }
        // Collision: same lane, overlapping z, turkey low enough to be hit.
        // The knife is only dangerous while its blade hangs near vertical.
        const dz = Math.abs(obstacle.position.z - turkey.z);
        const sameLane = obstacle.userData.lane === turkey.lane;
        const height = obstacleHeight(kind);
        const knifePhase = kind === 'knife'
          ? Math.sin(performance.now() / 1000 * 2.2 + obstacle.position.z)
          : 0;
        const knifeDown = kind !== 'knife' || Math.abs(knifePhase) < 0.5;
        const lowEnough = kind === 'knife' ? turkey.y < 1.2 : turkey.y < height - 0.15;
        if (sameLane && dz < TURKEY_HALF + OBSTACLE_HALF && lowEnough && knifeDown && !obstacle.userData.passed) {
          obstacle.userData.passed = true;
          events.hitKind = kind;
        }
        // Mud is a soft hazard: no life lost, but the turkey bogs down.
        if (kind === 'mud' && sameLane && dz < TURKEY_HALF + OBSTACLE_HALF && turkey.y < 0.5 && !obstacle.userData.passed) {
          obstacle.userData.passed = true;
          events.slow = true;
        }
      }

      // Move + collect corn.
      for (const cob of [...corns]) {
        cob.position.z += move;
        cob.position.y = 0.15 + Math.sin(performance.now() / 1000 * 3 + cob.position.z) * 0.08;
        cob.rotation.y += dt * 2;
        if (cob.position.z > DESPAWN_Z) {
          removeFromScene(corns, cob);
          continue;
        }
        const dz = Math.abs(cob.position.z - turkey.z);
        if (cob.userData.lane === turkey.lane && dz < 0.9 && turkey.y < 1.4) {
          const golden = cob.userData.kind === 'goldcorn';
          // Combo: pickups inside the window chain up, each one past the
          // first adds bonus points. The HUD shows the chain.
          if (state.comboTimer > 0) state.combo += 1;
          else state.combo = 1;
          state.comboTimer = COMBO_WINDOW;
          state.comboBonus += (state.combo - 1) * COMBO_BONUS_PER;
          events.combo = state.combo;
          if (golden) { state.goldCorn += 1; events.goldCorn = true; }
          else { state.corn += 1; events.corn = true; }
          removeFromScene(corns, cob);
        }
      }

      // Recycle scenery and ground slabs.
      for (const prop of [...scenery]) {
        prop.position.z += move;
        if (prop.position.z > 16) {
          removeFromScene(scenery, prop);
          spawnScenery(SPAWN_Z - rng.next() * 10);
        }
      }
      for (const slab of slabs) {
        slab.position.z += move;
        if (slab.position.z > 20) slab.position.z -= 120;
      }

      // Leaves drift down and sway; recycle them ahead.
      for (let i = 0; i < leafData.length; i += 1) {
        const leaf = leafData[i];
        leaf.y -= leaf.fall * dt;
        leaf.z += move * 0.9;
        leaf.sway += dt;
        if (leaf.y < 0 || leaf.z > 12) {
          leaf.y = 6 + rng.next() * 4;
          leaf.z = -70 - rng.next() * 10;
          const side = rng.chance(0.5) ? -1 : 1;
          leaf.x = side * (3.5 + rng.next() * 9.5);
        }
        dummy.position.set(leaf.x + Math.sin(leaf.sway) * 0.8, leaf.y, leaf.z);
        dummy.rotation.set(leaf.sway * leaf.spin, leaf.sway, leaf.sway * 0.5);
        dummy.updateMatrix();
        leafMesh.setMatrixAt(i, dummy.matrix);
      }
      leafMesh.instanceMatrix.needsUpdate = true;

      if (state.distance >= ESCAPE_DISTANCE) events.escaped = true;
      return events;
    },

    /** The nearest haystack in the turkey's lane, if it is close enough to hide behind. */
    haystackNear(turkey) {
      for (const obstacle of obstacles) {
        if (obstacle.userData.kind !== 'hay' || obstacle.userData.used) continue;
        if (obstacle.userData.lane !== turkey.lane) continue;
        const dz = obstacle.position.z - turkey.z;
        if (dz > -4 && dz < 4) return obstacle;
      }
      return null;
    },
  };
}
