// Humans: the player's trainer and every townsperson, sculpted from one adjustable plan.
import * as THREE from 'three';
import { Rig, Model, lerp, smooth, rgb } from './rig.js';
const { sin, cos, PI, abs } = Math;

export const SKINS = ['#ffd9bd', '#f2bf97', '#d99a6c', '#a86c45', '#7a4a30'];
export const HAIRS = ['#3a2620', '#1f2233', '#a8552a', '#e8b84a', '#d8dce8', '#c8466a', '#3a8a8a', '#7a4ac0'];
export const HAIRSTYLES = ['Tousled', 'Ponytail', 'Bob', 'Spiky', 'Curls', 'Long'];
export const HATS = ['None', 'Trail cap', 'Explorer hat', 'Beanie'];
export const OUTFITS = [
  { name: 'Meadow scout', top: '#e8a24a', trim: '#fff3dc', pants: '#5a6a48', shoes: '#6a4030' },
  { name: 'Sea breeze', top: '#2fa0b8', trim: '#fff6e0', pants: '#e8dcc0', shoes: '#2f5a7a' },
  { name: 'Forest ranger', top: '#4f8a4a', trim: '#f2d27a', pants: '#5a4634', shoes: '#33261e' },
  { name: 'Night runner', top: '#3a3560', trim: '#a98cff', pants: '#23203a', shoes: '#7a5cd0' },
  { name: 'Sun festival', top: '#f2a93a', trim: '#c8403a', pants: '#7a3a3a', shoes: '#fff0d0' },
  { name: 'Snow drifter', top: '#e6eef8', trim: '#4a90d0', pants: '#5a6a8a', shoes: '#3a4058' },
];
export const defaultLook = () => ({ skin: 0, hair: 0, style: 0, hat: 2, outfit: 1, pack: true, glasses: false, scarf: false });

