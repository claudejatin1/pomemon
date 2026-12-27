// Builds skinned characters out of sculpted parts, painted decals and hand-shaped accessories, and bakes their animation clips.
import * as THREE from 'three';
import { ell, limb, sculpt, decal, mergeParts, rigid, fromGeometry, project, rgb } from './sculpt.js';
import { TAU, clamp, lerp, smooth } from './util.js';

export const shared = { time: { value: 0 }, rim: { value: new THREE.Color(0.35, 0.42, 0.5) }, detail: 1 };
const V = (a) => new THREE.Vector3(...a);

function stylise(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = shared.rim; s.uniforms.uFlash = m.userData.flash || (m.userData.flash = { value: new THREE.Vector4(1, 1, 1, 0) });
    if (m.userData.blink) s.uniforms.uBlink = m.userData.blink;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform vec4 uFlash;')
      .replace('#include <opaque_fragment>', `float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
        outgoingLight += uRim * rimF * (0.35 + 0.65 * diffuseColor.rgb) * (0.4 + 0.6 * clamp(normal.y + 0.3, 0.0, 1.0));
        outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a);
        #include <opaque_fragment>`);
    if (m.userData.blink) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uBlink;').replace('#include <uv_vertex>', '#include <uv_vertex>\n if (uv.y > 0.5) vMapUv.x += uBlink * 0.5;');
  };
  m.customProgramCacheKey = () => 'wk' + (m.userData.blink ? 1 : 0);
  return m;
}
export const makeBodyMat = (o = {}) => stylise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, ...o }));
export const makeFaceMat = (map) => { const m = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.25, alphaTest: 0.02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData.blink = { value: 0 }; return stylise(m); };

