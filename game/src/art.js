// Original low-poly art for Turkey Run: the turkey, the farmer and every
// prop are built here from Three.js primitives with flat Lambert materials.
// Nothing is loaded from a file — the whole scene is code.
import * as THREE from 'three';
import { PALETTE } from './config.js';

const materials = {};
export function mat(color) {
  if (!materials[color]) materials[color] = new THREE.MeshLambertMaterial({ color });
  return materials[color];
}

function mesh(geometry, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/** The hero: a plump brown turkey with a fanned tail, orange beak and red wattle. */
export function makeTurkey() {
  const turkey = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.55, 12, 10), PALETTE.turkeyBody, 0, 0.62, 0);
  body.scale.set(0.9, 1, 1.15);
  turkey.add(body);
  const head = mesh(new THREE.SphereGeometry(0.26, 10, 8), PALETTE.turkeyHead, 0, 1.28, -0.42);
  turkey.add(head);
  const beak = mesh(new THREE.ConeGeometry(0.09, 0.28, 6), PALETTE.turkeyBeak, 0, 1.24, -0.68);
  beak.rotation.x = -Math.PI / 2;
  turkey.add(beak);
  const wattle = mesh(new THREE.SphereGeometry(0.08, 8, 6), PALETTE.turkeyWattle, 0, 1.1, -0.62);
  wattle.scale.set(0.7, 1.4, 0.7);
  turkey.add(wattle);
  const eyeGeo = new THREE.SphereGeometry(0.045, 8, 6);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.14, 1.34, -0.6);
    turkey.add(eye);
  }
  // Fanned tail: five flattened cones in red, gold and orange.
  const tailColors = [PALETTE.featherRed, PALETTE.featherGold, PALETTE.featherOrange, PALETTE.featherGold, PALETTE.featherRed];
  tailColors.forEach((color, i) => {
    const feather = mesh(new THREE.ConeGeometry(0.16, 0.85, 4), color, 0, 0, 0);
    feather.scale.set(1, 1, 0.28);
    const angle = (i - 2) * 0.38;
    feather.position.set(Math.sin(angle) * 0.5, 1.05, 0.5 + Math.cos(angle) * 0.12);
    feather.rotation.set(0.5, angle, 0);
    turkey.add(feather);
  });
  // Wings.
  const wingGeo = new THREE.SphereGeometry(0.3, 8, 6);
  for (const side of [-1, 1]) {
    const wing = mesh(wingGeo, PALETTE.turkeyWing, side * 0.48, 0.72, 0.05);
    wing.scale.set(0.35, 0.9, 1.1);
    wing.rotation.z = side * 0.25;
    wing.name = side < 0 ? 'wingL' : 'wingR';
    turkey.add(wing);
  }
  // Legs.
  const legGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.4, 6);
  for (const side of [-1, 1]) {
    const leg = mesh(legGeo, PALETTE.turkeyBeak, side * 0.18, 0.2, 0);
    leg.name = side < 0 ? 'legL' : 'legR';
    turkey.add(leg);
  }
  turkey.userData = { wingL: turkey.getObjectByName('wingL'), wingR: turkey.getObjectByName('wingR') };
  return turkey;
}

