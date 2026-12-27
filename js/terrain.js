// Generates the island: heights, colours, roads, rivers, plus fast lookups used by walking, AI and planting.
import * as THREE from 'three';
import { clamp, lerp, smooth, fbm, ridged, noise } from './util.js';
import { SIZE, HALF, N, STEP, REGIONS, BIOMES, TOWNS, ROADS, RIVERS, LAKES, LAVA, CAVES, SHRINES } from './worldData.js';
import { groundDetail } from './textures.js';
import { rgb } from './sculpt.js';

const H = new Float32Array(N * N), RD = new Float32Array(N * N).fill(99), RH = new Float32Array(N * N), WD = new Float32Array(N * N).fill(99), REG = new Uint8Array(N * N), EDGE = new Float32Array(N * N);
export const bridges = [];
export const heights = H;
const CM = 1024; let splat, colors;
export const maps = {};

const baseBy = {
  meadow: (x, z) => 4.6 + fbm(x / 70, z / 70) * 3.6, forest: (x, z) => 6.4 + fbm(x / 55, z / 55) * 5, coast: (x, z) => 3.6 + fbm(x / 60, z / 60) * 2.2,
  highlands: (x, z) => 11 + ridged(x / 80, z / 80) * 8 - 2, plains: (x, z) => 13 + fbm(x / 90, z / 90) * 2.6, marsh: (x, z) => 1.5 + fbm(x / 34, z / 34) * 1.9,
  volcano: (x, z) => 8 + ridged(x / 60, z / 60) * 7, snow: (x, z) => 13 + fbm(x / 70, z / 70) * 5.5, ruins: (x, z) => { const v = 11.5 + fbm(x / 80, z / 80) * 5; const s = Math.floor(v / 1.6); return (s + smooth(0.35, 0.65, v / 1.6 - s)) * 1.6; }, summit: (x, z) => 23 + ridged(x / 60, z / 60) * 7,
};
function regionAt0(x, z) {
  const wx = x + fbm(x / 90, z / 90) * 46, wz = z + fbm(x / 90 + 50, z / 90 - 30) * 46; let a = 1e9, b = 1e9, ia = 0, ib = 0; const D = [];
  REGIONS.forEach((r, i) => { const d = Math.hypot(wx - r.at[0], wz - r.at[1]); D.push(d); if (d < a) { b = a; ib = ia; a = d; ia = i; } else if (d < b) { b = d; ib = i; } });
  return { i: ia, j: ib, gap: b - a, D, a };
}
const townAt = (x, z) => { for (const t of TOWNS) { const d = Math.hypot(x - t.at[0], z - t.at[1]); if (d < t.r + 45) return [t, d]; } return null; };
function base(x, z) { const R = regionAt0(x, z); let s = 0, w = 0; for (let i = 0; i < REGIONS.length; i++) { const k = Math.exp(-(R.D[i] - R.a) / 13); if (k < 0.01) continue; s += baseBy[REGIONS[i].id](x, z) * k; w += k; } return { h: s / w, R }; }
const flat = (h, x, z) => { const t = townAt(x, z); return t ? lerp(h, t[0].y, smooth(t[0].r + 24, t[0].r + 1, t[1])) : h; };

function* curve(p, step = 2.5) { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], 0, q[1])), false, 'centripetal'), n = Math.ceil(c.getLength() / step); for (let i = 0; i <= n; i++) { const v = c.getPointAt(i / n); yield [v.x, v.z]; } }
const stamp = (x, z, rad, fn) => { const ci = Math.round((x + HALF) / STEP), cj = Math.round((z + HALF) / STEP), k = Math.ceil(rad / STEP); for (let j = Math.max(0, cj - k); j <= Math.min(N - 1, cj + k); j++) for (let i = Math.max(0, ci - k); i <= Math.min(N - 1, ci + k); i++) fn(j * N + i, Math.hypot(i * STEP - HALF - x, j * STEP - HALF - z)); };