/* ---------- painted faces ---------- */
const texCache = new Map();
export function faceTexture(o) {
  const key = JSON.stringify(o); if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const { style = 'round', iris = '#5b3a1e', iris2 = '#c98a4b', white = '#ffffff', line = '#1b1420', mouth = 'smile', mark = null, lash = false, brow = null } = o;
  const E = (x, y, rx, ry, f) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = f; g.fill(); };
  g.save(); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); g.translate(128, 128);
  const grad = (r0, a, b, y0 = -70, y1 = 80) => { const k = g.createLinearGradient(0, y0, 0, y1); k.addColorStop(0, a); k.addColorStop(1, b); return k; };
  if (style === 'glow') {
    g.shadowColor = iris2; g.shadowBlur = 26; g.beginPath(); g.moveTo(-86, -34); g.quadraticCurveTo(10, -30, 92, 40); g.quadraticCurveTo(0, 92, -76, 40); g.closePath(); g.fillStyle = grad(0, white, iris2); g.fill(); g.fill();
  } else if (style === 'moon') { g.shadowColor = iris2; g.shadowBlur = 24; E(0, 0, 74, 92, iris2); g.shadowBlur = 0; E(0, 0, 56, 74, white); E(0, 8, 20, 34, iris);
  } else if (style === 'compound') { E(0, 0, 104, 116, line); E(0, 0, 96, 108, grad(0, iris, iris2)); g.save(); g.beginPath(); g.ellipse(0, 0, 96, 108, 0, 0, TAU); g.clip(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; for (let y = -7; y < 8; y++) for (let x = -6; x < 7; x++) { g.beginPath(); g.arc(x * 22 + (y & 1) * 11, y * 19, 12, 0, TAU); g.stroke(); } g.restore(); E(-34, -48, 26, 18, 'rgba(255,255,255,.85)');
  } else if (style === 'bead') { E(0, 0, 84, 92, line); E(0, 20, 58, 58, grad(0, line, iris2)); E(-26, -34, 27, 27, '#fff'); E(28, 30, 11, 11, 'rgba(255,255,255,.8)');
  } else {
    const fierce = style === 'fierce', sleepy = style === 'sleepy', rx = fierce ? 100 : 82, ry = fierce ? 74 : 104;
    const shape = (k = 1) => { g.beginPath(); if (fierce) { g.moveTo(-104 * k, -40 * k); g.quadraticCurveTo(-10 * k, -62 * k, 104 * k, -6 * k); g.quadraticCurveTo(76 * k, 74 * k, 0, 76 * k); g.quadraticCurveTo(-82 * k, 66 * k, -104 * k, -40 * k); } else if (sleepy) { g.moveTo(-88 * k, -12 * k); g.quadraticCurveTo(0, -30 * k, 88 * k, -12 * k); g.quadraticCurveTo(80 * k, 92 * k, 0, 94 * k); g.quadraticCurveTo(-80 * k, 92 * k, -88 * k, -12 * k); } else g.ellipse(0, 0, rx * k, ry * k, 0, 0, TAU); };
    shape(1.08); g.fillStyle = line; g.fill(); g.save(); shape(0.98); g.clip(); g.fillStyle = white; g.fillRect(-128, -128, 256, 256);
    const ix = fierce ? -12 : -6, iw = fierce ? 50 : 66, ih = fierce ? 66 : 88, iy = fierce ? 8 : 6;
    E(ix, iy, iw + 4, ih + 4, line); E(ix, iy, iw, ih, grad(0, iris, iris2)); E(ix, iy + ih * 0.45, iw * 0.72, ih * 0.42, 'rgba(255,255,255,.18)');
    E(ix, iy - 4, fierce ? 13 : iw * 0.5, fierce ? ih * 0.72 : ih * 0.5, line);
    E(ix - iw * 0.38, iy - ih * 0.42, fierce ? 17 : 25, fierce ? 17 : 29, '#fff'); E(ix + iw * 0.42, iy + ih * 0.4, fierce ? 7 : 12, fierce ? 7 : 13, 'rgba(255,255,255,.9)');
    const sh = g.createLinearGradient(0, -ry, 0, -ry + 70); sh.addColorStop(0, 'rgba(20,10,40,.5)'); sh.addColorStop(1, 'rgba(20,10,40,0)'); g.fillStyle = sh; g.fillRect(-128, -128, 256, 160); g.restore();
    g.strokeStyle = line; g.lineCap = 'round'; g.lineWidth = fierce ? 17 : 13; g.beginPath();
    if (fierce) { g.moveTo(-108, -42); g.quadraticCurveTo(-10, -66, 110, -4); } else if (sleepy) { g.moveTo(-96, -10); g.quadraticCurveTo(0, -34, 96, -10); } else g.ellipse(0, 0, rx + 3, ry + 3, 0, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke(); if (lash) { g.lineWidth = 9; g.beginPath(); g.moveTo(72, -56); g.lineTo(108, -82); g.moveTo(84, -30); g.lineTo(120, -44); g.stroke(); }
  }
  g.restore();
  // closed eye
  g.save(); g.translate(384, 128); g.strokeStyle = style === 'glow' || style === 'moon' ? iris2 : line; g.lineCap = 'round'; g.lineWidth = 15; g.beginPath(); g.arc(0, -40, 86, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); g.restore();
  // mouth
  g.save(); g.translate(128, 384); g.strokeStyle = line; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  if (mouth === 'smile') { g.beginPath(); g.arc(0, -46, 70, Math.PI * 0.22, Math.PI * 0.78); g.stroke(); }
  if (mouth === 'cat') { g.beginPath(); g.moveTo(-64, 0); g.quadraticCurveTo(-34, 40, 0, 0); g.quadraticCurveTo(34, 40, 64, 0); g.moveTo(0, 0); g.lineTo(0, -26); g.stroke(); E(0, -34, 17, 11, line); }
  if (mouth === 'open') { g.beginPath(); g.moveTo(-60, -18); g.quadraticCurveTo(0, -4, 60, -18); g.quadraticCurveTo(46, 58, 0, 60); g.quadraticCurveTo(-46, 58, -60, -18); g.fillStyle = '#7d2036'; g.fill(); g.save(); g.clip(); E(0, 56, 36, 30, '#ff8a96'); g.restore(); g.stroke(); }
  if (mouth === 'fang') { g.beginPath(); g.moveTo(-92, -8); g.quadraticCurveTo(0, 30, 92, -8); g.stroke(); g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 62, 4); g.lineTo(s * 50, 44); g.lineTo(s * 36, 12); g.fill(); g.lineWidth = 4; g.stroke(); } }
  if (mouth === 'grin') { g.beginPath(); g.moveTo(-98, -20); g.quadraticCurveTo(0, 22, 98, -20); g.quadraticCurveTo(70, 60, 0, 62); g.quadraticCurveTo(-70, 60, -98, -20); g.fillStyle = mark === 'none' ? '#2a0d3a' : '#3a1020'; g.fill(); g.save(); g.clip(); g.fillStyle = '#fff'; for (let i = -5; i < 6; i++) { g.beginPath(); g.moveTo(i * 19 - 10, -24); g.lineTo(i * 19, 22); g.lineTo(i * 19 + 10, -24); g.fill(); } g.restore(); g.stroke(); }
  if (mouth === 'flat') { g.beginPath(); g.moveTo(-44, 0); g.lineTo(44, 0); g.stroke(); }
  g.restore();
  // extra marking
  g.save(); g.translate(384, 384);
  if (mark === 'blush') { const k = g.createRadialGradient(0, 0, 6, 0, 0, 84); k.addColorStop(0, 'rgba(255,96,110,.75)'); k.addColorStop(1, 'rgba(255,96,110,0)'); g.fillStyle = k; g.fillRect(-100, -100, 200, 200); }
  else if (mark === 'star') { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i & 1 ? 26 : 104; g.lineTo(Math.sin(a) * r, Math.cos(a) * r); } g.fillStyle = iris2; g.shadowColor = iris2; g.shadowBlur = 16; g.fill(); }
  else if (mark === 'crescent') { g.beginPath(); g.arc(0, 0, 84, 0.4, TAU - 0.4); g.arc(34, 0, 62, TAU - 0.55, 0.55, true); g.closePath(); g.fillStyle = iris2; g.shadowColor = iris2; g.shadowBlur = 16; g.fill(); }
  else if (mark === 'rune') { g.strokeStyle = iris2; g.lineWidth = 13; g.shadowColor = iris2; g.shadowBlur = 18; g.beginPath(); g.moveTo(0, -92); g.lineTo(70, 0); g.lineTo(0, 92); g.lineTo(-70, 0); g.closePath(); g.moveTo(-104, -40); g.lineTo(-104, 40); g.moveTo(104, -40); g.lineTo(104, 40); g.stroke(); g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.stroke(); }
  else if (brow) { g.strokeStyle = brow; g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.moveTo(-84, 6); g.quadraticCurveTo(0, -34, 84, 10); g.stroke(); }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}