/** The farmer: red shirt, blue overalls, straw hat, pitchfork in hand. */
export function makeFarmer() {
  const farmer = new THREE.Group();
  const legs = mesh(new THREE.BoxGeometry(0.55, 0.75, 0.35), PALETTE.farmerOveralls, 0, 0.38, 0);
  legs.name = 'legs';
  farmer.add(legs);
  const torso = mesh(new THREE.BoxGeometry(0.72, 0.7, 0.42), PALETTE.farmerShirt, 0, 1.1, 0);
  farmer.add(torso);
  const straps = mesh(new THREE.BoxGeometry(0.6, 0.16, 0.44), PALETTE.farmerOveralls, 0, 1.32, 0);
  farmer.add(straps);
  const head = mesh(new THREE.SphereGeometry(0.3, 10, 8), PALETTE.farmerSkin, 0, 1.78, 0);
  head.name = 'head';
  farmer.add(head);
  // Straw hat: brim disc + crown.
  const brim = mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 12), PALETTE.farmerHat, 0, 1.98, 0);
  farmer.add(brim);
  const crown = mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.22, 10), PALETTE.farmerHat, 0, 2.08, 0);
  farmer.add(crown);
  // Angry eyebrows.
  const browGeo = new THREE.BoxGeometry(0.16, 0.04, 0.04);
  for (const side of [-1, 1]) {
    const brow = mesh(browGeo, 0x3a2a1a, side * 0.12, 1.86, -0.28);
    brow.rotation.z = side * -0.4;
    farmer.add(brow);
  }
  // Arms: right arm holds the pitchfork.
  const armGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.62, 6);
  const armL = mesh(armGeo, PALETTE.farmerShirt, -0.45, 1.1, 0);
  armL.name = 'armL';
  armL.rotation.z = 0.5;
  farmer.add(armL);
  const armR = mesh(armGeo, PALETTE.farmerShirt, 0.45, 1.15, -0.05);
  armR.name = 'armR';
  armR.rotation.z = -0.9;
  armR.rotation.x = -0.4;
  farmer.add(armR);
  // Pitchfork: shaft + three prongs.
  const fork = new THREE.Group();
  fork.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), 0x8a5a2b, 0, 0, 0));
  for (let i = -1; i <= 1; i += 1) {
    fork.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), PALETTE.knifeBlade, i * 0.09, 0.85, 0));
  }
  fork.position.set(0.72, 1.35, -0.15);
  fork.rotation.z = -0.35;
  fork.name = 'fork';
  farmer.add(fork);
  farmer.userData = {
    legs: farmer.getObjectByName('legs'),
    head: farmer.getObjectByName('head'),
    armL: farmer.getObjectByName('armL'),
    armR: farmer.getObjectByName('armR'),
    fork: farmer.getObjectByName('fork'),
  };
  return farmer;
}

// --- Obstacles and props. Each returns a Group whose footprint is roughly
// one lane wide (2.2 m) unless noted; world.js reads userData.kind. ---

export function makeFence() {
  const g = new THREE.Group();
  for (const x of [-0.9, 0.9]) {
    g.add(mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), PALETTE.fence, x, 0.5, 0));
  }
  for (const y of [0.35, 0.75]) {
    g.add(mesh(new THREE.BoxGeometry(2.0, 0.1, 0.06), PALETTE.fence, 0, y, 0));
  }
  g.userData.kind = 'fence';
  return g;
}

export function makeHayBale() {
  const g = new THREE.Group();
  const bale = mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.1, 12), PALETTE.hay, 0, 0.75, 0);
  bale.rotation.z = Math.PI / 2;
  g.add(bale);
  const band = mesh(new THREE.CylinderGeometry(0.77, 0.77, 0.12, 12), 0xc9a227, 0, 0.75, 0);
  band.rotation.z = Math.PI / 2;
  g.add(band);
  g.userData.kind = 'hay';
  return g;
}

export function makePumpkin() {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.55, 10, 8), PALETTE.pumpkin, 0, 0.45, 0);
  body.scale.set(1, 0.8, 1);
  g.add(body);
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.25, 6), PALETTE.cornLeaf, 0, 0.9, 0));
  g.userData.kind = 'pumpkin';
  return g;
}

export function makeCrate() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.4, 1.0, 1.0), PALETTE.crate, 0, 0.5, 0));
  g.add(mesh(new THREE.BoxGeometry(1.5, 0.12, 1.1), 0x8a5a2b, 0, 1.05, 0));
  g.userData.kind = 'crate';
  return g;
}

export function makeBarrel() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12), PALETTE.barrel, 0, 0.55, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.08, 12), 0x3a3a3a, 0, 0.85, 0));
  g.userData.kind = 'barrel';
  return g;
}

