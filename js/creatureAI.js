// Wild creatures you can see: they graze, notice you, and then come closer, charge or flee by temperament.
import * as THREE from 'three';
import { DEX, rollWild } from './creatures.js';
import { makeCreature, hasTemplate, creatureTemplate } from './creatureModels.js';
import { angleTo, randInt, TAU } from './util.js';
import { regionAt, tallAt, roadDist, normalAt } from './terrain.js';
import { TOWNS } from './worldData.js';
const hue = (id) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const temper = (id) => { const d = DEX[id]; if (d.rar >= 3) return 'shy'; return ['curious', 'shy', 'calm', 'bold', 'calm'][hue(id) % 5]; };
export class Wilds {
  constructor(game) { this.game = game; this.list = []; this.cool = 1; this.safe = 2.5; this.walk = 0; }
  clear() { for (const w of this.list) w.model?.dispose(); this.list = []; }
  env() { const s = this.game.world.sky, z = this.game.zone, cave = z.kind !== 'world'; return { night: s.isNight, dark: s.isNight || cave, weather: cave ? 'clear' : s.weather, cave }; }
  area() { const z = this.game.zone; return z.kind === 'world' ? regionAt(this.game.player.pos.x, this.game.player.pos.z).id : z.wild; }
  level(area) { const z = this.game.zone, [a, b] = z.kind === 'world' ? regionAt(this.game.player.pos.x, this.game.player.pos.z).levels : z.levels; return randInt(a, b); }
  open(x, z) { const g = this.game.zone; if (g.kind !== 'world') return !g.blocked(x, z, 0.8); if (g.blocked(x, z, 0.8) || g.locked(x, z) || normalAt(x, z).y < 0.88) return false; return !TOWNS.some((t) => Math.hypot(t.at[0] - x, t.at[1] - z) < t.r + 4) && roadDist(x, z) > 3; }
  spawn() { const G = this.game, p = G.player.pos, area = this.area(), id = rollWild(area, this.env()); if (!id) return; if (!hasTemplate(id)) { creatureTemplate(id); return; } for (let i = 0; i < 8; i++) { const cave = G.zone.kind !== 'world', a = Math.random() * TAU, d = cave ? 9 + Math.random() * 12 : 17 + Math.random() * 22, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!this.open(x, z)) continue; const m = makeCreature(id), lv = this.level(area), s = Math.min(1.15, 2.6 / m.height) * (0.9 + Math.random() * 0.2); m.root.scale.setScalar(0.01); m.root.position.set(x, G.zone.height(x, z), z); G.zone.scene.add(m.root); this.list.push({ id, lv, model: m, x, z, ry: a, s, grow: 0, temper: temper(id), st: 'idle', t: Math.random() * 3, fly: /flying|ghost|psychic/.test(DEX[id].types.join()) }); return; } }
  // Returns a wild creature that has touched the player, or a tall-grass encounter, or null.
  update(dt, active) {
    const G = this.game, p = G.player.pos, Z = G.zone; if (Z.kind !== 'world' && !Z.wild) return null; this.safe = Math.max(0, this.safe - dt); this.cool -= dt; const max = Z.kind === 'world' ? (G.q.wilds || 7) : 4; if (this.cool < 0 && active) { this.cool = 0.7; if (this.list.length < max) this.spawn(); } let hit = null;
    for (let i = this.list.length - 1; i >= 0; i--) { const w = this.list[i], dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz), m = w.model; if (d > 58 || w.gone > 1) { m.dispose(); this.list.splice(i, 1); continue; } if (w.grow < 1) { w.grow = Math.min(1, w.grow + dt * 2); m.root.scale.setScalar(w.s * w.grow); } w.t -= dt; let v = 0;
      const see = G.player.speed > 5 ? 10 : 6.5; if (active && !this.safe && G.S.party.length) { if (d < see && !w.aware && w.st !== 'flee') { w.aware = true; w.st = 'notice'; w.t = 0.75; G.emote(m.root, w.temper === 'shy' ? '!' : '?'); if (d < 9) G.audio.cry(w.id, m.height, 0.35); } if (w.aware && d > see * 2.1 && w.st !== 'flee') { w.aware = false; w.st = 'idle'; } }
      if (w.st === 'notice') { w.goal = Math.atan2(dx, dz); if (w.t < 0) w.st = { shy: 'flee', bold: 'charge', curious: 'near', calm: 'idle' }[w.temper]; if (w.st === 'flee') w.t = 4.5; } else if (w.st === 'flee') { w.goal = Math.atan2(-dx, -dz) + Math.sin(w.t * 2) * 0.4; v = 5.4; if (w.t < 0) { w.gone = (w.gone || 0) + dt * 2; m.root.scale.setScalar(w.s * Math.max(0.01, 1 - w.gone)); } } else if (w.st === 'charge') { w.goal = Math.atan2(dx, dz); v = active ? 5.0 : 0; } else if (w.st === 'near') { w.goal = Math.atan2(dx, dz); v = d > 2.6 && active ? 1.7 : 0; if (d < 2.6 && Math.random() < dt * 0.4) m.once('happy'); }
      else if (w.t < 0) { w.t = 1.5 + Math.random() * 4; w.st = Math.random() < 0.55 ? 'roam' : 'idle'; w.goal = Math.random() * TAU; if (w.st === 'idle' && Math.random() < 0.25) m.once(Math.random() < 0.5 ? 'happy' : 'cast'); } if (w.st === 'roam') v = 1.3;
      if (w.goal != null) w.ry += angleTo(w.ry, w.goal) * (1 - Math.exp(-dt * 6)); if (v) { const nx = w.x + Math.sin(w.ry) * v * dt, nz = w.z + Math.cos(w.ry) * v * dt; if (this.open(nx, nz) || (w.st === 'charge' && !Z.blocked(nx, nz, 0.4))) { w.x = nx; w.z = nz; } else { w.goal = w.ry + 1.8; if (w.st === 'roam') w.st = 'idle'; if (w.st === 'charge') w.st = 'idle'; } }
      m.loop(v > 3 ? 'run' : v ? 'walk' : 'idle'); m.root.position.set(w.x, Z.height(w.x, w.z), w.z); m.root.rotation.y = w.ry; if (d < 45) m.update(dt); if (active && !this.safe && d < 1.15 + m.length * w.s * 0.35 && G.S.party.length && !(w.gone > 0)) hit = w; }
    if (hit) { this.list.splice(this.list.indexOf(hit), 1); hit.model.dispose(); return { id: hit.id, level: hit.lv, area: this.area() }; }
    if (active && !this.safe && G.player.moving && G.S.party.length) { const tall = Z.kind === 'world' ? tallAt(p.x, p.z) > 0.4 : false; if (tall || Z.kind !== 'world') { this.walk += G.player.gone; if (this.walk > 1) { this.walk = 0; if (G.S.repel > 0) { G.S.repel--; if (!G.S.repel) G.ui.toast('The incense has faded.'); } else if (Math.random() < (tall ? 0.065 : 0.018)) { const id = rollWild(this.area(), this.env()); if (id) return { id, level: this.level(), area: this.area(), rustle: true }; } } } } return null;
  }
}