export const roadPaths = [], pass = [];
export async function generate(report = async () => {}) {
  for (const t of TOWNS) t.y = Math.max(2.6, base(t.at[0], t.at[1]).h);
  await report(0.05, 'Shaping the land');
  const RHraw = [];
  for (const r of ROADS) {
    const pts = [...curve(r.p)]; let hs = pts.map(([x, z]) => Math.max(1.7, flat(base(x, z).h, x, z)));
    for (let k = 0; k < 3; k++) hs = hs.map((h, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 6); j <= Math.min(hs.length - 1, i + 6); j++) { s += hs[j]; n++; } const t = townAt(...pts[i]); return t && t[1] < t[0].r ? t[0].y : s / n; });
    roadPaths.push({ pts, hs, w: r.w }); RHraw.push(hs);
    pts.forEach(([x, z], i) => stamp(x, z, 40, (c, d) => { if (d < RD[c]) { RD[c] = d; RH[c] = hs[i]; } }));
  }
  for (const r of RIVERS) for (const [x, z] of curve(r.p)) stamp(x, z, 34, (c, d) => { d = Math.max(0, d - r.w * 0.5); if (d < WD[c]) WD[c] = d; });
  for (const l of [...LAKES, ...LAVA]) { const b = flat(base(l.at[0], l.at[1]).h, ...l.at); l.y = b < 7.5 && !LAVA.includes(l) ? 0 : b - 0.9; }
  await report(0.12, 'Raising mountains');
  const soften = [...CAVES.map((c) => c.at), ...SHRINES.map((s) => s.at)]; const plate = soften.map((p) => Math.max(2.2, base(...p).h));
  for (let j = 0; j < N; j++) {
    const z = j * STEP - HALF;
    for (let i = 0; i < N; i++) {
      const x = i * STEP - HALF, c = j * N + i; let { h, R } = base(x, z); const A = REGIONS[R.i], B = REGIONS[R.j]; REG[c] = R.i; EDGE[c] = R.gap;
      h = flat(h, x, z); const t = townAt(x, z), rd = RD[c];
      let ridge = smooth(44, 6, R.gap) * (A.badges + B.badges === 0 ? 9 : 24) * (0.55 + 0.6 * ridged(x / 34, z / 34, 3)); ridge *= smooth(6, 30, rd) * (t ? smooth(t[0].r + 4, t[0].r + 40, t[1]) : 1); h += ridge;
      if (A.id === 'highlands' || A.id === 'volcano' || A.id === 'snow') h += Math.max(0, fbm(x / 42 + 9, z / 42, 3) - 0.12) * 34 * smooth(12, 40, rd) * (t ? smooth(t[0].r + 6, t[0].r + 40, t[1]) : 1);
      soften.forEach((p, k) => { const d = Math.hypot(x - p[0], z - p[1]); if (d < 26) h = lerp(h, plate[k], smooth(26, 9, d)); });
      if (rd < 16) h = lerp(h, RH[c], smooth(15, 3.4, rd));
      let nt = 1e9; for (const q of TOWNS) nt = Math.min(nt, Math.hypot(x - q.at[0], z - q.at[1])); const n1 = noise(x / 22, z / 22) * 10 - Math.max(0, fbm(x / 95 + 7, z / 95 + 3, 3) + 0.22) * 95 * smooth(60, 130, nt) * smooth(8, 40, rd), west = smooth(0, 48, HALF - 22 - Math.abs(x) + n1), north = smooth(0, 48, z + HALF - 22 + n1), south = smooth(0, 62, 462 - z + n1); const land = Math.min(west, north, south); h = lerp(-9, h, land);
      for (const l of LAKES) { const d = Math.hypot(x - l.at[0], z - l.at[1]) + noise(x / 11, z / 11) * 4; if (d < l.r + 18) { h = lerp(h, l.y + 0.7, smooth(l.r + 18, l.r + 3, d)); h = lerp(h, l.y - 2.6, smooth(l.r + 3, l.r * 0.55, d)); } }
      for (const l of LAVA) { const d = Math.hypot(x - l.at[0], z - l.at[1]) + noise(x / 9, z / 9) * 3; if (d < l.r + 14) { h = lerp(h, l.y + 0.9, smooth(l.r + 14, l.r + 2, d)); h = lerp(h, l.y - 2, smooth(l.r + 1, l.r * 0.7, d)); } }
      if (WD[c] < 16) h = lerp(h, -1.9, smooth(13, 0.2, WD[c]));
      H[c] = h;
    }
    if (j % 64 === 0) await report(0.12 + 0.4 * j / N, 'Raising mountains');
  }
  // bridges wherever a road spans water
  for (const r of roadPaths) { let run = null; r.pts.forEach(([x, z], i) => { const wet = heightAt(x, z) < r.hs[i] - 0.9 && WD[idx(x, z)] < 13; if (wet) (run ||= []).push(i); else if (run) { if (run.length > 1) addBridge(r, Math.max(0, run[0] - 1), Math.min(r.pts.length - 1, run[run.length - 1] + 1)); run = null; } }); }
  await report(0.55, 'Painting meadows'); await paint(report);
}
function addBridge(r, a, b) { const A = r.pts[a], B = r.pts[b], ha = Math.max(1.3, r.hs[a]), hb = Math.max(1.3, r.hs[b]); bridges.push({ a: A, b: B, ha, hb, w: 2.6, len: Math.hypot(B[0] - A[0], B[1] - A[1]) }); }
const idx = (x, z) => clamp(Math.round((z + HALF) / STEP), 0, N - 1) * N + clamp(Math.round((x + HALF) / STEP), 0, N - 1);
function bil(F, x, z) { const u = clamp((x + HALF) / STEP, 0, N - 1.001), v = clamp((z + HALF) / STEP, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, c = j * N + i; return (F[c] * (1 - a) + F[c + 1] * a) * (1 - b) + (F[c + N] * (1 - a) + F[c + N + 1] * a) * b; }
export const heightAt = (x, z) => bil(H, x, z);
export const roadDist = (x, z) => bil(RD, x, z);
export const waterDist = (x, z) => bil(WD, x, z);
export const regionAt = (x, z) => REGIONS[REG[idx(x, z)]];
export const borderGap = (x, z) => bil(EDGE, x, z);
export function normalAt(x, z, o = { x: 0, y: 1, z: 0 }) { const e = 1.2, a = heightAt(x + e, z) - heightAt(x - e, z), b = heightAt(x, z + e) - heightAt(x, z - e), l = Math.hypot(a, 2 * e, b); o.x = -a / l; o.y = 2 * e / l; o.z = -b / l; return o; }
export function waterAt(x, z) { for (const l of LAKES) if (l.y > 0 && Math.hypot(x - l.at[0], z - l.at[1]) < l.r + 8) return l.y; return 0; }
export const iceAt = (x, z) => { for (const l of LAKES) if (l.ice && Math.hypot(x - l.at[0], z - l.at[1]) < l.r + 7) return l.y; return null; };
export function bridgeAt(x, z) { for (const b of bridges) { const dx = b.b[0] - b.a[0], dz = b.b[1] - b.a[1], t = ((x - b.a[0]) * dx + (z - b.a[1]) * dz) / (b.len * b.len); if (t < -0.03 || t > 1.03) continue; const s = Math.abs((x - b.a[0]) * dz - (z - b.a[1]) * dx) / b.len; if (s < b.w / 2 + 0.15) { const k = clamp(t); return lerp(b.ha, b.hb, k) + Math.sin(Math.PI * k) * b.len * 0.05 + 0.12; } } return null; }
export function groundAt(x, z) { const h = heightAt(x, z), b = bridgeAt(x, z); if (b !== null) return Math.max(h, b); const i = iceAt(x, z); return i !== null ? Math.max(h, i + 0.05) : h; }
export const onDeck = (x, z) => bridgeAt(x, z) !== null || iceAt(x, z) !== null;

const smp = (A, x, z) => A[clamp(((z + HALF) / SIZE * CM) | 0, 0, CM - 1) * CM * 4 + clamp(((x + HALF) / SIZE * CM) | 0, 0, CM - 1) * 4 + 3];
export const tallAt = (x, z) => smp(splat, x, z) / 255;
export const grassAt = (x, z) => splat[clamp(((z + HALF) / SIZE * CM) | 0, 0, CM - 1) * CM * 4 + clamp(((x + HALF) / SIZE * CM) | 0, 0, CM - 1) * 4 + 2] / 255;
export const colorAt = (x, z) => { const k = (clamp(((z + HALF) / SIZE * CM) | 0, 0, CM - 1) * CM + clamp(((x + HALF) / SIZE * CM) | 0, 0, CM - 1)) * 4; return [colors[k], colors[k + 1], colors[k + 2]]; };

async function paint(report) {
  // biome colours blended on the coarse grid, detail added per texel
  const C = {}; const hex = (h) => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r * 255, c.g * 255, c.b * 255]; }; for (const k in BIOMES) { const b = BIOMES[k]; C[k] = { g1: hex(b.g1), g2: hex(b.g2), dirt: hex(b.dirt), rock: hex(b.rock), grass: b.grass, tall: b.tall }; }
  const g1 = new Float32Array(N * N * 3), g2 = g1.slice(), di = g1.slice(), ro = g1.slice(), gr = new Float32Array(N * N), SL = new Float32Array(N * N), TH = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * STEP - HALF, z = j * STEP - HALF, c = j * N + i, R = regionAt0(x, z); let w = 0; for (let k = 0; k < REGIONS.length; k++) { const q = Math.exp(-(R.D[k] - R.a) / 7); if (q < 0.02) continue; const B = C[REGIONS[k].biome]; w += q; for (let m = 0; m < 3; m++) { g1[c * 3 + m] += B.g1[m] * q; g2[c * 3 + m] += B.g2[m] * q; di[c * 3 + m] += B.dirt[m] * q; ro[c * 3 + m] += B.rock[m] * q; } gr[c] += B.grass * q; } for (let m = 0; m < 3; m++) { g1[c * 3 + m] /= w; g2[c * 3 + m] /= w; di[c * 3 + m] /= w; ro[c * 3 + m] /= w; } gr[c] /= w; const a = H[Math.min(c + 1, N * N - 1)] - H[Math.max(0, c - 1)], b = H[Math.min(c + N, N * N - 1)] - H[Math.max(0, c - N)]; SL[c] = Math.hypot(a, b) / (2 * STEP); }
  splat = new Uint8Array(CM * CM * 4); colors = new Uint8Array(CM * CM * 4); const sand = [236, 217, 164];
  for (let v = 0; v < CM; v++) {
    const z = (v + 0.5) / CM * SIZE - HALF, fv = (z + HALF) / STEP, j = Math.min(N - 2, fv | 0), b = fv - j;
    for (let u = 0; u < CM; u++) {
      const x = (u + 0.5) / CM * SIZE - HALF, fu = (x + HALF) / STEP, i = Math.min(N - 2, fu | 0), a = fu - i, c = j * N + i, k = (v * CM + u) * 4, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b, L = (F) => F[c] * w0 + F[c + 1] * w1 + F[c + N] * w2 + F[c + N + 1] * w3, L3 = (F, m) => F[c * 3 + m] * w0 + F[c * 3 + 3 + m] * w1 + F[(c + N) * 3 + m] * w2 + F[(c + N) * 3 + 3 + m] * w3;
      const h = L(H), n1 = noise(x / 5.3, z / 5.3), n2 = fbm(x / 31, z / 31, 2), rd = L(RD), slope = L(SL); let path = smooth(2.9 + n1 * 0.9, 1.5 + n1 * 0.5, rd);
      const town = townAt(x, z); if (town) { const pr = town[0].champion ? 15 : 11; path = Math.max(path, smooth(pr + n1 * 1.4, pr - 1.5, town[1])); }
      const rock = smooth(0.62 + n1 * 0.13, 0.95, slope), wl = waterAt(x, z), beach = smooth(wl + 1.7 + n1 * 0.4, wl + 0.7, h) * (REGIONS[REG[c]].biome === 'marsh' || REGIONS[REG[c]].biome === 'snow' || REGIONS[REG[c]].biome === 'volcano' ? 0.25 : 1), mixg = smooth(-0.35, 0.4, n2 + n1 * 0.15);
      for (let m = 0; m < 3; m++) { let q = lerp(L3(g2, m), L3(g1, m), mixg); q = lerp(q, sand[m], beach); q = lerp(q, L3(ro, m), rock); q = lerp(q, L3(di, m), path * 0.95); if (h < wl - 0.2) q *= lerp(1, 0.55, clamp((wl - h) / 3)); colors[k + m] = q; }
      colors[k + 3] = 255; const free = (1 - path) * (1 - rock) * (1 - beach) * (h > wl + 0.5 ? 1 : 0), g = L(gr);
      let tall = free * smooth(0.13, 0.24, fbm(x / 24 + 71, z / 24 - 33, 2)) * smooth(2.8, 4.6, rd) * smooth(0.5, 0.35, slope); if (town) tall *= smooth(town[0].r - 3, town[0].r + 4, town[1]);
      splat[k] = 255 * Math.max(beach, path); splat[k + 1] = 255 * path; splat[k + 2] = 255 * free * g * (1 - tall * 0.8) * (0.55 + 0.45 * mixg); splat[k + 3] = 255 * tall;
    }
    if (v % 128 === 0) await report(0.55 + 0.25 * v / CM, 'Painting meadows');
  }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, CM, CM); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
  maps.color = mk(colors, true); maps.splat = mk(splat, false); const hf = new Uint16Array(N * N); for (let i = 0; i < hf.length; i++) hf[i] = THREE.DataUtils.toHalfFloat(H[i]); maps.height = new THREE.DataTexture(hf, N, N, THREE.RedFormat, THREE.HalfFloatType); maps.height.magFilter = maps.height.minFilter = THREE.LinearFilter; maps.height.needsUpdate = true;
}