export function makePitchforkTrap() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), 0x8a5a2b, 0, 0.55, 0));
  for (let i = -1; i <= 1; i += 1) {
    const prong = mesh(new THREE.ConeGeometry(0.05, 0.45, 4), PALETTE.knifeBlade, i * 0.14, 1.25, 0);
    g.add(prong);
  }
  g.userData.kind = 'pitchfork';
  return g;
}

/** The kitchen oven: a black box with a glowing orange door. One lane wide,
    so a neighbouring lane is always a fair escape. */
export function makeOven() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(3.4, 1.9, 1.0), PALETTE.oven, 0, 0.95, 0));
  const doorMat = new THREE.MeshBasicMaterial({ color: PALETTE.ovenGlow });
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 0.06), doorMat);
  // The door faces +Z: toward the turkey and the camera, so the oven glows
  // at the player instead of showing its black back.
  door.position.set(0, 0.85, 0.52);
  g.add(door);
  g.add(mesh(new THREE.BoxGeometry(3.6, 0.12, 1.1), 0x222222, 0, 1.96, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.8, 8), PALETTE.oven, 1.5, 2.3, 0.2));
  // A point light so the oven glows onto the floor.
  const glow = new THREE.PointLight(PALETTE.ovenGlow, 12, 9);
  glow.position.set(0, 1.0, 1.2);
  g.add(glow);
  g.userData.kind = 'oven';
  return g;
}

/** The carving knife: a big bright blade that swings down across one lane. */
export function makeKnife() {
  const g = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.set(0, 2.6, 0);
  // A bright, unlit blade so it reads as steel even in the warm kitchen fog.
  const bladeMat = new THREE.MeshBasicMaterial({ color: 0xf2f2f2 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.9, 0.5), bladeMat);
  blade.position.set(0, -1.0, 0);
  blade.castShadow = true;
  pivot.add(blade);
  const handle = mesh(new THREE.BoxGeometry(0.2, 0.5, 0.55), PALETTE.knifeHandle, 0, 0.1, 0);
  pivot.add(handle);
  g.add(pivot);
  // The rail it hangs from.
  g.add(mesh(new THREE.BoxGeometry(0.3, 0.25, 2.4), 0x444444, 0, 2.75, 0));
  g.userData.kind = 'knife';
  g.userData.pivot = pivot;
  return g;
}

export function makePot() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.6, 0.45, 0.7, 12), 0x555555, 0, 0.35, 0));
  const steam = mesh(new THREE.SphereGeometry(0.3, 8, 6), 0xffffff, 0, 0.95, 0);
  steam.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
  steam.castShadow = false;
  g.add(steam);
  g.userData.kind = 'pot';
  return g;
}

export function makeTable() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(2.0, 0.12, 1.2), 0x8a5a2b, 0, 0.85, 0));
  for (const [x, z] of [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]]) {
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), 0x6b4423, x, 0.42, z));
  }
  // A dinner table is set, not bare: a white plate with a pumpkin pie.
  g.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 12), 0xffffff, -0.4, 0.94, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 12), PALETTE.pumpkin, -0.4, 0.99, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.22, 8), 0xdddddd, 0.55, 1.02, -0.2));
  g.userData.kind = 'table';
  return g;
}

export function makeCorn(golden = false) {
  const g = new THREE.Group();
  const cob = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 8), golden ? 0xffb703 : PALETTE.corn, 0, 0.85, 0);
  cob.rotation.z = Math.PI / 2.4;
  g.add(cob);
  for (const side of [-1, 1]) {
    const leaf = mesh(new THREE.ConeGeometry(0.12, 0.5, 4), PALETTE.cornLeaf, side * 0.18, 0.7, 0);
    leaf.rotation.z = side * 0.7;
    g.add(leaf);
  }
  if (golden) {
    const halo = new THREE.PointLight(0xffb703, 6, 4);
    halo.position.set(0, 0.9, 0);
    g.add(halo);
  }
  g.userData.kind = golden ? 'goldcorn' : 'corn';
  return g;
}

