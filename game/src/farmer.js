// The farmer AI: three states, one job — catch the turkey.
//   CHASE  — runs behind the turkey; every stumble lets him close the gap.
//   SEARCH — the turkey hid behind a haystack: he stops, looks around with a
//            "?" over his head, then gives up a few metres behind.
//   CORNER — in the kitchen he presses harder: hits cost more and he gains
//            ground even while the turkey runs clean.
import { makeFarmer } from './art.js';
import {
  FARMER_START_GAP, FARMER_MAX_GAP, FARMER_HIT_COST, FARMER_KITCHEN_HIT_COST,
  FARMER_RECOVER_RATE, FARMER_KITCHEN_CLOSE_RATE, FARMER_SEARCH_BONUS, FARMER_SPOTTED_GAP,
} from './config.js';

export const FARMER_CHASE = 'CHASE';
export const FARMER_SEARCH = 'SEARCH';
export const FARMER_CORNER = 'CORNER';

export function createFarmer(scene) {
  const group = makeFarmer();
  scene.add(group);
  let gap = FARMER_START_GAP;
  let mode = FARMER_CHASE;
  let searchTimer = 0;
  let runPhase = 0;
  let spottedAnnounced = false;

  return {
    group,
    get gap() { return gap; },
    get mode() { return mode; },
    set gap(value) { gap = Math.max(0, Math.min(FARMER_MAX_GAP, value)); },
    set mode(value) { mode = value; },

    reset() {
      gap = FARMER_START_GAP;
      mode = FARMER_CHASE;
      searchTimer = 0;
      spottedAnnounced = false;
      group.position.set(0, 0, gap);
      group.rotation.set(0, 0, 0);
    },

    /** A stumble: the farmer lunges closer. Returns true when he catches the turkey. */
    stumble(kitchen) {
      gap -= kitchen ? FARMER_KITCHEN_HIT_COST : FARMER_HIT_COST;
      if (gap <= 0) {
        gap = 0;
        return true;
      }
      return false;
    },

    /** The turkey hid: the farmer stops and searches. */
    startSearch() {
      mode = FARMER_SEARCH;
      searchTimer = 3.0;
    },

    update(dt, turkey, stageIndex, hidden) {
      runPhase += dt * (mode === FARMER_CHASE ? 11 : 4);
      if (mode === FARMER_SEARCH) {
        searchTimer -= dt;
        // He looks left, then right, hunting for the turkey.
        group.userData.head.rotation.y = Math.sin(searchTimer * 4) * 0.7;
        group.userData.armL.rotation.x = -0.6;
        if (searchTimer <= 0) {
          mode = stageIndex === 2 ? FARMER_CORNER : FARMER_CHASE;
          gap = Math.min(FARMER_MAX_GAP, gap + FARMER_SEARCH_BONUS);
          group.userData.head.rotation.y = 0;
        }
      } else {
        if (stageIndex === 2 && mode === FARMER_CHASE) mode = FARMER_CORNER;
        if (stageIndex !== 2 && mode === FARMER_CORNER) mode = FARMER_CHASE;
        if (!hidden) {
          if (mode === FARMER_CORNER) gap -= FARMER_KITCHEN_CLOSE_RATE * dt;
          else gap = Math.min(FARMER_MAX_GAP, gap + FARMER_RECOVER_RATE * dt);
        }
        group.userData.head.rotation.y = 0;
      }

      // He runs in the turkey's lane, a gap behind it, legs pumping.
      // When he closes in he drifts to the side, reaching for the turkey —
      // so the turkey itself stays visible instead of hiding behind him.
      const lateral = gap < 6 ? 1.5 : 0;
      const targetX = turkey.x + lateral;
      if (dt === 0) group.position.x = targetX;
      else group.position.x += (targetX - group.position.x) * Math.min(1, dt * 6);
      group.position.z = turkey.z + gap;
      group.position.y = Math.abs(Math.sin(runPhase)) * 0.14;
      group.rotation.y = 0;
      group.userData.legs.rotation.x = Math.sin(runPhase) * 0.45;
      group.userData.armR.rotation.x = -0.4 + Math.sin(runPhase) * 0.5;
      // Taunt: when he is close he waves the pitchfork at the turkey.
      if (group.userData.fork) {
        group.userData.fork.rotation.z = gap < 5
          ? -0.35 + Math.sin(runPhase * 2.2) * 0.55
          : -0.35;
      }
      if (mode === FARMER_SEARCH) group.userData.legs.rotation.x = 0;

      // "SPOTTED!" is announced once per approach, when he gets close.
      let spotted = false;
      if (gap <= FARMER_SPOTTED_GAP && !spottedAnnounced && mode !== FARMER_SEARCH) {
        spottedAnnounced = true;
        spotted = true;
      } else if (gap > FARMER_SPOTTED_GAP + 1) {
        spottedAnnounced = false;
      }
      return { caught: gap <= 0 && mode !== FARMER_SEARCH, spotted };
    },
  };
}