export function human(o) {
  const { skin = '#ffd9bd', hair = '#3a2620', style = 0, hat = 0, top = '#e8564a', trim = '#fff', pants = '#3a4a6a', shoes = '#6a4030', pack = false, glasses = false, scarf = null, coat = false, skirt = false, beard = false, eye = {}, tall = 1, wide = 1, hood = false, cape = null, apron = null, hatc = top, face = 'smile', crown = false, mask = false } = o;
  const R = new Rig({ cell: 0.027 }), T = tall, W = wide, hip = 0.62 * T, sh = 1.02 * T, hy = 1.36 * T, hr = 0.235, pc = pants;
  R.bone('body', 'root', [0, hip, 0]).bone('chest', 'body', [0, hip + 0.16 * T, 0]).bone('head', 'chest', [0, sh + 0.09, 0]);
  R.both((s, L) => { R.bone('leg' + L, 'root', [s * 0.09 * W, hip, 0]).bone(`leg${L}2`, 'leg' + L, [s * 0.1 * W, hip * 0.53, 0.01]).bone('arm' + L, 'chest', [s * 0.19 * W, sh - 0.03, 0]).bone(`arm${L}2`, 'arm' + L, [s * 0.29 * W, sh - 0.22, 0.01]); });
  // head and hands
  R.group('skin', { blend: 0.04, ao: 0.12 }).ell('head', [0, hy, 0.005], [hr, hr * 0.99, hr * 0.94], skin, { k: 0.06 }).ell('head', [0, hy - 0.115, 0.05], [hr * 0.72, hr * 0.5, hr * 0.68], skin, { k: 0.1 }).limb('head', [0, sh + 0.0, 0], [0, hy - 0.15, 0], 0.062, 0.065, skin, { k: 0.05 }).ell('head', [0, hy - 0.055, hr * 0.97], [0.018, 0.016, 0.018], skin, { k: 0.03 });
  R.both((s, L) => { R.ell('head', [s * hr * 0.97, hy - 0.035, 0], [0.026, 0.045, 0.035], skin, { k: 0.02 }).ell(`arm${L}2`, [s * 0.335 * W, sh - 0.45, 0.05], [0.048, 0.055, 0.052], skin, { k: 0.02 }).limb(`arm${L}2`, [s * 0.31 * W, sh - 0.44, 0.08], [s * 0.3 * W, sh - 0.47, 0.105], 0.019, 0.016, skin, { k: 0.02 }); });
  // torso and sleeves
  R.group('top', { blend: 0.035, ao: 0.14 }).ell('chest', [0, sh - 0.12, 0], [0.175 * W, 0.17, 0.125 * W], top, { k: 0.08 }).ell('body', [0, hip + 0.09, 0], [0.155 * W, 0.16, 0.125 * W], top, { k: 0.1 }).limb('chest', [-0.12 * W, sh - 0.03, 0], [0.12 * W, sh - 0.03, 0], 0.08, 0.08, top, { k: 0.06 });
  R.both((s, L) => R.limb('arm' + L, [s * 0.17 * W, sh - 0.04, 0], [s * 0.285 * W, sh - 0.22, 0.01], 0.078, 0.068, top, { k: 0.05 }).limb(`arm${L}2`, [s * 0.285 * W, sh - 0.22, 0.01], [s * 0.33 * W, sh - 0.39, 0.04], 0.066, 0.062, top, { k: 0.04 }));
  if (coat) { R.limb('body', [0, hip + 0.1, 0], [0, hip - 0.26 * T, -0.01], 0.17 * W, 0.22 * W, top, { k: 0.08 }).ell('body', [0, hip - 0.56 * T, 0], [0.5, 0.27, 0.5], top, { sub: true, k: 0.03 }); }
  if (skirt) R.limb('body', [0, hip + 0.02, 0], [0, hip - 0.2 * T, 0], 0.15 * W, 0.23 * W, pc, { k: 0.05 }).ell('body', [0, hip - 0.5 * T, 0], [0.5, 0.29, 0.5], top, { sub: true, k: 0.03 });
  R.paint('top', (P, N, C) => { const y = P.y, x = abs(P.x), fr = P.z > 0.03; let t = 0; if (fr && x < 0.012 && y < sh) t = 1; if (coat && fr && x < 0.075 - (sh - y) * 0.05 && y > hip - 0.05) t = 1; if (!coat && y < hip + 0.005 && x < 0.2 * W) t = 1; if (x > 0.27 * W && y < sh - 0.355) t = 1; if (!coat && !apron && y > sh - 0.19 && y < sh - 0.145 && x < 0.2 * W) t = 1; if (apron && fr && x < 0.115 && y < sh - 0.08) return rgb(apron); return t ? rgb(trim) : C; });
  // collar, belt and pockets
  R.group('trim', { blend: 0.02, ao: 0.1 }); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, b = (i + 1) / 10 * PI * 2, r = 0.088, q = (g) => [sin(g) * r, sh + 0.032 + cos(g) * -0.014, cos(g) * r * 0.9]; R.limb('chest', q(a), q(b), 0.026, 0.026, scarf || trim, { k: 0.012 }); }
  if (scarf) { R.limb('chest', [0.05, sh + 0.02, 0.1], [0.08, sh - 0.2, 0.15], 0.036, 0.042, scarf, { k: 0.03 }).limb('chest', [-0.02, sh + 0.02, -0.1], [-0.12, sh - 0.22, -0.22], 0.036, 0.045, scarf, { k: 0.03 }); }
  if (!coat && !skirt) for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, b = (i + 1) / 12 * PI * 2, q = (g) => [sin(g) * 0.148 * W, hip + 0.015, cos(g) * 0.118 * W]; R.limb('body', q(a), q(b), 0.019, 0.019, '#4a3024', { k: 0.01 }); }
  // legs
  R.group('legs', { blend: 0.035, ao: 0.14 }).ell('body', [0, hip - 0.03, 0], [0.145 * W, 0.1, 0.12 * W], pc, { k: 0.06 }); R.both((s, L) => R.limb('leg' + L, [s * 0.08 * W, hip - 0.04, 0], [s * 0.1 * W, hip * 0.53, 0.01], 0.092 * W, 0.074, skirt ? skin : pc, { k: 0.05 }).limb(`leg${L}2`, [s * 0.1 * W, hip * 0.53, 0.01], [s * 0.1 * W, 0.17, 0], 0.074, 0.064, skirt ? skin : pc, { k: 0.04 }));
  R.group('shoes', { blend: 0.02, ao: 0.1 }); R.both((s, L) => R.limb(`leg${L}2`, [s * 0.1 * W, 0.2, 0], [s * 0.1 * W, 0.08, 0], 0.075, 0.07, shoes, { k: 0.03 }).ell(`leg${L}2`, [s * 0.1 * W, 0.062, 0.055], [0.072, 0.058, 0.125], shoes, { k: 0.04 }).ell(`leg${L}2`, [s * 0.1 * W, 0.018, 0.05], [0.078, 0.022, 0.135], trim, { k: 0.01 }));
  // hair
  const h = hair; if (!hood) {
    R.group('hair', { blend: 0.02, ao: 0.1 }).ell('head', [0, hy + 0.045, -0.03], [hr * 1.09, hr * (hat ? 0.86 : 1.02), hr * (hat ? 0.97 : 1.02)], h, { k: 0.04 }).ell('head', [0, hy - 0.08, 0.17], [hr * 0.86, hr * 0.82, 0.17], h, { sub: true, k: 0.03 });
    const tuft = (p, d, r) => R.limb('head', p, [p[0] + d[0], p[1] + d[1], p[2] + d[2]], r, 0.012, h, { k: 0.03 });
    const fringe = (n, len, r, sweep = 0) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.1; tuft([sin(a) * hr * 0.86, hy + 0.17, cos(a) * hr * 0.72], [sin(a) * 0.04 + sweep, -len * (0.8 + 0.4 * ((i * 7) % 3) / 2), 0.055 * cos(a)], r); } };
    if (style === 0) { fringe(6, 0.12, 0.058, 0.025); if (!hat) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; tuft([sin(a) * 0.12, hy + 0.2, cos(a) * 0.1 - 0.05], [sin(a) * 0.1, 0.05, cos(a) * 0.08 - 0.04], 0.06); } for (let i = 0; i < 6; i++) { const a = PI + (i / 5 - 0.5) * 2.4; tuft([sin(a) * 0.19, hy - 0.05, cos(a) * 0.17 - 0.03], [sin(a) * 0.06, -0.09, cos(a) * 0.05], 0.055); } }
    if (style === 1) { fringe(6, 0.11, 0.055, 0.03); R.bone('tail1', 'head', [0, hy + 0.1, -0.24]).bone('tail2', 'tail1', [0, hy - 0.06, -0.34]).bone('tail3', 'tail2', [0, hy - 0.3, -0.34]).ell('head', [0, hy + 0.1, -0.235], [0.05, 0.05, 0.04], trim, { k: 0.01 }).limb('tail1', [0, hy + 0.1, -0.25], [0, hy - 0.06, -0.35], 0.055, 0.082, h, { k: 0.03, bone2: 'tail2' }).limb('tail2', [0, hy - 0.06, -0.35], [0, hy - 0.36, -0.33], 0.082, 0.015, h, { k: 0.04, bone2: 'tail3' }); R.both((s) => tuft([s * 0.2, hy + 0.02, 0.09], [s * 0.02, -0.17, 0.03], 0.036)); }
    if (style === 2) { fringe(7, 0.13, 0.055); R.both((s) => { R.ell('head', [s * 0.19, hy - 0.07, -0.02], [0.075, 0.17, 0.13], h, { k: 0.04 }); tuft([s * 0.2, hy - 0.12, 0.08], [s * -0.02, -0.12, 0.03], 0.055); }); R.ell('head', [0, hy - 0.08, -0.14], [0.19, 0.17, 0.11], h, { k: 0.05 }); }
    if (style === 3) { if (!hat) for (let i = 0; i < 15; i++) { const a = i * 2.4, r = Math.sqrt(i / 15); tuft([sin(a) * r * 0.17, hy + 0.21 - r * r * 0.1, cos(a) * r * 0.15 - 0.03], [sin(a) * r * 0.19, 0.17 - r * 0.07, cos(a) * r * 0.17 - 0.06], 0.062); } fringe(5, 0.1, 0.05, -0.03); }
    if (style === 4) for (let i = 0; i < 34; i++) { const a = i * 2.4, u = 1 - i / 33 * 1.35, w = Math.sqrt(Math.max(0, 1 - u * u)), z = cos(a) * w; if ((z > 0.35 && u < 0.45) || (hat && u > 0.1)) continue; R.ell('head', [sin(a) * w * 0.235, hy + 0.05 + u * 0.21, z * 0.22 - 0.035], [0.075, 0.07, 0.075], h, { k: 0.018 }); }
    if (style === 5) { fringe(7, 0.12, 0.052, 0.02); R.bone('tail1', 'head', [0, hy - 0.06, -0.16]).bone('tail2', 'tail1', [0, hy - 0.3, -0.2]).bone('tail3', 'tail2', [0, hy - 0.5, -0.2]); for (const x of [-0.12, -0.04, 0.04, 0.12]) R.limb('tail1', [x, hy, -0.15], [x * 1.25, hy - 0.3, -0.19], 0.085, 0.075, h, { k: 0.04, bone2: 'tail2' }).limb('tail2', [x * 1.25, hy - 0.3, -0.19], [x * 1.35, hy - 0.52 - abs(x) * 0.3, -0.16], 0.075, 0.012, h, { k: 0.03, bone2: 'tail3' }); R.both((s) => tuft([s * 0.2, hy + 0.02, 0.07], [s * 0.03, -0.3, 0.02], 0.05)); }
    if (beard) { for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; tuft([sin(a) * 0.15, hy - 0.13, cos(a) * 0.14 + 0.02], [-sin(a) * 0.05, -0.14 - cos(a) * 0.08, 0.03], 0.06); } }
    R.paint('hair', (P, N, C) => { const a = Math.atan2(P.x, P.z), f = 0.86 + 0.14 * sin(a * 26 + P.y * 7), s = smooth(0.35, 0.95, N.y) * 0.18; return [C[0] * f + s * 0.8, C[1] * f + s * 0.75, C[2] * f + s * 0.8]; });
  } else R.group('hair', { blend: 0.03, ao: 0.1 }).ell('head', [0, hy + 0.02, -0.03], [hr * 1.18, hr * 1.2, hr * 1.12], h, { k: 0.05 }).limb('head', [0, hy + 0.2, -0.1], [0, hy + 0.3, -0.26], 0.13, 0.02, h, { k: 0.08 }).limb('head', [0, hy - 0.2, 0], [0, sh, 0], 0.16, 0.19, h, { k: 0.08 }).ell('head', [0, hy - 0.03, 0.2], [hr * 0.84, hr * 0.92, 0.2], h, { sub: true, k: 0.03 });
  if (hat && !hood) R.group('hair').ell('head', [0, hy + 0.335, -0.03], [0.42, 0.2, 0.42], h, { sub: true, k: 0.02 });
  // hats
  if (hat && !hood) { R.group('hat', { blend: 0.015, ao: 0.1, cell: 0.5 }); if (hat === 1) R.ell('head', [0, hy + 0.13, -0.03], [hr * 1.16, hr * 0.78, hr * 1.12], hatc, { k: 0.02 }).ell('head', [0, hy - 0.1, 0], [0.4, 0.2, 0.4], hatc, { sub: true, k: 0.02 }).ell('head', [0, hy + 0.11, 0.24], [0.19, 0.022, 0.16], trim, { k: 0.02 }).ell('head', [0, hy + 0.315, -0.03], [0.026, 0.02, 0.026], trim, { k: 0.01 }); if (hat === 2) R.ell('head', [0, hy + 0.12, -0.01], [0.41, 0.026, 0.39], hatc, { k: 0.02 }).ell('head', [0, hy + 0.2, -0.02], [0.22, 0.17, 0.21], hatc, { k: 0.04 }).ell('head', [0, hy - 0.02, 0], [0.24, 0.135, 0.235], hatc, { sub: true, k: 0.02 }); if (hat === 3) R.ell('head', [0, hy + 0.13, -0.02], [hr * 1.17, hr * 0.92, hr * 1.12], hatc, { k: 0.02 }).ell('head', [0, hy - 0.12, 0], [0.4, 0.2, 0.4], hatc, { sub: true, k: 0.02 }).ell('head', [0, hy + 0.37, -0.03], [0.065, 0.065, 0.065], trim, { k: 0.01 }); R.paint('hat', (P, N, C) => { if (hat === 1) { const x = Math.hypot(P.x, (P.y - hy - 0.17) * 1.1); return P.z > 0.1 && x < 0.055 && P.y > hy + 0.12 ? rgb(trim) : C; } if (hat === 2) return P.y > hy + 0.14 && P.y < hy + 0.19 && Math.hypot(P.x, P.z) < 0.26 ? rgb(trim) : C; return P.y < hy + 0.14 ? rgb(trim) : [C[0] * (0.88 + 0.12 * sin(Math.atan2(P.x, P.z) * 30)), C[1] * (0.88 + 0.12 * sin(Math.atan2(P.x, P.z) * 30)), C[2] * (0.88 + 0.12 * sin(Math.atan2(P.x, P.z) * 30))]; }); }
  if (crown) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; R.crystal('head', [sin(a) * 0.17, hy + 0.23, cos(a) * 0.16 - 0.02], [sin(a) * 0.3, 1, cos(a) * 0.3], i % 3 ? 0.11 : 0.17, 0.024, '#ffd24a', '#fff4c0'); }
  if (pack) { R.group('pack', { blend: 0.02, ao: 0.12 }).ell('chest', [0, sh - 0.13, -0.2], [0.15, 0.18, 0.095], o.packc || '#d99a3a', { k: 0.04 }).ell('chest', [0, sh - 0.21, -0.275], [0.1, 0.075, 0.05], '#8a5a2a', { k: 0.02 }).limb('chest', [-0.14, sh + 0.045, -0.19], [0.14, sh + 0.045, -0.19], 0.046, 0.046, '#4f8a6a', { k: 0.01 }); R.both((s) => R.limb('chest', [s * 0.105, sh + 0.02, -0.08], [s * 0.115, sh + 0.02, 0.07], 0.024, 0.024, '#8a5a2a', { k: 0.01 }).limb('chest', [s * 0.115, sh + 0.02, 0.07], [s * 0.12, sh - 0.21, 0.115], 0.024, 0.02, '#8a5a2a', { k: 0.01 })); }
  if (cape) for (let i = 0; i < 5; i++) R.blade('chest', [(i - 2) * 0.075, sh + 0.03, -0.13], [(i - 2) * 0.1, -1, -0.22], { len: 0.86 * T, w: 0.1, c1: cape, c2: o.cape2 || cape, shape: 'strap', up: [0, 0, -1], fold: 0.1, curve: 0.12 });
  if (glasses) { R.both((s) => R.mesh('head', new THREE.TorusGeometry(0.058, 0.0085, 8, 22), { p: [s * 0.088, hy - 0.03, 0.225], rot: [0, s * 0.3, 0], c: '#2a2030' })); R.mesh('head', new THREE.CylinderGeometry(0.007, 0.007, 0.06, 6), { p: [0, hy - 0.025, 0.238], rot: [0, 0, PI / 2], c: '#2a2030' }); }
  R.eyes('head', [0.088, hy - 0.03, 0.2], [0.32, 0, 1], 0.098, 0.125, { iris: '#3a2412', iris2: '#a8703a', brow: h, mark: mask ? null : null, ...eye }, { group: 'skin', seg: 8 });
  R.mark('head', [0.09, hy + 0.055, 0.2], [0.35, 0, 1], 0.1, 0.05, null, { group: 'skin', pair: 1 }); R.mouth('head', [0, hy - 0.135, 0.2], [0, -0.1, 1], 0.09, 0.065, face, { group: 'skin' });
  R.anim = { sp: 1, stride: 0.62, bob: 0.008, amp: 0.7, armz: 0.02, sway: 0.7, tilt: 0.02, tail: 0.6, lean: 1.1 };
  const S = smooth, bell = (t, a, b, c, d) => S(a, b, t) * (1 - S(c, d, t));
  R.clips = {
    interact: [0.9, 14, false, (K, t) => { const u = bell(t, 0, 0.35, 0.65, 1); K.r('armR', -u * 1.5, 0, 0.15 * u); K.r('armR2', -u * 0.5, 0, 0); K.r('chest', u * 0.12, u * 0.15, 0); K.r('head', u * 0.1, 0, 0); }],
    wave: [1.6, 24, false, (K, t) => { const u = bell(t, 0, 0.2, 0.8, 1); K.r('armR', 0, 0, -u * 2.5); K.r('armR2', 0, 0, -u * (0.4 + 0.4 * sin(t * 28))); K.r('head', 0, 0, u * 0.12); }],
    talk: [2.4, 24, true, (K, t) => { const p = t * PI * 2; K.r('head', sin(p * 2) * 0.06, sin(p) * 0.1, 0); K.r('armR', -0.35 - 0.2 * sin(p * 2), 0, -0.12); K.r('armR2', -0.9 - 0.25 * sin(p * 2 + 1), 0, 0); K.r('armL', -0.1 + 0.08 * sin(p), 0, 0.06); K.p('body', 0, 0.006 * sin(p * 2), 0); }],
    throw: [0.85, 18, false, (K, t) => { const w = bell(t, 0, 0.32, 0.38, 0.52), h = bell(t, 0.4, 0.55, 0.72, 1); K.r('armR', w * 1.3 - h * 2.1, 0, -w * 0.9 - h * 0.1); K.r('armR2', -w * 1.5 - h * 0.1, 0, 0); K.r('chest', -w * 0.15 + h * 0.28, -w * 0.6 + h * 0.5, 0); K.r('armL', -w * 0.9 + h * 0.4, 0, 0.3 * w); K.r('legL', -w * 0.5 + h * 0.1, 0, 0); K.r('legR', h * 0.35, 0, 0); }],
    command: [1.0, 14, false, (K, t) => { const u = bell(t, 0, 0.25, 0.75, 1); K.r('armR', -u * 1.6, 0, -0.1 * u); K.r('chest', 0, u * 0.3, 0); K.r('head', 0, -u * 0.2, 0); }],
    cheer: [1.6, 22, false, (K, t) => { const u = bell(t, 0, 0.15, 0.85, 1), j = abs(sin(t * PI * 3)); K.p('root', 0, j * 0.18 * u, 0); K.r('armR', 0, 0, -2.75 * u); K.r('armR2', -0.4 * j, 0, 0); K.r('armL', 0, 0, 2.75 * u); K.r('head', -0.2 * u, 0, 0); }],
    sad: [2, 12, true, (K, t) => { K.r('head', 0.42 + 0.03 * sin(t * PI * 2), 0, 0); K.r('chest', 0.14, 0, 0); K.r('armL', -0.1, 0, 0); K.r('armR', -0.1, 0, 0); }],
  };
  return R.finish();
}
const cache = new Map();
export function lookToSpec(l) { const f = OUTFITS[l.outfit] || OUTFITS[0]; return { ...f, skin: SKINS[l.skin], hair: HAIRS[l.hair], style: l.style, hat: l.hat, pack: l.pack, glasses: l.glasses, scarf: l.scarf ? f.trim : null, eye: { iris: '#2a3a5a', iris2: '#5ab0d8' } }; }
export function makeHuman(spec, o) { const k = JSON.stringify(spec); if (!cache.has(k)) { if (cache.size > 60) cache.delete(cache.keys().next().value); cache.set(k, human(spec)); } return new Model(cache.get(k), o); }