export function makeTree(autumn = true) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.6, 8), PALETTE.treeTrunk, 0, 0.8, 0));
  const colors = autumn
    ? [PALETTE.leafOrange, PALETTE.leafGold, PALETTE.leafRed]
    : [PALETTE.treeGreen, PALETTE.treeGreen, PALETTE.cornLeaf];
  colors.forEach((color, i) => {
    const puff = mesh(new THREE.SphereGeometry(0.7 - i * 0.12, 8, 6), color, (i - 1) * 0.35, 1.9 + i * 0.35, 0);
    g.add(puff);
  });
  g.userData.kind = 'tree';
  return g;
}

export function makeBarn() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(9, 5, 7), PALETTE.barnRed, 0, 2.5, 0));
  // Gable roof: two sloped panels meeting at a ridge along X.
  for (const side of [-1, 1]) {
    const panel = mesh(new THREE.BoxGeometry(9.4, 0.18, 4.1), PALETTE.barnRoof, 0, 6.15, side * 1.55);
    panel.rotation.x = side * 0.62;
    g.add(panel);
  }
  g.add(mesh(new THREE.BoxGeometry(9.4, 0.3, 0.3), PALETTE.barnRoof, 0, 7.25, 0));
  g.add(mesh(new THREE.BoxGeometry(2.2, 2.6, 0.1), 0xffffff, 0, 1.3, -3.52));
  g.userData.kind = 'barn';
  return g;
}

/** A low leafy bush: green + autumn-orange puffs. Frames the track edges. */
export function makeBush() {
  const g = new THREE.Group();
  const colors = [PALETTE.treeGreen, PALETTE.leafOrange, PALETTE.cornLeaf, PALETTE.leafGold];
  colors.forEach((color, i) => {
    const puff = mesh(new THREE.SphereGeometry(0.55 - i * 0.07, 8, 6), color,
      (i - 1.5) * 0.42, 0.45 + (i % 2) * 0.28, (i % 2 ? 0.15 : -0.12));
    g.add(puff);
  });
  g.userData.kind = 'bush';
  return g;
}

/** A cornfield row: tall stalks with yellow cobs — a field edge, not a wall. */
export function makeCornRow() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i += 1) {
    const x = (i - 2) * 0.9;
    const stalk = mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 5), PALETTE.cornLeaf, x, 1.15, (i % 2) * 0.3);
    g.add(stalk);
    const cob = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 8), PALETTE.corn, x + 0.12, 1.5, (i % 2) * 0.3 + 0.1);
    cob.rotation.z = Math.PI / 3;
    g.add(cob);
    const leaf = mesh(new THREE.ConeGeometry(0.16, 0.7, 4), PALETTE.treeGreen, x - 0.15, 1.7, (i % 2) * 0.3);
    leaf.rotation.z = 0.6;
    g.add(leaf);
  }
  g.userData.kind = 'cornrow';
  return g;
}

/** A kitchen window: wooden frame, amber sky and tree silhouettes outside.
    It faces +Z (toward the turkey and the camera). */
