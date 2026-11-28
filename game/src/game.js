// Turkey Run — the game itself: state machine, fixed-step loop, chase
// camera, turkey physics and the rules that turn a run into CAUGHT or
// ESCAPED. Screens: TITLE → PLAY ⇄ PAUSE → END (caught / escaped).
import * as THREE from 'three';
import {
  STEP, LANES, STAGES, ESCAPE_DISTANCE, LIVES, JUMP_VELOCITY, GRAVITY,
  STUMBLE_SECONDS, INVULNERABLE_SECONDS, HIDE_SECONDS, FARMER_MAX_GAP,
  FARMER_SPOTTED_GAP, PALETTE, BEST_KEY, SKIES, MILESTONES, MILESTONE_TEXT,
} from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createFx } from './fx.js';
import { createInput, ACTION_CONFIRM, ACTION_JUMP, ACTION_HIDE, ACTION_PAUSE, ACTION_MUTE, ACTION_RESTART } from './input.js';
import { makeTurkey } from './art.js';
import { createWorld } from './world.js';
import { createFarmer, FARMER_SEARCH } from './farmer.js';
import { createHud } from './hud.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_END = 'end';

const JUMPABLE = new Set(['fence', 'pumpkin', 'crate', 'pitchfork', 'table', 'pot', 'barrel', 'hay']);

