// The overworld: owns terrain, plants, sky and buildings, and answers "can I stand here?".
import * as THREE from 'three';
import * as T from './terrain.js';
import { Flora, Grass } from './flora.js';
import { Sky } from './sky.js';
import { buildStructures } from './structures.js';
import { REGIONS, BIOMES, CHESTS, HALF, TOWNS } from './worldData.js';
import { Kit, mat } from './kit.js';
import { shared } from './rig.js';
import { clamp } from './util.js';

export class World {
  constructor() { this.scene = new THREE.Scene(); this.time = shared.time; this.kind = 'world'; this.region = REGIONS[0]; this.unlocked = 0; }
  async build(report) {
    await T.generate(report); await report(0.82, 'Growing forests'); this.sky = new Sky(this.scene); this.terrain = new T.Terrain(); this.scene.add(this.terrain.group); this.flora = new Flora(); this.scene.add(this.flora.group);
    await report(0.9, 'Building towns'); const S = buildStructures(this); Object.assign(this, { pois: S.pois, spots: S.spots, wards: S.wards }); this.scene.add(S.group); this.structs = S.group; for (const c of S.circles) this.flora.collider(...c); this.boxes = S.boxes.map((b) => ({ x: b[0], z: b[1], hw: b[2], hd: b[3], c: Math.cos(b[4]), s: Math.sin(b[4]), r: Math.hypot(b[2], b[3]) }));
    this.chests = CHESTS.map(([region, x, z, item, n], i) => { // nudge each chest onto open, reachable ground
      for (let k = 0; k < 60; k++) { const a = k * 2.4, d = k * 0.9, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (T.regionAt(px, pz).id === region && this.standable(px, pz) && !this.flora.hit(px, pz, 1.2) && T.normalAt(px, pz).y > 0.86) { x = px; z = pz; break; } } const K = new Kit(); K.box('wood', '#8a5a34', 0.9, 0.5, 0.6, 0, 0.25, 0, 0, 0.06).cyl('wood', '#a06a3e', 0.3, 0.3, 0.9, 0, 0.5, 0, 16, [0, 0, Math.PI / 2]); for (const s of [-0.34, 0, 0.34]) K.tor('metal', '#e8c050', 0.31, 0.03, s, 0.5, 0, [0, Math.PI / 2, 0]); K.box('metal', '#e8c050', 0.16, 0.2, 0.06, 0, 0.45, 0.32, 0, 0.02).box('metal', '#e8c050', 0.94, 0.06, 0.64, 0, 0.5, 0, 0, 0.02); const g = K.build(); g.position.set(x, T.heightAt(x, z), z); g.rotation.y = i * 1.7; this.scene.add(g); this.flora.collider(x, z, 0.5); return { id: 'c' + i, x, z, item, n, g, region }; });
    this.grass = []; await report(0.97, 'Waking the creatures');
  }
  quality(q) { for (const g of this.grass) g.dispose(); this.q = q; this.grass = []; if (q.grass) { const a = new Grass(q.grass, q.grassR, false); this.grass.push(a); this.scene.add(a.mesh); } const b = new Grass(Math.max(2600, q.grass * 0.6 | 0), Math.max(26, q.grassR * 0.9), true); this.tall = b; this.grass.push(b); this.scene.add(b.mesh); const s = this.sky.sun; s.castShadow = q.shadow > 0; if (q.shadow) { if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } s.shadow.mapSize.set(q.shadow, q.shadow); const e = q.shadowR, c = s.shadow.camera; c.left = c.bottom = -e; c.right = c.top = e; c.near = 1; c.far = 160; c.updateProjectionMatrix(); } this.sky.pu.px.value = Math.min(2, devicePixelRatio * q.scale); }
  update(dt, p, moving, o = {}) {
    this.region = T.regionAt(p.x, p.z); this.sky.update(dt, p, this.region.biome, this.q.dist, !o.freeze); this.terrain.update(p.x, p.z, this.q.dist, o.all ? 999 : 2); this.flora.update(p.x, p.z, this.q.dist * 0.82, this.q.dens, this.q.near, o.all ? 999 : 1);
    const B = BIOMES[this.region.biome]; for (const g of this.grass) g.update(p, 1); this.tall.u.uTint.value.lerp(new THREE.Color(B.tallCol || B.g1), 0.05); this.tall.u.uTA.value += ((B.tallCol ? 0.75 : 0.25) - this.tall.u.uTA.value) * 0.05; for (const w of this.wards) { w.mesh.visible = w.hi.badges > this.unlocked && Math.hypot(w.x - p.x, w.z - p.z) < this.q.dist; }
    for (const c of this.structs.children) if (c.isGroup) { if (!c.userData.s) { const b = new THREE.Box3().setFromObject(c); c.userData.s = b.getBoundingSphere(new THREE.Sphere()); } c.visible = Math.hypot(c.userData.s.center.x - p.x, c.userData.s.center.z - p.z) - c.userData.s.radius < this.q.dist * 1.05; }
  }
  height(x, z) { return T.groundAt(x, z); }
  standable(x, z) { if (Math.abs(x) > HALF - 8 || Math.abs(z) > HALF - 8) return false; if (T.onDeck(x, z)) return true; const h = T.heightAt(x, z); return T.waterAt(x, z) - h < 0.62 && !this.lava(x, z); }
  lava(x, z) { return this.lavaAt ? this.lavaAt(x, z) : (this.lavaAt = (a, b) => { for (const l of T_LAVA) if (Math.hypot(a - l.at[0], b - l.at[1]) < l.r + 5 && T.heightAt(a, b) < l.y + 0.12) return true; return false; })(x, z); }
  locked(x, z) { const r = T.regionAt(x, z); return r.badges > this.unlocked ? r : null; }
  // Moves a body with sliding; returns what stopped it, if anything.
  move(p, dx, dz, rad = 0.35) {
    let why = null; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3)); dx /= n; dz /= n;
    const ok = (x, z) => { if (!this.standable(x, z)) return false; const L = this.locked(x, z); if (L && !this.locked(p.x, p.z)) { why = L; return false; } const h0 = this.height(p.x, p.z), h1 = this.height(x, z), d = Math.hypot(x - p.x, z - p.z); return h1 - h0 < d * 1.15 + 0.02 || (T.onDeck(x, z) && h1 - h0 < 0.7) || (T.onDeck(p.x, p.z) && h1 - h0 < 0.5); };
    for (let i = 0; i < n; i++) { const x0 = p.x, z0 = p.z; if (ok(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; } else if (ok(p.x + dx, p.z)) p.x += dx; else if (ok(p.x, p.z + dz)) p.z += dz; const q = { x: p.x, z: p.z }; this.flora.push(q, rad); this.pushBoxes(q, rad); if ((q.x !== p.x || q.z !== p.z) && !(this.standable(q.x, q.z) && !this.locked(q.x, q.z))) { p.x = x0; p.z = z0; } else { p.x = q.x; p.z = q.z; } }
    return why;
  }
  pushBoxes(p, rad) { for (const b of this.boxes) { const dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > (b.r + rad) ** 2) continue; let u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c; const pu = b.hw + rad - Math.abs(u), pv = b.hd + rad - Math.abs(v); if (pu > 0 && pv > 0) { if (pu < pv) u += Math.sign(u || 1) * pu; else v += Math.sign(v || 1) * pv; p.x = b.x + u * b.c + v * b.s; p.z = b.z - u * b.s + v * b.c; } } }
  blocked(x, z, rad = 0.4) { if (!this.standable(x, z) || this.flora.hit(x, z, rad)) return true; const q = { x, z }; this.pushBoxes(q, rad); return q.x !== x || q.z !== z; }
  camLimit(from, to) { let t = 1; for (let i = 1; i <= 14; i++) { const k = i / 14, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k, z = from.z + (to.z - from.z) * k; if (T.heightAt(x, z) + 0.35 > y) { t = Math.max(0.12, k - 0.09); break; } let hit = false; for (const b of this.boxes) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > b.r * b.r) continue; if (Math.abs(dx * b.c - dz * b.s) < b.hw + 0.2 && Math.abs(dx * b.s + dz * b.c) < b.hd + 0.2 && y < T.heightAt(b.x, b.z) + 7) hit = true; } if (hit) { t = Math.max(0.12, k - 0.09); break; } } return t; }
  tall01(x, z) { return T.tallAt(x, z); }
}
import { LAVA as T_LAVA } from './worldData.js';