// Cast of named and generic townsfolk.
export const CAST = {
  professor: { skin: SKINS[1], hair: '#e8e4f0', style: 5, top: '#f7f4ec', trim: '#3a9a8a', coat: true, pants: '#4a4460', shoes: '#4a2f28', glasses: true, eye: { iris: '#1a5a4a', iris2: '#5ad0a8', lash: true } },
  rival: { skin: SKINS[2], hair: '#e8e0f4', style: 3, top: '#2f2a4a', trim: '#ff7a4a', pants: '#e8dcc8', shoes: '#ff7a4a', scarf: '#ff7a4a', eye: { style: 'round', iris: '#7a1a2a', iris2: '#ff8a5a' } },
  healer: { skin: SKINS[0], hair: '#f08aa8', style: 2, top: '#fff6f0', trim: '#f08aa8', pants: '#f08aa8', skirt: true, shoes: '#c86a88', eye: { iris: '#6a2a5a', iris2: '#e08ac8', lash: true } },
  merchant: { skin: SKINS[3], hair: '#2a2028', style: 4, top: '#3a7ab0', trim: '#ffd27a', apron: '#f2e2c0', pants: '#4a3a30', shoes: '#3a2a20', beard: true, wide: 1.15 },
  warden: { skin: SKINS[2], hair: '#3a3028', style: 0, hat: 2, hatc: '#5a6a3a', top: '#6a7a48', trim: '#f2d27a', pants: '#4a4034', shoes: '#2a2018', eye: {} },
  grunt: { skin: SKINS[0], hair: '#2a2244', hood: true, top: '#2a2244', trim: '#c84a9a', pants: '#1c1830', shoes: '#120f20', face: 'flat', eye: { iris: '#6a1a5a', iris2: '#ff5ab0' } },
  sable: { skin: SKINS[4], hair: '#f2f0ff', style: 2, top: '#3a2050', trim: '#ff5a9a', pants: '#1c1830', shoes: '#ff5a9a', cape: '#2a1840', cape2: '#c83a8a', face: 'flat', eye: { iris: '#7a0a4a', iris2: '#ff5ab0', lash: true } },
  vesper: { skin: SKINS[0], hair: '#1c1630', style: 5, top: '#1c1630', trim: '#d8b04a', coat: true, pants: '#120f20', shoes: '#120f20', cape: '#1a1230', cape2: '#7a2ac0', face: 'flat', tall: 1.08, eye: { iris: '#4a0a7a', iris2: '#c060ff' } },
  champion: { skin: SKINS[1], hair: '#ffd98a', style: 5, top: '#fffaf0', trim: '#e0b040', coat: true, pants: '#3a4a8a', shoes: '#e0b040', cape: '#3a4a8a', cape2: '#8ab0ff', crown: true, tall: 1.06, eye: { iris: '#1a3a8a', iris2: '#6ab8ff', lash: true } },
  leader1: { skin: SKINS[3], hair: '#4f8a3a', style: 4, top: '#7ab84a', trim: '#fff0c0', pants: '#6a4a30', shoes: '#4a3020', skirt: true, eye: { iris: '#2a5a1a', iris2: '#a8e05a', lash: true } },
  leader2: { skin: SKINS[2], hair: '#2a90b8', style: 1, top: '#1f6a9a', trim: '#fff', pants: '#f2ead8', shoes: '#ff8a5a', eye: { iris: '#0a4a7a', iris2: '#5ad8f0', lash: true } },
  leader3: { skin: SKINS[3], hair: '#6a5a50', style: 3, beard: true, top: '#a86a3a', trim: '#e8d0a0', pants: '#5a4a3a', shoes: '#3a2a20', wide: 1.25, tall: 1.05 },
  leader4: { skin: SKINS[0], hair: '#ffe04a', style: 3, top: '#2a2f4a', trim: '#ffe04a', pants: '#3a3f60', shoes: '#ffe04a', glasses: true, eye: { iris: '#6a5a00', iris2: '#fff04a' } },
  leader5: { skin: SKINS[0], hair: '#b8a8d8', style: 5, top: '#4a3a6a', trim: '#b8ff8a', pants: '#2a2040', shoes: '#1a1428', skirt: true, face: 'flat', eye: { style: 'sleepy', iris: '#3a1a6a', iris2: '#b88aff', lash: true } },
  leader6: { skin: SKINS[4], hair: '#ff5a2a', style: 3, top: '#c83a1f', trim: '#ffc04a', pants: '#3a2020', shoes: '#ffc04a', wide: 1.1, eye: { iris: '#8a1a00', iris2: '#ffa03a' } },
  leader7: { skin: SKINS[0], hair: '#dff4ff', style: 2, hat: 3, hatc: '#5aa8e0', top: '#dff0ff', trim: '#5aa8e0', coat: true, pants: '#5a7aa8', shoes: '#3a5a80', scarf: '#5aa8e0', eye: { iris: '#1a5a9a', iris2: '#9ae8ff', lash: true } },
  leader8: { skin: SKINS[2], hair: '#5a2a8a', style: 1, top: '#2a5a6a', trim: '#ffc860', coat: true, pants: '#1a3a48', shoes: '#ffc860', cape: '#2a5a6a', cape2: '#a05ad0', eye: { iris: '#4a1a7a', iris2: '#ffc860', lash: true } },
};
export function townsfolk(seed) { const r = (n) => { seed = (Math.imul(seed ^ (seed >>> 13), 1274126177) + 7) >>> 0; return seed % n; }; const tops = ['#c8604a', '#4a8ab0', '#6a9a5a', '#b08ac8', '#e0a84a', '#5a6a9a', '#d88a9a'], pants = ['#4a4a60', '#6a5440', '#3a5a6a', '#7a6a50']; const sk = r(3) === 0; return { skin: SKINS[r(5)], hair: HAIRS[r(6)], style: r(6), hat: r(4) === 0 ? 1 + r(3) : 0, hatc: tops[r(7)], top: tops[r(7)], trim: ['#fff3dc', '#f2d27a', '#e8f0f8'][r(3)], pants: pants[r(4)], shoes: ['#4a3024', '#2a2a3a', '#7a4a30'][r(3)], skirt: sk, glasses: r(6) === 0, scarf: r(6) === 0 ? tops[r(7)] : null, beard: !sk && r(5) === 0, tall: 0.94 + r(4) * 0.04, wide: 0.95 + r(4) * 0.06 }; }