/* ---------- flame shader ---------- */
let flameGeo;
export function flameMesh(size, c1 = '#fff3a0', c2 = '#ff6a1f', c3 = '#c01818') {
  if (!flameGeo) { flameGeo = new THREE.LatheGeometry([[0, -0.12], [0.2, 0], [0.31, 0.18], [0.29, 0.38], [0.18, 0.66], [0.08, 0.88], [0, 1.05]].map((p) => new THREE.Vector2(p[0], p[1])), 14); }
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { t: shared.time, a: { value: new THREE.Color(c1) }, b: { value: new THREE.Color(c2) }, c: { value: new THREE.Color(c3) }, o: { value: Math.random() * 10 } },
    vertexShader: `uniform float t,o; varying float h; varying vec3 n; varying vec3 v; void main(){ h=clamp(position.y,0.,1.); vec3 p=position; float w=h*h; p.x+=sin(t*7.+o+p.y*6.)*.13*w; p.z+=cos(t*6.+o*2.+p.y*5.)*.13*w; p.y*=1.+.16*sin(t*9.+o); vec4 q=modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*normal); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }`,
    fragmentShader: `uniform vec3 a,b,c; varying float h; varying vec3 n,v; void main(){ float f=abs(dot(normalize(n),v)); vec3 k=mix(mix(a,b,smoothstep(.05,.55,h)),c,smoothstep(.5,1.,h)); gl_FragColor=vec4(k*(1.+f*1.1), smoothstep(.0,.6,f)*(1.-h*.7)*.95);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }`,
  });
  const o = new THREE.Mesh(flameGeo, m); o.scale.setScalar(size); o.renderOrder = 3; return o;
}

/* ---------- rig ---------- */
export class Rig {
  constructor(o = {}) { this.bones = [{ name: 'root', parent: null, p: [0, 0, 0] }]; this.map = { root: 0 }; this.groups = { main: [] }; this.cur = 'main'; this.acc = []; this.glow = []; this.face = []; this.flames = []; this.faceOpt = {}; this.cell = o.cell || 0.034; this.paints = {}; this.opts = {}; this.anim = {}; }
  bone(name, parent, p) { this.map[name] = this.bones.length; this.bones.push({ name, parent, p }); return this; }
  bi = (n) => { if (!(n in this.map)) throw new Error('no bone ' + n); return this.map[n]; };
  at(n) { return this.bones[this.map[n]].p; }
  group(g, o) { this.cur = g; this.groups[g] ||= []; if (o) this.opts[g] = { ...this.opts[g], ...o }; return this; }
  ell(b, p, r, c, o) { this.groups[this.cur].push(ell(b, p, r, c, o)); return this; }
  limb(b, a, e, ra, rb, c, o) { this.groups[this.cur].push(limb(b, a, e, ra, rb, c, o)); return this; }
  both(fn) { fn(1, 'L'); fn(-1, 'R'); return this; }
  chain(prefix, parent, pts) { let p = parent; pts.forEach((q, i) => { this.bone(prefix + (i + 1), p, q); p = prefix + (i + 1); }); return this; }
  // tapered tube through sculpt, following a bone chain
  tube(prefix, pts, r0, r1, c, o = {}) { for (let i = 0; i < pts.length - 1; i++) { const a = i / (pts.length - 1), b = (i + 1) / (pts.length - 1), f = o.prof || ((t) => lerp(r0, r1, t)); this.limb(prefix + (i + 1), pts[i], pts[i + 1], f(a), f(b), Array.isArray(c) ? c[i % c.length] : c, { k: 0.05, bone2: prefix + Math.min(i + 2, pts.length - 1), ...o }); } return this; }
  paint(g, fn) { this.paints[g] = fn; return this; }

