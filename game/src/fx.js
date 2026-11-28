// Juice particles: one THREE.Points pool, no textures, no network.
// Bursts fire on discrete events (corn pickup, gold corn, hit, landing,
// mud) and a small dust puff trails the turkey's feet while it runs.
// Per the game-feel skill: feedback is several small, brief, exaggerated
// responses fired together on one event — never a simulation change.
import * as THREE from 'three';

const MAX = 260;

export function createFx(scene) {
  const positions = new Float32Array(MAX * 3);
  const colors = new Float32Array(MAX * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 0.22, vertexColors: true, transparent: true, opacity: 0.95,
    depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  scene.add(points);

  const parts = [];
  for (let i = 0; i < MAX; i += 1) {
    parts.push({ alive: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, grav: 0 });
    positions[i * 3 + 1] = -999;
  }
  let cursor = 0;
  const color = new THREE.Color();

  function spawn(x, y, z, vx, vy, vz, life, grav, hex) {
    const i = cursor;
    const p = parts[i];
    cursor = (cursor + 1) % MAX;
    p.alive = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.life = life; p.maxLife = life; p.grav = grav;
    color.setHex(hex);
    colors[i * 3] = color.r; colors[i * 3 + 1] = color.g; colors[i * 3 + 2] = color.b;
    geo.attributes.color.needsUpdate = true;
  }

  function burst(x, y, z, { count = 10, colors: palette = [0xffd60a], speed = 2.5, up = 2.5, life = 0.6, grav = -6, spread = 1 } = {}) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = (0.3 + Math.random() * 0.7) * speed * spread;
      spawn(
        x, y, z,
        Math.cos(a) * r, (Math.random() * 0.9 + 0.2) * up,
        Math.sin(a) * r,
        life * (0.7 + Math.random() * 0.6), grav,
        palette[Math.floor(Math.random() * palette.length)],
      );
    }
  }

  return {
    burst,
    /** Feathers fly when the turkey is hit (large tier: 20-40 particles). */
    feathers(x, y, z) {
      burst(x, y + 0.8, z, { count: 26, colors: [0xc0392b, 0xf39c12, 0xe67e22, 0x96682e, 0xffffff], speed: 3, up: 3.5, life: 0.9, grav: -5 });
    },
    /** Gold sparkle on a corn pickup (small tier). */
    cornSparkle(x, y, z, golden) {
      burst(x, y + 0.9, z, {
        count: golden ? 16 : 8,
        colors: golden ? [0xffb703, 0xffd60a, 0xfff2d0] : [0xffd60a, 0xf4a261, 0x2d6a4f],
        speed: 1.6, up: 2.2, life: 0.55, grav: -3,
      });
    },
    /** Dust puff at the turkey's feet (running / landing). */
    dust(x, y, z, count = 3) {
      burst(x, y + 0.08, z, { count, colors: [0xd9c3a5, 0xc9a06a, 0xe8d9b8], speed: 0.9, up: 0.7, life: 0.5, grav: 0.5, spread: 0.7 });
    },
    /** Brown splat when the turkey ploughs through mud. */
    mudSplat(x, y, z) {
      burst(x, y + 0.15, z, { count: 14, colors: [0x6b4a2f, 0x4a3220, 0x8a6b3f], speed: 2, up: 2, life: 0.6, grav: -7 });
    },
    /** Leaf confetti for milestones and the escape. */
    leaves(x, y, z, count = 22) {
      burst(x, y + 1.2, z, { count, colors: [0xe76f51, 0xf4a261, 0xbc4749, 0x37d67a], speed: 2.6, up: 3.2, life: 1.1, grav: -2.5 });
    },
    update(dt) {
      let any = false;
      for (let i = 0; i < MAX; i += 1) {
        const p = parts[i];
        if (!p.alive) continue;
        any = true;
        p.life -= dt;
        if (p.life <= 0) {
          p.alive = false;
          positions[i * 3 + 1] = -999;
          continue;
        }
        p.vy += p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (p.y < 0.03 && p.grav < 0) { p.y = 0.03; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; }
        positions[i * 3] = p.x;
        positions[i * 3 + 1] = p.y;
        positions[i * 3 + 2] = p.z;
      }
      if (any) geo.attributes.position.needsUpdate = true;
    },
  };
}