export function createGame(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.sky);
  scene.fog = new THREE.Fog(PALETTE.fog, 30, 78);

  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 200);
  camera.position.set(0, 4.6, 11.5);

  const hemi = new THREE.HemisphereLight(0xffe0b3, 0x8a6b3f, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(PALETTE.sun, 1.7);
  sun.position.set(8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.camera.far = 50;
  scene.add(sun);

  const audio = createAudio();
  const fx = createFx(scene);
  const hud = createHud();
  const input = createInput(canvas);

  const turkeyMesh = makeTurkey();
  scene.add(turkeyMesh);
  const turkey = {
    lane: 1, x: 0, y: 0, vy: 0, z: 0,
    jumping: false, hidden: false, hideTimer: 0,
    stumble: 0, invulnerable: 0, runPhase: 0, laneCooldown: 0,
  };

  let seed = Math.floor(Math.random() * 4294967296);
  let random = createRandom(seed);
  let world = createWorld(scene, random);
  let farmer = createFarmer(scene);

  let screen = SCREEN_TITLE;
  let best = readBest();
  let lives = LIVES;
  let escaped = false;
  // Game-feel state (game-feel skill): trauma-based shake, squash & stretch,
  // mud slow, running dust, milestone chain. None of it touches the sim.
  let trauma = 0;
  let shakeT = 0;
  let slowTimer = 0;
  let dustTimer = 0;
  let landSquash = 0;
  let nextMilestone = 0;
  let wasJumping = false;
  let endShown = false;

  /** Stage mood: sky gradient, fog and lights shift per stage — morning,
      dusk, kitchen warmth — so each stage feels like a different place. */
  function applyStageMood(index) {
    const mood = SKIES[index];
    world.setSky(index);
    hemi.color.setHex(mood.hemiSky);
    hemi.groundColor.setHex(mood.hemiGround);
    hemi.intensity = mood.hemi;
    sun.color.set(mood.sun);
    sun.intensity = mood.sunI;
    sun.position.set(mood.sunPos[0], mood.sunPos[1], mood.sunPos[2]);
  }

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
      // Storage can be off: the best score then lasts this visit only.
    }
  }

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function resetRun(newSeed) {
    seed = newSeed ?? Math.floor(Math.random() * 4294967296);
    random = createRandom(seed);
    world.reseed(random);
    world.reset();
    farmer.reset();
    turkey.lane = 1;
    turkey.x = 0;
    turkey.y = 0;
    turkey.vy = 0;
    turkey.jumping = false;
    turkey.hidden = false;
    turkey.hideTimer = 0;
    turkey.stumble = 0;
    turkey.invulnerable = 0;
    turkey.laneCooldown = 0;
    lives = LIVES;
    escaped = false;
    trauma = 0;
    slowTimer = 0;
    dustTimer = 0;
    landSquash = 0;
    nextMilestone = 0;
    wasJumping = false;
    endShown = false;
    applyStageMood(0);
    hud.setLives(lives);
    hud.setCombo(0);
    hud.setScore(0, best);
    hud.setDistance(0, ESCAPE_DISTANCE);
    hud.setFarmerGap(farmer.gap, FARMER_MAX_GAP);
    hud.setStage(STAGES[0].label);
    hud.clearMessage();
  }

  function startRun(newSeed) {
    resetRun(newSeed);
    screen = SCREEN_PLAY;
    hud.showPlay();
    hud.banner('RUN! The farmer is coming!', 1600);
    audio.unlock();
    audio.gobble();
  }

  function endRun(wasEscaped) {
    escaped = wasEscaped;
    screen = SCREEN_END;
    const score = world.state.score;
    if (score > best) {
      best = score;
      saveBest(best);
    }
    if (wasEscaped) {
      audio.win();
      fx.leaves(turkey.x, turkey.y, turkey.z, 30);
    } else audio.caught();
    hud.showEnd({
      escaped: wasEscaped,
      score,
      distance: world.state.distance,
      corn: world.state.corn,
      goldCorn: world.state.goldCorn,
      best,
    });
  }

  function tryHide() {
    if (turkey.hidden || turkey.jumping) return;
    const hay = world.haystackNear(turkey);
    if (!hay) return;
    hay.userData.used = true;
    turkey.hidden = true;
    turkey.hideTimer = HIDE_SECONDS;
    farmer.startSearch();
    audio.hide();
    audio.search();
    hud.banner('HIDDEN! The farmer is searching…', 2200);
  }

  function doJump() {
    if (turkey.hidden || turkey.jumping) return;
    turkey.vy = JUMP_VELOCITY;
    turkey.jumping = true;
    audio.jump();
  }

  function stepPlay(dt) {
    // Steering: a held key changes lane at most once per 0.18 s, so holding
    // left does not fling the turkey across all three lanes.
    const dir = input.direction();
    if (turkey.laneCooldown > 0) turkey.laneCooldown -= dt;
    if (dir !== 0 && !turkey.hidden && turkey.laneCooldown <= 0) {
      turkey.lane = Math.max(0, Math.min(2, turkey.lane + dir));
      turkey.laneCooldown = 0.18;
    }
    const targetX = LANES[turkey.lane];
    turkey.x += (targetX - turkey.x) * Math.min(1, dt * 12);

    // Jump physics.
    if (turkey.jumping) {
      turkey.vy += GRAVITY * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y <= 0) {
        turkey.y = 0;
        turkey.vy = 0;
        turkey.jumping = false;
      }
    }
    // Landing: squash + dust puff (game-feel: squash & stretch).
    if (wasJumping && !turkey.jumping) {
      landSquash = 0.14;
      fx.dust(turkey.x, 0, turkey.z, 6);
      audio.land();
    }
    wasJumping = turkey.jumping;

    // Timers.
    if (turkey.stumble > 0) turkey.stumble -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (slowTimer > 0) slowTimer -= dt;

    // Hiding freezes the world while the farmer searches.
    if (turkey.hidden) {
      turkey.hideTimer -= dt;
      if (turkey.hideTimer <= 0) {
        turkey.hidden = false;
        hud.banner('He lost you! RUN!', 1200);
      }
    }

    const speedScale = turkey.stumble > 0 ? 0.5 : slowTimer > 0 ? 0.55 : 1;
    let events = { hitKind: null, corn: false, goldCorn: false, stageChanged: -1, escaped: false, slow: false, combo: 0, goldenStreak: false };
    if (!turkey.hidden) {
      events = world.step(dt * speedScale, turkey);
    }
    const farmerResult = farmer.update(dt, turkey, world.state.stageIndex, turkey.hidden);

    // Running dust: a small puff at the feet every few steps.
    if (!turkey.jumping && !turkey.hidden) {
      dustTimer += dt;
      if (dustTimer > 0.3) {
        dustTimer = 0;
        fx.dust(turkey.x, 0, turkey.z + 0.4, 2);
      }
    }

    // Corn: sparkle burst + combo chain on the HUD.
    if (events.corn) {
      audio.corn();
      fx.cornSparkle(turkey.x, turkey.y, turkey.z, false);
      hud.setCombo(events.combo);
    }
    if (events.goldCorn) {
      audio.goldCorn();
      fx.cornSparkle(turkey.x, turkey.y, turkey.z, true);
      hud.setCombo(events.combo);
    }
    if (events.goldenStreak) {
      hud.banner('🌽 GOLDEN STREAK! Grab them all!', 1800);
      audio.goldCorn();
    }
    // Mud: bogged down for a second, brown splat, squelch.
    if (events.slow) {
      slowTimer = 1.0;
      audio.squelch();
      fx.mudSplat(turkey.x, turkey.y, turkey.z);
    }

    // Distance milestones: a banner + leaf confetti every 300 m.
    if (nextMilestone < MILESTONES.length && world.state.distance >= MILESTONES[nextMilestone]) {
      hud.banner(MILESTONE_TEXT[MILESTONES[nextMilestone]], 1800);
      audio.stage();
      fx.leaves(turkey.x, turkey.y, turkey.z, 18);
      nextMilestone += 1;
    }

    // Stage changes.
    if (events.stageChanged >= 0) {
      const stage = STAGES[events.stageChanged];
      hud.setStage(stage.label);
      hud.banner(`${stage.label.toUpperCase()} — it gets harder now!`, 1800);
      audio.stage();
      applyStageMood(events.stageChanged);
    }

    // Hits.
    if (events.hitKind && turkey.invulnerable <= 0 && !turkey.hidden) {
      lives -= 1;
      turkey.stumble = STUMBLE_SECONDS;
      turkey.invulnerable = INVULNERABLE_SECONDS;
      trauma = Math.min(1, trauma + 0.7);
      fx.feathers(turkey.x, turkey.y, turkey.z);
      hud.flash();
      audio.hit();
      const caughtByFarmer = farmer.stumble(world.state.stageIndex === 2);
      if (lives <= 0 || caughtByFarmer) {
        hud.setLives(Math.max(0, lives));
        endRun(false);
        return;
      }
      hud.banner(lives === 1 ? 'HIT! One life left — the farmer is close!' : `HIT! ${lives} lives left!`, 1400);
    }

    // The farmer caught up on his own (kitchen pressure).
    if (farmerResult.caught) {
      endRun(false);
      return;
    }
    if (farmerResult.spotted) {
      hud.banner('SPOTTED! He is right behind you!', 1300);
      audio.spotted();
      trauma = Math.min(1, trauma + 0.25);
    }

    // Escape!
    if (events.escaped) {
      endRun(true);
      return;
    }

    // HUD.
    hud.setScore(world.state.score, best);
    hud.setDistance(world.state.distance, ESCAPE_DISTANCE);
    hud.setLives(lives);
    hud.setFarmerGap(farmer.gap, FARMER_MAX_GAP);
  }

  function stepTitle(dt) {
    // The farm idles behind the title: the turkey pecks, leaves fall.
    // A ghost turkey (lane -1) is passed so no obstacle can ever collide
    // with the hero while the title is up.
    world.step(dt * 0.25, { lane: -1, z: 0, y: 0 });
    farmer.update(dt * 0.25, turkey, 0, false);
    turkey.runPhase += dt * 6;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      hud.setMuted(audio.toggleMute());
    }
    if (screen === SCREEN_TITLE) {
      if (actions & (ACTION_CONFIRM | ACTION_JUMP)) startRun();
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_JUMP) doJump();
      if (actions & ACTION_HIDE) tryHide();
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSE;
        hud.showPause();
      }
    } else if (screen === SCREEN_PAUSE) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM | ACTION_JUMP)) {
        screen = SCREEN_PLAY;
        hud.hidePause();
      }
    } else if (screen === SCREEN_END) {
      if (actions & (ACTION_CONFIRM | ACTION_JUMP | ACTION_RESTART)) startRun();
    }
  }

  function render(dt = 0.016) {
    // Trauma-based shake (game-feel): shake = trauma^2, summed sines so it
    // never buzzes like static, decaying in real time.
    if (trauma > 0) trauma = Math.max(0, trauma - dt * 1.4);
    shakeT += dt;
    const shakeAmp = trauma * trauma;
    fx.update(dt);
    if (landSquash > 0) landSquash -= dt;

    // Turkey pose: run cycle, jump tuck, hide crouch, stumble wobble.
    turkey.runPhase += 0.16;
    const t = turkey;
    turkeyMesh.position.set(t.x, t.y + (t.hidden ? 0 : Math.abs(Math.sin(t.runPhase)) * 0.06), t.z);
    turkeyMesh.rotation.y = 0;
    // Squash & stretch (game-feel): stretch rising, squash falling and on
    // landing, springing back to exactly 1 — never drifting off rest.
    let sx = 1;
    let sy = 1;
    if (t.jumping) {
      if (t.vy > 0) { sx = 0.88; sy = 1.18; }
      else { sx = 1.08; sy = 0.94; }
    } else if (landSquash > 0) {
      sx = 1.18;
      sy = 0.8;
    }
    if (t.hidden) {
      turkeyMesh.scale.set(1, 0.55, 1);
      turkeyMesh.position.y = 0;
    } else {
      turkeyMesh.scale.set(sx, sy, sx);
    }
    if (t.jumping) {
      turkeyMesh.rotation.x = -0.25;
      turkeyMesh.userData.wingL.rotation.z = -0.9;
      turkeyMesh.userData.wingR.rotation.z = 0.9;
    } else {
      turkeyMesh.rotation.x = 0;
      turkeyMesh.userData.wingL.rotation.z = 0.25 + Math.sin(t.runPhase) * 0.35;
      turkeyMesh.userData.wingR.rotation.z = -0.25 - Math.sin(t.runPhase) * 0.35;
    }
    if (t.invulnerable > 0 && screen === SCREEN_PLAY) {
      turkeyMesh.visible = Math.floor(performance.now() / 120) % 2 === 0;
    } else {
      turkeyMesh.visible = true;
    }
    // Farmer's hat bobs as he runs (farmer.js handles the rest).
    // Chase camera, with trauma shake on hits.
    const shakeX = shakeAmp > 0
      ? (Math.sin(shakeT * 31) * 0.45 + Math.sin(shakeT * 17) * 0.25) * shakeAmp : 0;
    const shakeY = shakeAmp > 0 ? Math.sin(shakeT * 23) * shakeAmp * 0.3 : 0;
    camera.position.set(t.x * 0.45 + shakeX, 4.2 + shakeY, 10.5);
    camera.lookAt(t.x * 0.6, 1.2, -10);
    renderer.render(scene, camera);
  }

  // Buttons (mouse play + menu taps).
  hud.onStartClick(() => {
    if (screen === SCREEN_TITLE) startRun();
    else if (screen === SCREEN_PAUSE) {
      screen = SCREEN_PLAY;
      hud.hidePause();
    }
  });
  hud.onRestartClick(() => { if (screen === SCREEN_END) startRun(); });
  hud.onMuteClick(() => hud.setMuted(audio.toggleMute()));
  hud.onLaneClick((dir) => {
    if (screen === SCREEN_PLAY && !turkey.hidden) {
      turkey.lane = Math.max(0, Math.min(2, turkey.lane + dir));
    }
  });
  hud.onJumpClick(() => { if (screen === SCREEN_PLAY) doJump(); });
  hud.onHideClick(() => { if (screen === SCREEN_PLAY) tryHide(); });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSE;
      hud.showPause();
    }
  });

  hud.showTitle(best);
  hud.setMuted(false);

  // The autopilot used by screenshots and by the play-test: look ahead,
  // jump the low stuff, sidestep the rest, hide when the farmer is close.
  function autopilot(dt) {
    const ahead = world.obstacles
      .filter((o) => o.userData.lane === turkey.lane && o.position.z > turkey.z - 20 && o.position.z < turkey.z)
      .sort((a, b) => b.position.z - a.position.z)[0];
    if (ahead) {
      const dz = turkey.z - ahead.position.z;
      const kind = ahead.userData.kind;
      // Hide only when the haystack is actually beside the turkey.
      if (kind === 'hay' && farmer.gap < 5 && dz < 2.5) {
        tryHide();
        return;
      }
      if (JUMPABLE.has(kind)) {
        // Jump so the apex (0.37 s after take-off) meets the obstacle.
        if (dz < world.state.speed * 0.37 && !turkey.jumping) doJump();
        return;
      }
      // Sidestep: pick a lane with nothing in the next 20 m.
      for (const lane of [0, 1, 2]) {
        if (lane === turkey.lane) continue;
        const blocked = world.obstacles.some((o) => o.userData.lane === lane && o.position.z > turkey.z - 20 && o.position.z < turkey.z + 1);
        if (!blocked) {
          turkey.lane = lane;
          return;
        }
      }
      if (dz < world.state.speed * 0.37 && !turkey.jumping) doJump();
    }
  }

  const game = {
    get screen() { return screen; },
    get lives() { return lives; },
    get best() { return best; },
    get escaped() { return escaped; },
    get seed() { return seed; },
    get world() { return world; },
    get farmer() { return farmer; },
    turkey,
    hud,
    audio,
    startRun,
    resetRun,
    autopilot,
    /** One fixed step of play (used by shots and tests). */
    stepPlay,
    stepTitle,
    handleActions,
    render,
    /** Force the caught end screen (play-test / caught shot). */
    forceCaught() {
      lives = 0;
      farmer.gap = 0;
      endRun(false);
    },
    /** Force the escaped end screen (play-test / escaped shot). */
    forceEscaped() {
      endRun(true);
    },
    /** Jump straight to the title screen (title shot). */
    toTitle() {
      resetRun(seed);
      screen = SCREEN_TITLE;
      hud.showTitle(best);
    },
  };

  // Fixed-step main loop.
  let accumulator = 0;
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const realDt = Math.min((now - last) / 1000, 0.1);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      if (screen === SCREEN_TITLE) stepTitle(STEP);
      else if (screen === SCREEN_PLAY) stepPlay(STEP);
      accumulator -= STEP;
      if (screen === SCREEN_END && !endShown) {
        endShown = true;
        break;
      }
    }
    render(realDt);
  }

  return { game, frame };
}
