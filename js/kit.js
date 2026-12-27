// Construction kit: accumulates shaped, tinted geometry per material and bakes it into a few draw calls.
import * as THREE from 'three';
import * as TX from './textures.js';
import { rgb } from './sculpt.js';
import { TAU, noise } from './util.js';

const mats = {}; export const glowNight = { value: 0 };
export function mat(k) {
  return mats[k] || (mats[k] = ({
    plain: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), gloss: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1 }), metal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.55 }),
    plaster: () => new THREE.MeshStandardMaterial({ vertexColors: true, map: TX.plaster(), roughness: 0.92 }), roof: () => new THREE.MeshStandardMaterial({ vertexColors: true, map: TX.shingle(), roughness: 0.8 }), wood: () => new THREE.MeshStandardMaterial({ vertexColors: true, map: TX.wood(), roughness: 0.85 }),
    stone: () => new THREE.MeshStandardMaterial({ vertexColors: true, map: TX.stone(), roughness: 0.9 }), tiles: () => new THREE.MeshStandardMaterial({ vertexColors: true, map: TX.tiles(), roughness: 0.55 }), glow: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
    leaf: () => new THREE.MeshLambertMaterial({ vertexColors: true, map: TX.leafCard('round'), alphaTest: 0.45, side: THREE.DoubleSide }),
    glass: () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2 }); m.onBeforeCompile = (s) => { s.uniforms.uNight = glowNight; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(1.,.72,.34)*uNight*1.5;'); }; return m; },
    crystal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.88, emissive: '#ffffff', emissiveIntensity: 0.12 }),
  })[k]());
}
const SC = { plaster: 3, roof: 1.9, wood: 1.7, stone: 2.4, tiles: 2.6 };
export function rbox(w, h, d, r = 0.08, s = 2) {
  const g = new THREE.BoxGeometry(1, 1, 1, s * 2 + 1, s * 2 + 1, s * 2 + 1), p = g.attributes.position, n = g.attributes.normal, seg = s * 2 + 1, B = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round((v + 0.5) * seg)), c = [0, 0, 0], e = [0, 0, 0]; for (let a = 0; a < 3; a++) { const sd = q[a] <= s ? -1 : 1, k = q[a] <= s ? q[a] / s : (seg - q[a]) / s; c[a] = sd * B[a]; e[a] = sd * (1 - k); } const l = Math.hypot(...e) || 1; p.setXYZ(i, c[0] + e[0] / l * r, c[1] + e[1] / l * r, c[2] + e[2] / l * r); n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); }
  return g;
}
export class Kit {
  constructor() { this.by = {}; this.M = new THREE.Matrix4(); this.st = []; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.st.push(this.M.clone()); this.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s))); return this; }
  pop() { this.M = this.st.pop(); return this; }
  add(m, g, c = '#fff', p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], o = {}) {
    if (g.index) g = g.toNonIndexed(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    if (o.smooth) g = smoothNormals(g); if (o.warp) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const v = o.warp(q.getX(i), q.getY(i), q.getZ(i)); q.setXYZ(i, v[0], v[1], v[2]); } g = smoothNormals(g, 0.8); }
    const n = g.attributes.position.count, P = g.attributes.position, Nn = g.attributes.normal, k = SC[m], col = new Float32Array(n * 3), base = typeof c === 'function' ? null : rgb(c);
    if (k && !o.uv) { const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const ax = Math.abs(Nn.getX(i)), ay = Math.abs(Nn.getY(i)), az = Math.abs(Nn.getZ(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (o.roofUv) { uv[i * 2] = o.roofUv === 'x' ? x / k : z / k; uv[i * 2 + 1] = y / k * 1.3; } else if (ay > ax && ay > az) { uv[i * 2] = x / k; uv[i * 2 + 1] = z / k; } else if (ax > az) { uv[i * 2] = z / k; uv[i * 2 + 1] = y / k; } else { uv[i * 2] = x / k; uv[i * 2 + 1] = y / k; } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    for (let i = 0; i < n; i++) { const q = base || c(P.getX(i), P.getY(i), P.getZ(i), Nn.getY(i)); col[i * 3] = q[0]; col[i * 3 + 1] = q[1]; col[i * 3 + 2] = q[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.applyMatrix4(this.M); (this.by[m] ||= []).push(g); return this;
  }
  box(m, c, w, h, d, x = 0, y = 0, z = 0, ry = 0, r = 0.06) { return this.add(m, rbox(w, h, d, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), c, [x, y, z], [0, ry, 0]); }
  cyl(m, c, r0, r1, h, x = 0, y = 0, z = 0, n = 16, rot = [0, 0, 0]) { return this.add(m, new THREE.CylinderGeometry(r1, r0, h, n), c, [x, y, z], rot); }
  sph(m, c, r, x = 0, y = 0, z = 0, s = [1, 1, 1]) { return this.add(m, new THREE.SphereGeometry(r, 18, 12), c, [x, y, z], [0, 0, 0], s); }
  tor(m, c, r, t, x = 0, y = 0, z = 0, rot = [0, 0, 0], arc = TAU) { return this.add(m, new THREE.TorusGeometry(r, t, 10, 32, arc), c, [x, y, z], rot); }
  lathe(m, c, pts, x = 0, y = 0, z = 0, n = 20) { return this.add(m, new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), n), c, [x, y, z]); }
  tube(m, c, pts, r, n = 8, seg = 20) { return this.add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, n), c); }
  rock(c, r, x, y, z, seed = 1, sq = [1, 0.75, 1], m = 'plain') { const b = rgb(c); return this.add(m, new THREE.IcosahedronGeometry(1, 3), (px, py, pz, ny) => { const k = 0.72 + 0.28 * noise(px * 2 + seed, pz * 2 + py * 2) + ny * 0.13; return [b[0] * k, b[1] * k, b[2] * k]; }, [x, y, z], [0, seed, 0], [r * sq[0], r * sq[1], r * sq[2]], { warp: (a, h, d) => { const u = (a - x) / r, v = (h - y) / r, w = (d - z) / r, f = 1 + noise(u * 1.3 + seed * 3.1, w * 1.3 + v) * 0.42 + noise(u * 3 + v * 2, w * 3 + seed) * 0.13; return [x + u * r * f, y + v * r * f, z + w * r * f]; } }); }
  crystal(c, c2, r, h, x, y, z, tilt = [0, 0, 0], m = 'crystal') { const A = rgb(c), B = rgb(c2), g = new THREE.CylinderGeometry(r * 0.62, r, h * 0.72, 6).toNonIndexed(); g.translate(0, h * 0.36, 0); const t = new THREE.ConeGeometry(r * 0.62, h * 0.28, 6).toNonIndexed(); t.translate(0, h * 0.86, 0); for (const k of [g, t]) { k.computeVertexNormals(); this.add(m, k, (px, py) => { const q = Math.min(1, Math.max(0, (py - y) / h)); return [A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q]; }, [x, y, z], tilt); } return this; }
  prismRoof(c, w, h, d, x, y, z, ry = 0, over = 0.4) { // curved gable roof, ridge along z
    this.push(x, y, z, ry); for (const s of [-1, 1]) { const n = 8, pos = [], idx = [], W = w / 2 + over, D = d / 2 + over; for (let i = 0; i <= n; i++) { const t = i / n, px = s * W * t, py = h * (1 - t) - Math.sin(Math.PI * t) * h * 0.13 + (t > 0.85 ? (t - 0.85) * 0.7 : 0); for (const q of [-1, 1]) pos.push(px, py, q * (D + Math.sin(t * 3) * 0.08)); if (i < n) { const b = i * 2; if (s > 0) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); else idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } } for (const off of [0, -0.16]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? v + off : v)), 3)); g.setIndex(off ? idx.slice().reverse() : idx); g.computeVertexNormals(); this.add('roof', g, c, undefined, undefined, undefined, { roofUv: 'z' }); } for (const q of [-1, 1]) this.tube('wood', '#8a6a4a', Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [s * W * t, h * (1 - t) - Math.sin(Math.PI * t) * h * 0.13 - 0.08 + (t > 0.85 ? (t - 0.85) * 0.7 : 0), q * (D + Math.sin(t * 3) * 0.08)]; }), 0.1, 6, 10); } this.tube('wood', '#8a6a4a', [[0, h + 0.03, -d / 2 - over - 0.1], [0, h + 0.03, d / 2 + over + 0.1]], 0.12, 8, 2); return this.pop();
  }
  gable(m, c, w, h, d, x, y, z, ry = 0) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.quadraticCurveTo(w * 0.2, h * 0.42, 0, h); s.quadraticCurveTo(-w * 0.2, h * 0.42, -w / 2, 0); this.push(x, y, z, ry); this.add(m, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), c, [0, 0, -d / 2]); return this.pop(); }
  build(o = {}) { const G = new THREE.Group(); for (const k in this.by) { const L = this.by[k]; let n = 0; for (const g of L) n += g.attributes.position.count; const uv = !!SC[k] || k === 'leaf', A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3) }; if (uv) A.uv = new Float32Array(n * 2); let f = 0; for (const g of L) { for (const a in A) A[a].set(g.attributes[a].array, f * (a === 'uv' ? 2 : 3)); f += g.attributes.position.count; g.dispose(); } const g = new THREE.BufferGeometry(); for (const a in A) g.setAttribute(a, new THREE.BufferAttribute(A[a], a === 'uv' ? 2 : 3)); const m = new THREE.Mesh(g, mat(k)); m.castShadow = k !== 'glow' && o.cast !== false; m.receiveShadow = k !== 'glow'; G.add(m); } this.by = {}; return G; }
}
export function smoothNormals(g, tol = 0.5) { // average normals of coincident corners that face a similar way
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map(), K = (i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`; for (let i = 0; i < p.count; i++) { const k = K(i); let a = m.get(k); if (!a) m.set(k, a = [0, 0, 0]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); } for (let i = 0; i < p.count; i++) { const a = m.get(K(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g;
}