  blade(bone, p, dir, o = {}) { // leaves, feathers, ears, fins
    const { len = 0.4, w = 0.14, curve = 0.3, fold = 0.25, c1 = '#4a9', c2 = c1, seg = 9, shape = 'leaf', up = [0, 1, 0], roll = 0, glow = false, bone2, thick = 0 } = o;
    const D = V(dir).normalize(), U0 = V(up); if (Math.abs(D.dot(U0)) > 0.95) U0.set(0, 0, -1); const S = new THREE.Vector3().crossVectors(D, U0).normalize(), U = new THREE.Vector3().crossVectors(S, D); if (roll) { S.applyAxisAngle(D, roll); U.applyAxisAngle(D, roll); }
    const A = rgb(c1), B = rgb(c2), pos = [], nor = [], ind = [], cols = [], P = V(p), d = D.clone(), cols3 = 4;
    const prof = { leaf: (t) => Math.sin(Math.PI * Math.pow(t, 0.72)) ** 0.85, feather: (t) => Math.min(1, t * 5 + 0.25) * Math.sqrt(Math.max(0, 1 - t ** 5)), fin: (t) => (1 - t) ** 0.8, ear: (t) => (0.75 + 0.6 * Math.sin(t * Math.PI * 0.8)) * (1 - t ** 3), petal: (t) => Math.sin(Math.PI * Math.pow(t, 1.4)) ** 0.7, spike: (t) => (1 - t), strap: (t) => 1 - t * 0.35 }[shape];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, ww = w * prof(t); const a = curve * t; const dd = D.clone().multiplyScalar(Math.cos(a)).addScaledVector(U, -Math.sin(a)), uu = U.clone().multiplyScalar(Math.cos(a)).addScaledVector(D, Math.sin(a));
      if (i) P.addScaledVector(dd, len / seg);
      for (let j = 0; j <= cols3; j++) { const s = j / cols3 * 2 - 1, q = P.clone().addScaledVector(S, s * ww).addScaledVector(uu, Math.abs(s) * ww * fold); pos.push(q.x, q.y, q.z); const m = uu.clone().addScaledVector(S, -Math.sign(s) * fold * Math.abs(s)).normalize(); nor.push(m.x, m.y, m.z); const e = (1 - Math.abs(s) * 0.25) * (j === 2 ? 0.86 : 1), k = smooth(0.1, 1, t); cols.push([lerp(A[0], B[0], k) * e, lerp(A[1], B[1], k) * e, lerp(A[2], B[2], k) * e]); }
      if (i < seg) for (let j = 0; j < cols3; j++) { const q = i * (cols3 + 1) + j; ind.push(q, q + 1, q + cols3 + 1, q + 1, q + cols3 + 2, q + cols3 + 1); }
    }
    const part = rigid({ pos, nor, ind }, this.bi(bone), (x, y, z, i) => cols[i]);
    if (bone2) { const b2 = this.bi(bone2); for (let i = 0; i < pos.length / 3; i++) { const t = smooth(0.2, 1, Math.floor(i / (cols3 + 1)) / seg); part.si[i * 4 + 1] = b2; part.sw[i * 4] = 1 - t; part.sw[i * 4 + 1] = t; } }
    (glow ? this.glow : this.acc).push(part); return this;
  }
  horn(bone, pts, r0, c1, c2 = c1, o = {}) { // curved, tapered, ringed tube
    const curve = new THREE.CatmullRomCurve3(pts.map(V)), n = o.seg || 14, rs = o.sides || 9, fr = curve.computeFrenetFrames(n), A = rgb(c1), B = rgb(c2), pos = [], nor = [], ind = [], col = [];
    for (let i = 0; i <= n; i++) { const t = i / n, P = curve.getPointAt(t), r = Math.max(0.004, r0 * (1 - t) ** (o.pow || 0.8) * (1 + (o.ring || 0) * Math.sin(t * n * 2.2)) + (o.r1 || 0) * t);
      for (let j = 0; j <= rs; j++) { const a = j / rs * TAU, N = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); pos.push(P.x + N.x * r, P.y + N.y * r * (o.flat || 1), P.z + N.z * r); nor.push(N.x, N.y, N.z); col.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]); if (i < n && j < rs) { const q = i * (rs + 1) + j; ind.push(q, q + 1, q + rs + 1, q + 1, q + rs + 2, q + rs + 1); } } }
    (o.glow ? this.glow : this.acc).push(rigid({ pos, nor, ind }, this.bi(bone), (x, y, z, i) => col[i])); return this;
  }
  crystal(bone, p, dir, len, r, c1, c2 = c1, glow = false) {
    const g = new THREE.CylinderGeometry(r * 0.55, r * 0.8, len * 0.72, 6, 1).toNonIndexed(), tip = new THREE.ConeGeometry(r * 0.55, len * 0.28, 6).toNonIndexed(); tip.translate(0, len * 0.5, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(dir).normalize()), M = new THREE.Matrix4().compose(V(p).addScaledVector(V(dir).normalize(), len * 0.3), q, new THREE.Vector3(1, 1, 1)), A = rgb(c1), B = rgb(c2), P = V(p), D = V(dir).normalize();
    for (const k of [g, tip]) (glow ? this.glow : this.acc).push(fromGeometry(k, M, this.bi(bone), (x, y, z) => { const t = clamp(((x - P.x) * D.x + (y - P.y) * D.y + (z - P.z) * D.z) / len + 0.1); return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; }));
    return this;
  }
  mesh(bone, geo, { p = [0, 0, 0], rot = [0, 0, 0], s = [1, 1, 1], c = '#fff', glow = false } = {}) { const M = new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(s)); (glow ? this.glow : this.acc).push(fromGeometry(geo, M, this.bi(bone), typeof c === 'function' ? c : rgb(c))); return this; }
  membrane(bone, bone2, o, tips, c1, c2, bar = null) { // bat or dragon wing: skin stretched between fingers
    const O = V(o), A = rgb(c1), B = rgb(c2), T = tips.map((t) => V(t)), pos = [], nor = [], ind = [], w2 = [], col = [], nr = 7, ns = 6;
    for (let f = 0; f < T.length - 1; f++) { const a = T[f].clone().sub(O), b = T[f + 1].clone().sub(O), N = new THREE.Vector3().crossVectors(a, b).normalize(), base = pos.length / 3;
      for (let i = 0; i <= nr; i++) for (let j = 0; j <= ns; j++) { const s = j / ns, r = i / nr * (1 - 0.2 * Math.sin(Math.PI * s)), P = a.clone().lerp(b, s).multiplyScalar(r).addScaledVector(N, Math.sin(Math.PI * s) * r * 0.06 * a.length()).add(O); pos.push(P.x, P.y, P.z); nor.push(N.x, N.y, N.z); w2.push(smooth(0.35, 0.8, r)); const e = 0.8 + 0.2 * Math.sin(Math.PI * s); col.push([lerp(A[0], B[0], r) * e, lerp(A[1], B[1], r) * e, lerp(A[2], B[2], r) * e]); if (i < nr && j < ns) { const q = base + i * (ns + 1) + j; ind.push(q, q + 1, q + ns + 1, q + 1, q + ns + 2, q + ns + 1); } } }
    const part = rigid({ pos, nor, ind }, this.bi(bone), (x, y, z, i) => col[i]), b2 = this.bi(bone2); w2.forEach((w, i) => { part.si[i * 4 + 1] = b2; part.sw[i * 4] = 1 - w; part.sw[i * 4 + 1] = w; }); this.acc.push(part);
    if (bar) T.forEach((t, i) => { const m = O.clone().lerp(t, 0.5); m.y += i === 0 ? 0.05 : 0.01; const st = this.acc.length; this.horn(bone, [o, m.toArray(), t.toArray()], i === 0 ? 0.05 : 0.03, bar, bar, { pow: 0.6 }); const h = this.acc[st]; for (let v = 0; v < h.pos.length / 3; v++) { const w = smooth(0.35, 0.8, V([h.pos[v * 3], h.pos[v * 3 + 1], h.pos[v * 3 + 2]]).distanceTo(O) / t.distanceTo(O)); h.si[v * 4 + 1] = b2; h.sw[v * 4] = 1 - w; h.sw[v * 4 + 1] = w; } });
    return this;
  }
  featherWing(s, L, o, { len = 0.7, n = 6, w = 0.12, c1, c2, c3 = c1, back = 0.5, up = 0.5, rows = 2 }) { // s: side, L: 'L'|'R'
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lerp(up, -0.75, t), l = len * (1 - 0.45 * t) * (1 - r * 0.38), out = lerp(0.35, 0, t) * len; this.blade('wing' + L, [o[0] + s * out * 0.55, o[1] + lerp(0.12, -0.04, t) * len + r * 0.02, o[2] - t * 0.1 * len + r * 0.025], [s * Math.cos(a) * 0.9, Math.sin(a), -back * (0.4 + t)], { len: l, w: w * (1 - r * 0.1), c1: r ? c3 : c1, c2: r ? c1 : c2, shape: 'feather', curve: 0.35, fold: 0.12, seg: 7, bone2: i < n * 0.6 ? 'wing2' + L : undefined, up: [0, 0.3, 1] }); }
    return this;
  }
  flame(bone, p, size, c) { this.flames.push({ bone, p, size, c }); return this; }
  eyes(bone, p, n, w, h, opt = {}, o = {}) { // mirrored pair
    Object.assign(this.faceOpt, opt); const g = this.groups[o.group || 'main'];
    this.both((s) => { const d = decal(g, bone, this.bi, { p: [p[0] * s, p[1], p[2]], n: [n[0] * s, n[1], n[2]], w, h, roll: (o.roll || 0) * -s, uv: [0, 0.5, 0.5, 0.5], flip: s > 0, seg: o.seg || 9 }); this.face.push(d); }); return this;
  }
  eye1(bone, p, n, w, h, opt = {}, o = {}) { Object.assign(this.faceOpt, opt); this.face.push(decal(this.groups[o.group || 'main'], bone, this.bi, { p, n, w, h, uv: [0, 0.5, 0.5, 0.5] })); return this; }
  mouth(bone, p, n, w, h, type, o = {}) { this.faceOpt.mouth = type; this.face.push(decal(this.groups[o.group || 'main'], bone, this.bi, { p, n, w, h, uv: [0, 0, 0.5, 0.5] })); return this; }
  mark(bone, p, n, w, h, type, o = {}) { if (type) this.faceOpt.mark = type; const one = (s) => this.face.push(decal(this.groups[o.group || 'main'], bone, this.bi, { p: [p[0] * s, p[1], p[2]], n: [n[0] * s, n[1], n[2]], w, h, roll: (o.roll || 0) * -s, uv: [0.5, 0, 0.5, 0.5], flip: s > 0 })); one(1); if (o.pair) one(-1); return this; }

  finish() {
    const cell = this.cell / shared.detail, parts = [];
    for (const g in this.groups) if (this.groups[g].length) parts.push(sculpt(this.groups[g], this.bi, { cell: cell * (this.opts[g]?.cell || 1), blend: this.opts[g]?.blend || 0.06, ao: this.opts[g]?.ao || 0.2, paint: this.paints[g] }));
    const T = { bones: this.bones, flames: this.flames, anim: this.anim, faceOpt: this.faceOpt, matOpt: this.matOpt || {} };
    T.body = mergeParts(parts); if (this.acc.length) T.acc = mergeParts(this.acc.map((p) => ({ ...p, uv: null }))); if (this.glow.length) T.glow = mergeParts(this.glow.map((p) => ({ ...p, uv: null }))); if (this.face.length) T.face = mergeParts(this.face);
    T.body.computeBoundingBox(); T.box = T.body.boundingBox.clone(); if (T.acc) { T.acc.computeBoundingBox(); T.box.union(T.acc.boundingBox); }
    T.clips = bakeClips(this); return T;
  }
}

