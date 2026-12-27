// Organic sculpting: blends rounded shapes as a distance field, then meshes the result into one smooth, skinned surface.
import * as THREE from 'three';
import { clamp } from './util.js';

const _c = new THREE.Color();
export const rgb = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };

function rotInv(e) { // inverse rotation matrix from euler xyz
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(e[0], e[1], e[2])).transpose().elements;
  return [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]];
}

export function ell(bone, p, r, color, o = {}) {
  return { t: 0, bone, p, r, col: rgb(color), k: o.k ?? 0.12, rot: o.rot ? rotInv(o.rot) : null, sub: o.sub, paint: o.paint, bound: Math.max(...r), minr: Math.min(...r) };
}
export function limb(bone, a, b, ra, rb, color, o = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return { t: 1, bone, bone2: o.bone2, p: a, b, d, dd: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-6, ra, rb, col: rgb(color), k: o.k ?? 0.08, sub: o.sub, paint: o.paint };
}

function dist(q, x, y, z) {
  let dx = x - q.p[0], dy = y - q.p[1], dz = z - q.p[2];
  if (q.t === 0) {
    if (q.rot) { const m = q.rot, a = m[0] * dx + m[1] * dy + m[2] * dz, b = m[3] * dx + m[4] * dy + m[5] * dz, c = m[6] * dx + m[7] * dy + m[8] * dz; dx = a; dy = b; dz = c; }
    const r = q.r, ax = dx / r[0], ay = dy / r[1], az = dz / r[2], k0 = Math.sqrt(ax * ax + ay * ay + az * az);
    if (k0 < 1e-5) return -q.minr;
    const bx = ax / r[0], by = ay / r[1], bz = az / r[2];
    return k0 * (k0 - 1) / Math.sqrt(bx * bx + by * by + bz * bz);
  }
  const d = q.d, h = clamp((dx * d[0] + dy * d[1] + dz * d[2]) / q.dd);
  dx -= d[0] * h; dy -= d[1] * h; dz -= d[2] * h;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (q.ra + (q.rb - q.ra) * h);
}

export function field(prims, x, y, z) {
  let d = 1e3;
  for (let i = 0; i < prims.length; i++) {
    const q = prims[i], e = dist(q, x, y, z), k = q.k;
    if (q.sub) { const h = clamp(0.5 - 0.5 * (e + d) / k); d = d + (-e - d) * h + k * h * (1 - h); }
    else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
  }
  return d;
}

const EDGES = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];

