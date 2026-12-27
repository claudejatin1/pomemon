// Versioned saves in localStorage with a rolling backup, integrity check and repair of older or damaged data.
import { hash } from './util.js';
import { DEX, create, maxHp, STATS } from './creatures.js';
import { MOVES } from './moves.js';
import { ITEMS } from './inventory.js';
export const VERSION = 2; const KEY = 'wildkin.save', BAK = 'wildkin.backup', SET = 'wildkin.settings'; let memory = {};
const get = (k) => { try { return localStorage.getItem(k) ?? memory[k] ?? null; } catch { return memory[k] ?? null; } };
const put = (k, v) => { memory[k] = v; try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch { return false; } };
export const persistent = () => { try { localStorage.setItem('wildkin.t', '1'); localStorage.removeItem('wildkin.t'); return true; } catch { return false; } };
export function save(state) { const body = JSON.stringify(state), pack = JSON.stringify({ v: VERSION, at: Date.now(), sum: hash(body), body }); const old = get(KEY); if (old && read(KEY)) put(BAK, old); return put(KEY, pack); }
function read(k) { try { const p = JSON.parse(get(k)); if (!p || typeof p.body !== 'string' || hash(p.body) !== p.sum) return null; const s = JSON.parse(p.body); return { state: migrate(s, p.v), at: p.at }; } catch { return null; } }
export function load() { const a = read(KEY); if (a) return { ...a, recovered: false }; const b = read(BAK); return b ? { ...b, recovered: true } : null; }
export const exists = () => !!load(); export const damaged = () => !!get(KEY) && !read(KEY);
export function wipe() { for (const k of [KEY, BAK]) { delete memory[k]; try { localStorage.removeItem(k); } catch { /* storage blocked */ } } }
export function loadSettings() { try { return JSON.parse(get(SET)) || {}; } catch { return {}; } } export const saveSettings = (s) => put(SET, JSON.stringify(s));
function migrate(s, v) { if (v < 2) { s.flags ||= {}; s.quests ||= {}; } const fix = (c) => { if (!c || !DEX[c.id]) return null; const n = create(c.id, Math.min(70, Math.max(1, c.level | 0))); const r = { ...n, ...c }; for (const k of STATS) if (!(r.iv?.[k] >= 0)) r.iv = { ...n.iv, ...r.iv, [k]: n.iv[k] }; r.moves = (r.moves || []).filter((m) => MOVES[m.id]).slice(0, 4); if (!r.moves.length) r.moves = n.moves; r.hp = Math.max(0, Math.min(maxHp(r), Number.isFinite(r.hp) ? r.hp : maxHp(r))); return r; }; s.party = (s.party || []).map(fix).filter(Boolean).slice(0, 6); s.box = (s.box || []).map(fix).filter(Boolean); for (const k in s.bag || {}) if (!ITEMS[k]) delete s.bag[k]; return s; }