export class Model {
  constructor(T, o = {}) {
    this.T = T; this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner);
    const bones = T.bones.map((b) => { const k = new THREE.Bone(); k.name = b.name; return k; });
    T.bones.forEach((b, i) => { const pa = b.parent == null ? null : T.bones.findIndex((q) => q.name === b.parent); if (pa == null) { bones[i].position.set(...b.p); this.inner.add(bones[i]); } else { const q = T.bones[pa].p; bones[i].position.set(b.p[0] - q[0], b.p[1] - q[1], b.p[2] - q[2]); bones[pa].add(bones[i]); } });
    this.inner.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones); this.bone = {}; bones.forEach((b) => { this.bone[b.name] = b; });
    this.mats = []; const h = T.box.max.y - T.box.min.y, R = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), Math.max(h, T.box.max.x - T.box.min.x, T.box.max.z - T.box.min.z) * 1.1);
    const add = (g, m, sh = true) => { const k = new THREE.SkinnedMesh(g, m); k.bind(sk, new THREE.Matrix4()); k.boundingSphere = R; k.boundingBox = T.box; k.castShadow = sh; k.receiveShadow = sh; this.inner.add(k); this.mats.push(m); return k; };
    this.body = add(T.body, makeBodyMat(T.matOpt)); if (T.acc) add(T.acc, makeBodyMat({ side: THREE.DoubleSide, roughness: 0.5, ...T.matOpt }));
    if (T.glow) add(T.glow, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), false);
    if (T.face) { const k = add(T.face, makeFaceMat(faceTexture(T.faceOpt)), false); k.renderOrder = 1; this.faceMat = k.material; k.receiveShadow = true; }
    this.fl = T.flames.map((f) => { const m = flameMesh(f.size, ...(f.c || [])), q = T.bones.find((b) => b.name === f.bone).p; m.position.set(f.p[0] - q[0], f.p[1] - q[1], f.p[2] - q[2]); this.bone[f.bone].add(m); return m; });
    this.mixer = new THREE.AnimationMixer(this.inner); this.act = {}; for (const c of T.clips) { const a = this.mixer.clipAction(c); if (!c.userData.loop) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.act[c.name] = a; }
    this.height = T.box.max.y; this.length = T.box.max.z - T.box.min.z; this.width = T.box.max.x - T.box.min.x; this.blinkT = Math.random() * 4; this.base = null; if (o.shadow === false) this.root.traverse((q) => { q.castShadow = false; }); this.loop('idle'); this.mixer.update(Math.random() * 2);
  }
  loop(name, speed = 1, fade = 0.22) { const a = this.act[name]; if (!a) return; a.timeScale = speed; if (this.base === a) return; a.enabled = true; a.reset(); a.setEffectiveWeight(1); a.play(); if (this.base) a.crossFadeFrom(this.base, fade, false); this.base = a; a.timeScale = speed; }
  once(name, speed = 1, hold = false) {
    const a = this.act[name]; if (!a) return 0; if (this.one && this.one !== a) this.one.fadeOut(0.1); a.reset(); a.timeScale = speed; a.setEffectiveWeight(1); a.fadeIn(0.08); a.play(); this.one = a; const dur = a.getClip().duration / speed;
    if (this.base) this.base.fadeOut(0.1); this.oneT = hold ? Infinity : dur - 0.16; return dur;
  }
  stopOnce() { if (this.one) { this.one.fadeOut(0.16); this.one = null; if (this.base) { this.base.reset(); this.base.setEffectiveWeight(1); this.base.fadeIn(0.16); this.base.play(); } } }
  update(dt) {
    this.mixer.update(dt); if (this.one && (this.oneT -= dt) <= 0) this.stopOnce();
    if (this.faceMat) { this.blinkT -= dt; if (this.asleep) this.faceMat.userData.blink.value = 1; else if (this.blinkT < 0) { this.faceMat.userData.blink.value = 1; if (this.blinkT < -0.11) { this.blinkT = 1.5 + Math.random() * 4; this.faceMat.userData.blink.value = 0; } } }
  }
  flash(color, a) { for (const m of this.mats) if (m.userData.flash) { const c = rgb(color); m.userData.flash.value.set(c[0], c[1], c[2], a); } }
  dispose() { this.mixer.stopAllAction(); this.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.mats.forEach((m) => m.dispose()); this.fl.forEach((f) => f.material.dispose()); this.root.removeFromParent(); }
}