// Naive surface nets over a sparse block grid. Returns arrays ready to merge.
export function sculpt(prims, boneIndex, { cell = 0.05, paint = null, ao = 0.22, blend = 0.05 } = {}) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of prims) {
    if (q.sub) continue;
    for (let a = 0; a < 3; a++) {
      if (q.t === 0) { lo[a] = Math.min(lo[a], q.p[a] - (q.rot ? q.bound : q.r[a])); hi[a] = Math.max(hi[a], q.p[a] + (q.rot ? q.bound : q.r[a])); }
      else { lo[a] = Math.min(lo[a], q.p[a] - q.ra, q.b[a] - q.rb); hi[a] = Math.max(hi[a], q.p[a] + q.ra, q.b[a] + q.rb); }
    }
  }
  const pad = cell * 2.5, n = [0, 0, 0], B = 4;
  for (let a = 0; a < 3; a++) { lo[a] -= pad; n[a] = Math.ceil((hi[a] + pad - lo[a]) / cell / B) * B + 1; }
  const [nx, ny, nz] = n, sx = 1, sy = nx, sz = nx * ny, F = new Float32Array(nx * ny * nz).fill(1e3);
  const half = cell * B * 0.87 * 1.6 + cell, reach = cell * B / 2;
  for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
    const c = field(prims, lo[0] + bx * cell + reach, lo[1] + by * cell + reach, lo[2] + bz * cell + reach);
    const full = Math.abs(c) < half + 0.12;
    for (let z = bz; z < Math.min(bz + B, nz); z++) for (let y = by; y < Math.min(by + B, ny); y++) for (let x = bx; x < Math.min(bx + B, nx); x++)
      F[x + y * sy + z * sz] = full ? field(prims, lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell) : c;
  }
  const idx = new Int32Array(F.length).fill(-1), pos = [], ind = [], off = [0, sx, sy, sx + sy, sz, sz + sx, sz + sy, sz + sx + sy], g = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = x + y * sy + z * sz; let mask = 0;
    for (let c = 0; c < 8; c++) { g[c] = F[i + off[c]]; if (g[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let px = 0, py = 0, pz = 0, m = 0;
    for (const [a, b] of EDGES) {
      if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
      const t = g[a] / (g[a] - g[b]);
      px += (a & 1) + (((b & 1) - (a & 1)) * t); py += ((a >> 1) & 1) + ((((b >> 1) & 1) - ((a >> 1) & 1)) * t); pz += ((a >> 2) & 1) + ((((b >> 2) & 1) - ((a >> 2) & 1)) * t); m++;
    }
    idx[i] = pos.length / 3;
    pos.push(lo[0] + (x + px / m) * cell, lo[1] + (y + py / m) * cell, lo[2] + (z + pz / m) * cell);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) ind.push(a, c, b, b, c, d); else ind.push(a, b, c, b, d, c); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = x + y * sy + z * sz, s = F[i] < 0;
    if (s !== F[i + sx] < 0) quad(idx[i - sy - sz], idx[i - sz], idx[i - sy], idx[i], !s);
    if (s !== F[i + sy] < 0) quad(idx[i - sx - sz], idx[i - sx], idx[i - sz], idx[i], !s);
    if (s !== F[i + sz] < 0) quad(idx[i - sx - sy], idx[i - sy], idx[i - sx], idx[i], !s);
  }
  const nv = pos.length / 3, nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
  const e = cell * 0.5, solid = prims.filter((q) => !q.sub), bw = new Map(), P = { x: 0, y: 0, z: 0 }, N = { x: 0, y: 0, z: 0 };
  for (let v = 0; v < nv; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const a = field(prims, x + e, y - e, z - e), b = field(prims, x - e, y - e, z + e), c = field(prims, x - e, y + e, z - e), d = field(prims, x + e, y + e, z + e);
    let gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d; const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    nor[v * 3] = gx; nor[v * 3 + 1] = gy; nor[v * 3 + 2] = gz;
    let r = 0, gr = 0, bl = 0, w = 0, best = 1e9, bp = null; bw.clear();
    for (const q of solid) {
      const s = dist(q, x, y, z); if (s < best) { best = s; bp = q; }
      const cw = Math.exp(-Math.max(s, -0.02) / (blend * 0.35)); r += q.col[0] * cw; gr += q.col[1] * cw; bl += q.col[2] * cw; w += cw;
      const kw = Math.exp(-Math.max(s, -0.03) / blend);
      if (q.bone2) { const dd = q.d, h = clamp(((x - q.p[0]) * dd[0] + (y - q.p[1]) * dd[1] + (z - q.p[2]) * dd[2]) / q.dd); bw.set(q.bone, (bw.get(q.bone) || 0) + kw * (1 - h)); bw.set(q.bone2, (bw.get(q.bone2) || 0) + kw * h); }
      else bw.set(q.bone, (bw.get(q.bone) || 0) + kw);
    }
    let C = [r / w, gr / w, bl / w]; P.x = x; P.y = y; P.z = z; N.x = gx; N.y = gy; N.z = gz;
    if (paint) C = paint(P, N, C, bp) || C;
    if (bp.paint) C = bp.paint(P, N, C) || C;
    const occ = clamp(field(prims, x + gx * ao, y + gy * ao, z + gz * ao) / ao, 0.25, 1), shade = 0.5 + 0.5 * occ;
    col[v * 3] = C[0] * shade; col[v * 3 + 1] = C[1] * shade; col[v * 3 + 2] = C[2] * shade;
    const top = [...bw.entries()].sort((m, o) => o[1] - m[1]).slice(0, 4); let tw = 0; for (const t of top) tw += t[1];
    top.forEach((t, j) => { si[v * 4 + j] = boneIndex(t[0]); sw[v * 4 + j] = t[1] / tw; });
    if (!tw) { si[v * 4] = boneIndex(bp.bone); sw[v * 4] = 1; }
  }
  return { pos: new Float32Array(pos), nor, col, si, sw, ind };
}

