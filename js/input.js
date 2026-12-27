// Keyboard, mouse, touch joystick and camera gestures, merged into one movement state.
import { clamp } from './util.js';
export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.stick = { x: 0, y: 0 }; this.runHeld = false; this.runLock = false; this.look = { x: 0, y: 0, zoom: 0 }; this.touch = matchMedia('(pointer: coarse)').matches; this.on = {}; this.ptr = new Map();
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') { if (e.code === 'Enter') e.target.blur(); return; } const k = e.code; if (/^(Arrow|Space|Tab)/.test(k)) e.preventDefault(); if (!e.repeat) this.keys.add(k); this.on.key?.(k, e.repeat); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.reset());
    canvas.addEventListener('pointerdown', (e) => { this.touch = e.pointerType === 'touch'; this.on.device?.(); this.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } });
    canvas.addEventListener('pointermove', (e) => { const p = this.ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (this.ptr.size === 2) { const o = [...this.ptr.entries()].find(([id]) => id !== e.pointerId)[1], a = Math.hypot(p.x - o.x, p.y - o.y), b = Math.hypot(e.clientX - o.x, e.clientY - o.y); this.look.zoom += (a - b) * 0.02; } else { this.look.x += dx; this.look.y += dy; } p.x = e.clientX; p.y = e.clientY; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, (e) => this.ptr.delete(e.pointerId)); canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.look.zoom += clamp(e.deltaY, -120, 120) * 0.008; }, { passive: false }); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  bindStick(el, knob) { let id = null, cx = 0, cy = 0; const R = 52, set = (x, y) => { const l = Math.hypot(x, y), k = l > R ? R / l : 1; knob.style.transform = `translate(${x * k}px,${y * k}px)`; const m = clamp((l - 7) / (R - 7)); this.stick.x = l ? x / l * m : 0; this.stick.y = l ? y / l * m : 0; };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; try { el.setPointerCapture(id); } catch { /* pointer already gone */ } set(e.clientX - cx, e.clientY - cy); }); el.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); }); const up = (e) => { if (e.pointerId !== id) return; id = null; set(0, 0); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up); this.dropStick = () => { id = null; set(0, 0); }; }
  reset() { this.keys.clear(); this.dropStick?.(); }
  move() { const k = this.keys, h = (a, b) => (k.has(a) || k.has(b) ? 1 : 0); let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft') + this.stick.x, y = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp') + this.stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const sm = Math.hypot(this.stick.x, this.stick.y); return { x, y, run: this.runLock !== (h('ShiftLeft', 'ShiftRight') === 1) || (sm > 0.97 && this.runHeld) }; }
  takeLook() { const l = { ...this.look }; this.look.x = this.look.y = this.look.zoom = 0; return l; }
}