export function makeKitchenWindow() {
  const g = new THREE.Group();
  const frame = PALETTE.fence;
  // Frame: top/bottom/left/right bars around a 3.4 x 2.6 opening.
  g.add(mesh(new THREE.BoxGeometry(4.2, 0.35, 0.18), frame, 0, 2.95, 0));
  g.add(mesh(new THREE.BoxGeometry(4.2, 0.35, 0.18), frame, 0, 0.15, 0));
  g.add(mesh(new THREE.BoxGeometry(0.35, 3.1, 0.18), frame, -1.95, 1.55, 0));
  g.add(mesh(new THREE.BoxGeometry(0.35, 3.1, 0.18), frame, 1.95, 1.55, 0));
  g.add(mesh(new THREE.BoxGeometry(0.14, 2.6, 0.1), frame, 0, 1.55, 0));
  g.add(mesh(new THREE.BoxGeometry(3.4, 0.14, 0.1), frame, 0, 1.55, 0));
  // Sky seen through the glass (unlit so it stays bright).
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 2.7),
    new THREE.MeshBasicMaterial({ color: 0xffd9a0 }),
  );
  sky.position.set(0, 1.55, -0.12);
  g.add(sky);
  // Tree silhouettes outside: dark green cones + trunks on the sky plane.
  const silColors = [0x3d6b35, 0x588157, 0x2d6a4f];
  [[-1.1, 0.9], [0.2, 1.15], [1.25, 0.8]].forEach(([x, h], i) => {
    const trunk = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 5), 0x4a3220, x, 0.45, -0.06);
    trunk.castShadow = false;
    g.add(trunk);
    const crown = mesh(new THREE.ConeGeometry(0.55, h + 0.7, 6), silColors[i], x, 0.7 + (h + 0.7) / 2, -0.06);
    crown.castShadow = false;
    g.add(crown);
  });
  // A warm sun disc in the sky.
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff2d0 }),
  );
  sun.position.set(1.1, 2.3, -0.1);
  g.add(sun);
  g.userData.kind = 'window';
  return g;
}

/** A hanging herb bundle: dried green herbs tied under the kitchen ceiling. */
export function makeHerbBundle() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 4), 0x8a5a2b, 0, 2.9, 0));
  for (let i = -1; i <= 1; i += 1) {
    const herb = mesh(new THREE.ConeGeometry(0.16, 0.75, 5), PALETTE.cornLeaf, i * 0.16, 2.35, 0);
    herb.rotation.x = Math.PI;
    g.add(herb);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 6), 0xc9a227, 0, 2.55, 0));
  g.userData.kind = 'herb';
  return g;
}

/** The forest gate: two big autumn trees flanking a wooden arch over the
    track — the escape's finish line. The beam sits high, never blocking play. */
export function makeForestGate() {
  const g = new THREE.Group();
  for (const side of [-1, 1]) {
    const tree = makeTree(true);
    tree.scale.setScalar(1.7);
    tree.position.set(side * 6.5, 0, 0);
    g.add(tree);
    const post = mesh(new THREE.BoxGeometry(0.35, 3.6, 0.35), PALETTE.fence, side * 3.4, 1.8, 0);
    g.add(post);
  }
  g.add(mesh(new THREE.BoxGeometry(7.6, 0.3, 0.3), PALETTE.fence, 0, 3.6, 0));
  g.add(mesh(new THREE.BoxGeometry(7.6, 0.18, 0.18), PALETTE.fence, 0, 3.25, 0));
  g.userData.kind = 'gate';
  return g;
}

/** A puffy white cloud: 4-5 soft spheres. Unlit white (MeshBasic) so the
    clouds stay bright against the sky instead of turning muddy brown in
    the warm light — Lambert shading made their undersides read as dirt. */
export function makeCloud() {
  const g = new THREE.Group();
  const white = new THREE.MeshBasicMaterial({ color: PALETTE.cloudWhite, transparent: true, opacity: 0.96, fog: false });
  const puffs = [[0, 0, 0, 1.1], [1.2, -0.15, 0.2, 0.8], [-1.1, -0.1, -0.1, 0.85], [0.4, 0.45, -0.2, 0.7], [-0.5, 0.4, 0.15, 0.65]];
  for (const [x, y, z, r] of puffs) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), white);
    puff.position.set(x, y, z);
    puff.castShadow = false;
    g.add(puff);
  }
  g.userData.kind = 'cloud';
  return g;
}

/** A distant bird: two thin dark wings in a V. Flaps via userData wings. */
export function makeBird() {
  const g = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: 0x2b2b2b });
  const wingGeo = new THREE.BoxGeometry(0.55, 0.03, 0.14);
  const wingL = new THREE.Mesh(wingGeo, dark);
  wingL.position.set(-0.28, 0, 0);
  wingL.rotation.z = 0.5;
  const wingR = new THREE.Mesh(wingGeo, dark);
  wingR.position.set(0.28, 0, 0);
  wingR.rotation.z = -0.5;
  g.add(wingL);
  g.add(wingR);
  g.userData.kind = 'bird';
  g.userData.wingL = wingL;
  g.userData.wingR = wingR;
  return g;
}