/* ---------- mesh ---------- */
export function terrainMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uCol = { value: maps.color }; s.uniforms.uSpl = { value: maps.splat }; s.uniforms.uDet = { value: groundDetail() }; s.uniforms.uWet = terrainUniforms.wet; s.uniforms.uSnow = terrainUniforms.snow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz; vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn; uniform sampler2D uCol,uSpl,uDet; uniform float uWet,uSnow;')
      .replace('#include <map_fragment>', `vec2 tuv=(vWp.xz+512.)/1024.; vec4 spl=texture2D(uSpl,tuv); vec3 gc=texture2D(uCol,tuv).rgb; vec4 d1=texture2D(uDet,vWp.xz*.21), d2=texture2D(uDet,vWp.xz*.043+.3); float rk=smoothstep(.80,.62,vWn.y);
        vec4 dr=texture2D(uDet,vec2(vWp.x*.5+vWp.z*.6,vWp.y*1.3)*.13); float gd=mix(d1.r,d2.r,.35); float sd=mix(d1.b,d2.b,.4); float det=mix(gd,sd,clamp(spl.r,0.,1.)); det=mix(det,dr.g,rk); float far=smoothstep(30.,140.,length(vWp-cameraPosition));
        gc*=mix(.62+det*.76,1.,far*.55); gc*=.86+d2.a*.28; gc=mix(gc,vec3(.86,.92,1.),uSnow*smoothstep(.55,.85,vWn.y)*(.55+.45*d1.a)); gc*=1.-uWet*.28; diffuseColor.rgb=gc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.45,uWet*(1.-rk));')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+vec3(det-.5,0.,(sd-.5))*(.35+.6*rk)*(1.-far));');
  };
  return m;
}
export const terrainUniforms = { wet: { value: 0 }, snow: { value: 0 } };
const CH = 64;
export class Terrain {
  constructor() { this.group = new THREE.Group(); this.mat = terrainMaterial(); this.chunks = []; const n = SIZE / CH; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.chunks.push({ x: i * CH - HALF, z: j * CH - HALF, m: null, lod: -1, cx: i * CH - HALF + CH / 2, cz: j * CH - HALF + CH / 2 }); this.ind = {}; }
  geo(c, lod) {
    const q = [1, 2, 4][lod], n = CH / STEP / q, i0 = (c.x + HALF) / STEP, j0 = (c.z + HALF) / STEP, W = n + 3, pos = new Float32Array(W * W * 3), nor = new Float32Array(W * W * 3); let k = 0, lo = 1e9, hi = -1e9;
    for (let b = -1; b <= n + 1; b++) for (let a = -1; a <= n + 1; a++) { const sk = a < 0 || b < 0 || a > n || b > n, i = clamp(a, 0, n) * q + i0, j = clamp(b, 0, n) * q + j0, x = i * STEP - HALF, z = j * STEP - HALF, h = H[Math.min(j, N - 1) * N + Math.min(i, N - 1)]; const l = H[j * N + Math.max(0, i - 1)], r = H[j * N + Math.min(N - 1, i + 1)], u = H[Math.max(0, j - 1) * N + i], d = H[Math.min(N - 1, j + 1) * N + i], m = Math.hypot(l - r, 2 * STEP, u - d); pos[k] = x; pos[k + 1] = sk ? h - 2.5 : h; pos[k + 2] = z; nor[k] = (l - r) / m; nor[k + 1] = 2 * STEP / m; nor[k + 2] = (u - d) / m; k += 3; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (!this.ind[lod]) { const id = []; for (let b = 0; b < W - 1; b++) for (let a = 0; a < W - 1; a++) { const p = b * W + a; id.push(p, p + W, p + 1, p + 1, p + W, p + W + 1); } this.ind[lod] = new THREE.BufferAttribute(new Uint16Array(id), 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(this.ind[lod]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.cx, (lo + hi) / 2, c.cz), Math.hypot(CH * 0.71, (hi - lo) / 2 + 2.5)); return g;
  }
  update(px, pz, dist, budget = 3) {
    for (const c of this.chunks) { const d = Math.hypot(c.cx - px, c.cz - pz) - CH * 0.5, vis = d < dist, lod = d < 60 ? 0 : d < 150 ? 1 : 2; if (!vis) { if (c.m) c.m.visible = false; continue; } if (c.lod !== lod && (budget > 0 || !c.m)) { budget--; const g = this.geo(c, lod); if (!c.m) { c.m = new THREE.Mesh(g, this.mat); c.m.receiveShadow = true; this.group.add(c.m); } else { c.m.geometry.dispose(); c.m.geometry = g; } c.lod = lod; } c.m.visible = true; }
  }
}