/* ---------- procedural animation, baked into clips ---------- */
const S = Math.sin, C = Math.cos;
function bakeClips(R) {
  const has = (n) => n in R.map, A = { sp: 1, amp: 1, stride: 0.6, bob: 0.03, wing: 0.25, flap: 0, hop: 0, ...R.anim }, chain = (p) => { let n = 0; while (has(p + (n + 1))) n++; return n; }, tails = chain('tail'), spine = chain('sp'), tents = []; for (let i = 1; has('ten' + i + '_1'); i++) tents.push(i);
  const wings = (K, x) => { for (const [s, L] of [[1, 'L'], [-1, 'R']]) { if (has('wing' + L)) K.r('wing' + L, 0, 0, s * x[0]); if (has('wing2' + L)) K.r('wing2' + L, 0, 0, s * x[1]); } };
  const common = (K, p, amp) => { // tail, ears, tentacles, spine
    for (let i = 1; i <= tails; i++) K.r('tail' + i, S(p - i * 0.7) * 0.05 * amp, S(p - i * 0.6) * 0.2 * amp * (A.tail ?? 1), 0);
    for (let i = 1; i <= spine; i++) K.r('sp' + i, A.vertical ? S(p - i * 0.9) * 0.12 * amp : 0, S(p - i * 0.85) * (A.slither ?? 0.16) * amp, 0);
    for (const L of ['L', 'R']) { const s = L === 'L' ? 1 : -1; if (has('ear' + L)) K.r('ear' + L, S(p * 2 + s) * 0.05, 0, S(p + s * 0.6) * 0.07 * s); if (has('ant' + L)) K.r('ant' + L, S(p * 2 + s) * 0.12, 0, S(p + s) * 0.1); if (has('claw' + L)) K.r('claw' + L, S(p + s) * 0.08, S(p + s) * 0.12, 0); }
    for (const i of tents) for (let j = 1; has(`ten${i}_${j}`); j++) K.r(`ten${i}_${j}`, S(p - j * 0.8 + i * 1.3) * 0.2 * amp, 0, C(p - j * 0.7 + i) * 0.2 * amp);
    if (has('mane')) K.s('mane', 1 + S(p * 2) * 0.03); if (has('orbit')) K.r('orbit', 0, p, 0);
  };
  const legs = (K, p, k) => {
    const st = A.stride * k; const L = (n, ph) => { if (!has(n)) return; const a = S(p + ph), lift = Math.max(0, C(p + ph)); K.r(n, -a * st, 0, 0); if (has(n + '2')) K.r(n + '2', lift * st * 1.3, 0, 0); };
    L('legFL', 0); L('legBR', 0.5); L('legFR', Math.PI); L('legBL', Math.PI + 0.5); L('legL', 0); L('legR', Math.PI);
    for (let i = 1; i < 5; i++) { for (const [s, X] of [[1, 'L'], [-1, 'R']]) if (has('leg' + i + X)) { const ph = (i % 2 ? 0 : Math.PI) + (s > 0 ? 0 : Math.PI); K.r('leg' + i + X, 0, S(p * 2 + ph) * 0.35 * k * s, Math.max(0, C(p * 2 + ph)) * 0.35 * k * s); } }
    if (has('armL')) { K.r('armL', S(p) * st * (A.arm ?? 0.9), 0, A.armz ?? 0); K.r('armR', -S(p) * st * (A.arm ?? 0.9), 0, -(A.armz ?? 0)); if (has('armL2')) { K.r('armL2', -0.35 * k - Math.max(0, -S(p)) * 0.4 * k, 0, 0); K.r('armR2', -0.35 * k - Math.max(0, S(p)) * 0.4 * k, 0, 0); } }
  };
  const fly = A.flap, flo = A.float || 0;
  const defs = {
    idle: [2.6 / A.sp, 20, true, (K, t) => { const p = t * TAU; if (has('body')) { K.p('body', 0, (S(p) * A.bob + flo * S(p) * 0.09) * A.amp, 0); K.s('body', 1 + S(p) * 0.012); } if (has('head')) K.r('head', S(p + 0.6) * 0.04, S(p) * 0.09 * A.amp, S(p * 1) * (A.tilt ?? 0.03)); common(K, p, 1); if (has('armL')) { K.r('armL', S(p) * 0.05, 0, (A.armz ?? 0) + S(p) * 0.04); K.r('armR', S(p + 0.4) * 0.05, 0, -(A.armz ?? 0) - S(p) * 0.04); } wings(K, fly ? [S(p * fly) * 0.6, S(p * fly - 0.8) * 0.45] : [S(p) * 0.06 + (A.fold ?? 0), S(p - 0.5) * 0.08 + (A.fold2 ?? 0)]); if (A.hop) K.p('root', 0, Math.max(0, S(p * 2)) * A.hop * 0.4, 0); }],
    walk: [0.9 / A.sp, 14, true, (K, t) => { const p = t * TAU; if (has('body')) { K.p('body', 0, Math.abs(S(p)) * 0.05 * A.amp + flo * S(p) * 0.06, 0); K.r('body', 0.03 + flo * 0.1, 0, S(p) * 0.035 * (A.sway ?? 1)); } if (has('head')) K.r('head', S(p * 2) * 0.04, 0, 0); common(K, p, 1.3); legs(K, p, 1); wings(K, fly ? [S(p * 2) * 0.7, S(p * 2 - 0.8) * 0.5] : [A.fold ?? 0, A.fold2 ?? 0]); if (A.hop) { K.p('root', 0, Math.max(0, S(p)) * A.hop, 0); K.r('root', -C(p) * 0.18, 0, 0); } }],
    run: [0.58 / A.sp, 14, true, (K, t) => { const p = t * TAU; if (has('body')) { K.p('body', 0, Math.abs(S(p)) * 0.1 * A.amp, 0); K.r('body', 0.14 * (A.lean ?? 1) + S(p * 2) * 0.03, 0, S(p) * 0.05 * (A.sway ?? 1)); } if (has('head')) K.r('head', -0.08 + S(p * 2) * 0.05, 0, 0); common(K, p, 1.6); legs(K, p, 1.55); wings(K, fly ? [S(p * 2) * 0.8, S(p * 2 - 0.8) * 0.5] : [A.fold ?? 0, A.fold2 ?? 0]); if (A.hop) K.p('root', 0, Math.max(0, S(p)) * A.hop * 1.3, 0); }],
    attack: [0.75, 16, false, (K, t) => { const w = smooth(0, 0.3, t) * (1 - smooth(0.3, 0.45, t)), h = smooth(0.3, 0.45, t) * (1 - smooth(0.6, 1, t)); K.p('root', 0, h * 0.18, -w * 0.25 + h * 0.8); if (has('body')) K.r('body', -w * 0.3 + h * 0.35, 0, 0); if (has('head')) K.r('head', -w * 0.4 + h * 0.4, 0, 0); if (has('jaw')) K.r('jaw', h * 0.5 + w * 0.3, 0, 0); if (has('armL')) { K.r('armL', -w * 1.4 - h * 1.7, 0, 0.3 * h); K.r('armR', -w * 1.4 - h * 1.7, 0, -0.3 * h); } for (const L of ['FL', 'FR']) if (has('leg' + L)) K.r('leg' + L, -h * 0.9 + w * 0.3, 0, 0); for (const [s, L] of [[1, 'L'], [-1, 'R']]) if (has('claw' + L)) K.r('claw' + L, -h * 0.5, -s * h * 0.7, 0); common(K, t * TAU, 2); wings(K, [w * 0.9 - h * 0.7, w * 0.5 - h * 0.4]); }],
    cast: [0.95, 16, false, (K, t) => { const u = smooth(0, 0.35, t) * (1 - smooth(0.75, 1, t)), q = smooth(0.35, 0.5, t) * (1 - smooth(0.6, 0.95, t)); if (has('body')) { K.r('body', -u * 0.28 + q * 0.4, 0, 0); K.p('body', 0, u * 0.1, 0); } if (has('head')) K.r('head', -u * 0.35 + q * 0.45, 0, 0); if (has('jaw')) K.r('jaw', q * 0.6, 0, 0); if (has('armL')) { K.r('armL', -u * 2.1, 0, u * 0.4); K.r('armR', -u * 2.1, 0, -u * 0.4); } common(K, t * TAU * 1.5, 2); wings(K, [u * 0.9, u * 0.5]); if (has('mane')) K.s('mane', 1 + u * 0.2); }],
    hurt: [0.5, 12, false, (K, t) => { const h = S(Math.PI * Math.min(1, t * 1.4)); K.p('root', S(t * 40) * 0.05 * (1 - t), 0, -h * 0.28); if (has('body')) K.r('body', -h * 0.3, 0, h * 0.12); if (has('head')) K.r('head', -h * 0.35, h * 0.25, 0); if (has('armL')) { K.r('armL', -h * 0.6, 0, h * 0.5); K.r('armR', -h * 0.6, 0, -h * 0.5); } wings(K, [h * 0.6, h * 0.3]); }],
    faint: [1.1, 14, false, (K, t) => { const f = smooth(0.15, 0.8, t); K.r('root', 0, 0, f * (flo || spine ? 0.5 : 1.35)); K.p('root', 0, -f * (flo ? 0.35 : -0.12), 0); if (has('head')) K.r('head', f * 0.5, 0, 0.2 * f); wings(K, [-f * 0.8, -f * 0.4]); for (const n of ['legFL', 'legBR']) if (has(n)) K.r(n, -f * 0.5, 0, 0); }],
    happy: [1.3, 20, false, (K, t) => { const j = Math.abs(S(t * TAU)) * (1 - t * 0.4); K.p('root', 0, j * 0.4, 0); K.r('root', 0, smooth(0.3, 0.8, t) * TAU, 0); if (has('head')) K.r('head', -0.25 * j, 0, S(t * TAU * 2) * 0.12); if (has('armL')) { K.r('armL', -2.6 * j, 0, 0.3); K.r('armR', -2.6 * j, 0, -0.3); } common(K, t * TAU * 2, 1.6); wings(K, [S(t * TAU * 3) * 0.7, S(t * TAU * 3 - 0.8) * 0.4]); }],
    ...(R.clips || {}),
  };
  const out = [];
  for (const name in defs) {
    const [dur, n, loop, fn] = defs[name], rec = {}, times = [];
    for (let i = 0; i <= n; i++) { times.push(i / n * dur); const now = {}; const K = { r: (b, x, y, z) => { (now[b] ||= {}).r = [x, y, z]; }, p: (b, x, y, z) => { (now[b] ||= {}).p = [x, y, z]; }, s: (b, k) => { (now[b] ||= {}).s = k; } }; fn(K, i / n); for (const b in now) if (has(b)) for (const k in now[b]) { ((rec[b] ||= {})[k] ||= new Array(n + 1).fill(null))[i] = now[b][k]; } }
    const tracks = [], q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const b in rec) { const i = R.map[b], me = R.bones[i], pa = me.parent == null ? [0, 0, 0] : R.at(me.parent), rest = [me.p[0] - pa[0], me.p[1] - pa[1], me.p[2] - pa[2]];
      if (rec[b].r) { const v = []; for (const r of rec[b].r) { e.set(...(r || [0, 0, 0])); q.setFromEuler(e); v.push(q.x, q.y, q.z, q.w); } tracks.push(new THREE.QuaternionKeyframeTrack(b + '.quaternion', times, v)); }
      if (rec[b].p) { const v = []; for (const r of rec[b].p) { const w = r || [0, 0, 0]; v.push(rest[0] + w[0], rest[1] + w[1], rest[2] + w[2]); } tracks.push(new THREE.VectorKeyframeTrack(b + '.position', times, v)); }
      if (rec[b].s) { const v = []; for (const r of rec[b].s) { const w = r ?? 1; v.push(w, w, w); } tracks.push(new THREE.VectorKeyframeTrack(b + '.scale', times, v)); } }
    const c = new THREE.AnimationClip(name, dur, tracks); c.userData = { loop }; out.push(c);
  }
  return out;
}
export { rgb, smooth, lerp };