/** A mud puddle: a flat brown disc with darker blobs. It slows the turkey
    (no life lost) — a soft hazard that reads instantly as mud. */
export function makeMud() {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 14),
    new THREE.MeshLambertMaterial({ color: PALETTE.mud }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  disc.receiveShadow = true;
  g.add(disc);
  for (const [x, z, r] of [[0.4, 0.3, 0.45], [-0.45, -0.25, 0.38], [0.1, -0.55, 0.3]]) {
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(r, 10),
      new THREE.MeshLambertMaterial({ color: PALETTE.mudDark }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.set(x, 0.04, z);
    g.add(blob);
  }
  g.userData.kind = 'mud';
  return g;
}

/** A pan hanging from a hook: dark metal pan + wooden handle, sways gently. */
export function makeHangingPan() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4), 0x8a5a2b, 0, 2.95, 0));
  const pan = mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.14, 12), PALETTE.panMetal, 0, 2.45, 0);
  g.add(pan);
  const handle = mesh(new THREE.BoxGeometry(0.09, 0.5, 0.06), 0x8a5a2b, 0.48, 2.5, 0);
  handle.rotation.z = -0.5;
  g.add(handle);
  g.userData.kind = 'pan';
  return g;
}

/** A woven rug: flat red plane with a gold border, laid on the kitchen floor. */
export function makeRug() {
  const g = new THREE.Group();
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 2.4),
    new THREE.MeshLambertMaterial({ color: PALETTE.rugRed }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.03;
  rug.receiveShadow = true;
  g.add(rug);
  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.8),
    new THREE.MeshLambertMaterial({ color: PALETTE.rugGold }),
  );
  border.rotation.x = -Math.PI / 2;
  border.position.y = 0.04;
  g.add(border);
  const inner = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.4),
    new THREE.MeshLambertMaterial({ color: PALETTE.rugRed }),
  );
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.05;
  g.add(inner);
  g.userData.kind = 'rug';
  return g;
}

/** A long ground slab; world.js recycles three of them under the turkey. */
export function makeGroundSlab(kind) {
  const color = kind === 'kitchen' ? PALETTE.groundTile : kind === 'barn' ? PALETTE.groundDirt : PALETTE.groundGrass;
  const slab = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 40),
    new THREE.MeshLambertMaterial({ color }),
  );
  slab.rotation.x = -Math.PI / 2;
  slab.receiveShadow = true;
  if (kind === 'kitchen') {
    // A real tiled floor: warm cream / terracotta checker, drawn once on a
    // canvas so the kitchen reads as a busy room instead of a brown void.
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const tile = 32;
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#e8c898' : '#c98d5f';
        ctx.fillRect(x * tile, y * tile, tile, tile);
        ctx.strokeStyle = 'rgba(90, 50, 20, 0.35)';
        ctx.strokeRect(x * tile + 0.5, y * tile + 0.5, tile - 1, tile - 1);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 5);
    tex.colorSpace = THREE.SRGBColorSpace;
    slab.material = new THREE.MeshLambertMaterial({ map: tex });
  }
  // A dirt path down the middle of the farmyard and barn. Narrow enough
  // that the grass frames it — a wide path turns the near foreground into
  // a flat brown strip in the title shot. The child plane shares the
  // slab's rotation, so it needs no rotation of its own — only a small
  // lift along the slab's local Z (world Y) to avoid z-fighting.
  if (kind !== 'kitchen') {
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(6.0, 40),
      new THREE.MeshLambertMaterial({ color: PALETTE.groundDirt }),
    );
    path.position.set(0, 0, 0.02);
    path.receiveShadow = true;
    slab.add(path);
  }
  return slab;
}