export function mergeParts(parts) {
  let nv = 0, ni = 0; for (const p of parts) { nv += p.pos.length / 3; ni += p.ind.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), ind = new Uint32Array(ni);
  const uv = parts.every((p) => p.uv) ? new Float32Array(nv * 2) : null;
  let v = 0, k = 0;
  for (const p of parts) { pos.set(p.pos, v * 3); nor.set(p.nor, v * 3); col.set(p.col, v * 3); si.set(p.si, v * 4); sw.set(p.sw, v * 4); if (uv) uv.set(p.uv, v * 2); for (let i = 0; i < p.ind.length; i++) ind[k++] = p.ind[i] + v; v += p.pos.length / 3; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(ind, 1)); return g;
}

// March from outside onto the surface along -dir.
export function project(prims, x, y, z, dir, far = 1.2) {
  let t = -far; for (let i = 0; i < 40; i++) { const d = field(prims, x + dir[0] * t, y + dir[1] * t, z + dir[2] * t); if (d < 0.002) break; t += d * 0.85; if (t > far) return null; }
  return [x + dir[0] * t, y + dir[1] * t, z + dir[2] * t];
}

// A picture patch (eye, mouth, marking) that hugs the sculpted surface.
export function decal(prims, bone, boneIndex, { p, n, w, h, roll = 0, lift = 0.006, seg = 10, uv = [0, 0, 1, 1], flip = false }) {
  const N = new THREE.Vector3(...n).normalize(), U = new THREE.Vector3(0, 1, 0), R = new THREE.Vector3().crossVectors(U, N).normalize(), T = new THREE.Vector3().crossVectors(N, R);
  if (roll) { R.applyAxisAngle(N, roll); T.applyAxisAngle(N, roll); }
  const dir = [-N.x, -N.y, -N.z], pos = [], nor = [], uvs = [], ind = [], e = 0.01;
  for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
    const u = i / seg, v = j / seg, a = (u - 0.5) * w, b = (v - 0.5) * h;
    const x = p[0] + R.x * a + T.x * b, y = p[1] + R.y * a + T.y * b, z = p[2] + R.z * a + T.z * b, s = project(prims, x, y, z, dir, 0.6) || [x, y, z];
    pos.push(s[0] + N.x * lift, s[1] + N.y * lift, s[2] + N.z * lift);
    let gx = field(prims, s[0] + e, s[1], s[2]) - field(prims, s[0] - e, s[1], s[2]), gy = field(prims, s[0], s[1] + e, s[2]) - field(prims, s[0], s[1] - e, s[2]), gz = field(prims, s[0], s[1], s[2] + e) - field(prims, s[0], s[1], s[2] - e);
    const l = Math.hypot(gx, gy, gz) || 1; nor.push(gx / l, gy / l, gz / l);
    uvs.push(uv[0] + (flip ? 1 - u : u) * uv[2], uv[1] + v * uv[3]);
    if (i < seg && j < seg) { const q = j * (seg + 1) + i; ind.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); }
  }
  return rigid({ pos, nor, uv: uvs, ind }, boneIndex(bone), [1, 1, 1]);
}

export function rigid(g, bi, col) {
  const nv = g.pos.length / 3, c = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
  for (let i = 0; i < nv; i++) { const k = typeof col === 'function' ? col(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], i) : col; c[i * 3] = k[0]; c[i * 3 + 1] = k[1]; c[i * 3 + 2] = k[2]; si[i * 4] = bi; sw[i * 4] = 1; }
  return { pos: new Float32Array(g.pos), nor: new Float32Array(g.nor), uv: g.uv ? new Float32Array(g.uv) : null, col: c, si, sw, ind: Array.from(g.ind) };
}

export function fromGeometry(geo, matrix, bi, col) {
  geo.applyMatrix4(matrix); if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]); geo.computeVertexNormals();
  return rigid({ pos: geo.attributes.position.array, nor: geo.attributes.normal.array, ind: geo.index.array }, bi, col);
}
