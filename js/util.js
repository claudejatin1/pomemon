// Shared maths, random and noise helpers.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export const wait = (ms) => new Promise((r) => clock.after(ms, r));

// Every delay and tween in the game runs on this clock, so pausing or fast-forwarding stays consistent.
export const clock = {
  now: 0, scale: 1, jobs: [], tweens: [],
  after(ms, fn) { this.jobs.push({ at: this.now + ms / 1000, fn }); },
  tween(sec, fn, ease = easeInOut) {
    return new Promise((res) => this.tweens.push({ t: 0, sec: Math.max(sec, 1e-4), fn, ease, res }));
  },
  tick(dt) {
    dt *= this.scale; this.now += dt;
    if (this.jobs.length) {
      const due = this.jobs.filter((j) => j.at <= this.now);
      if (due.length) { this.jobs = this.jobs.filter((j) => j.at > this.now); due.forEach((j) => j.fn()); }
    }
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const w = this.tweens[i]; w.t += dt; const k = clamp(w.t / w.sec);
      w.fn(w.ease(k), k);
      if (k >= 1) { this.tweens.splice(i, 1); w.res(); }
    }
  },
};
export const linear = (t) => t;
export const easeInOut = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - t) ** 3;
export const easeIn = (t) => t * t * t;
export const easeBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];
export const randInt = (a, b, r = Math.random) => a + Math.floor(r() * (b - a + 1));
export function weighted(list, r = Math.random) {
  let total = 0; for (const it of list) total += it.w;
  let v = r() * total; for (const it of list) { v -= it.w; if (v <= 0) return it; }
  return list[list.length - 1];
}

// Value-gradient noise on a 256 lattice.
const P = new Uint8Array(512), G = new Float32Array(512);
{ const r = mulberry(90210); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) { P[i] = p[i & 255]; G[i] = (p[i & 255] / 255) * TAU; } }
const GX = G.map(Math.cos), GY = G.map(Math.sin);
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const a = P[P[X] + Y], b = P[P[X + 1] + Y], c = P[P[X] + Y + 1], d = P[P[X + 1] + Y + 1];
  const n0 = GX[a] * xf + GY[a] * yf, n1 = GX[b] * (xf - 1) + GY[b] * yf, n2 = GX[c] * xf + GY[c] * (yf - 1), n3 = GX[d] * (xf - 1) + GY[d] * (yf - 1);
  return 1.5 * (n0 + (n1 - n0) * u + (n2 - n0) * v + (n0 - n1 - n2 + n3) * u * v);
}
export function fbm(x, y, oct = 4) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= 0.5; } return s / n; }
export function ridged(x, y, oct = 4) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(noise(x, y)) * 1.6); n += a; x = x * 2.1 + 5.3; y = y * 2.1 + 3.1; a *= 0.5; } return s / n; }
export const angleTo = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Frees what a throwaway scene owns: geometry, shadow maps and textures marked with userData.own.
export function freeScene(scene, keep = () => false) {
  scene.traverse((o) => {
    if (o.isLight) { o.dispose?.(); return; }
    if (o.isPoints) { o.geometry.dispose(); return; }
    if (!o.isMesh || o.isSkinnedMesh) return;
    if (o.isInstancedMesh) o.dispose();
    if (!keep(o)) o.geometry.dispose();
    const map = o.material?.map; if (map?.userData.own) { map.dispose(); o.material.dispose(); }
  });
}
