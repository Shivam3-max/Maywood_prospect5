// The door frame, the clutter, the wall that goes and the room that is left.
import { Paint, rand, len } from './paint.js';
import { THINGS, PILE, DOOR, IN, C, R, E, Ln } from './things.js';

const W = DOOR.w / 2, H = DOOR.h, K = DOOR.c, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export { cl, ss };
// average height in inches, both sexes, CDC growth charts 2000, at each birthday plus half a month
export const INCH = { 2: 33.9, 3: 37.3, 4: 40.1, 5: 42.7, 6: 45.4, 7: 48, 8: 50.4, 9: 52.5, 10: 54.5, 11: 56.7, 12: 59.2, 13: 61.8, 14: 63.9, 15: 65.4, 16: 66.2, 17: 66.6, 18: 66.8, 19: 66.9 };
export const tall = (a) => { if (a <= 2) return 33.9 - (2 - a) * 3.6 - (a < 1 ? (1 - a) * 6 : 0); const i = Math.min(18, Math.floor(a)), f = cl(a - i); return INCH[i] + (INCH[Math.min(19, i + 1)] - INCH[i]) * f; };

const peaks = (y, s, amp, x0, x1, base, seed) => { const r = rand(seed); let d = `M${x0},${base}L${x0},${y}`; for (let x = x0; x < x1; x += s) { const h = amp * (.35 + r() * .65); d += `L${x + s * (.3 + r() * .2)},${y - h}L${x + s * .55},${y - h * .72}L${x + s * (.7 + r() * .1)},${y - h * .86}L${x + s},${y + r() * amp * .14}`; } return d + `L${x1},${base}Z`; };

export class House {
  constructor(canvas, o) {
    const P = this.P = new Paint(canvas, o); this.k = {};
    for (const [n, t] of Object.entries(THINGS)) this.k[n] = t.w.map((w) => P.mask(t.b, w[0]));
    const k = this.k;
    k.jambL = P.mask([-W - K, -H, K, H], R(-W - K, -H, K, H, 3)); k.jambR = P.mask([W, -H, K, H], R(W, -H, K, H, 3)); k.head = P.mask([-W - K - 24, -H - K - 14, DOOR.w + K * 2 + 48, K + 14], [R(-W - K, -H - K, DOOR.w + K * 2, K, 3), R(-W - K - 24, -H - K - 14, DOOR.w + K * 2 + 48, 22, 4)]);
    k.open = P.mask([-W, -H, DOOR.w, H], R(-W, -H, DOOR.w, H, 2));
    k.wall = P.mask([-3200, -2400, 6400, 2400], R(-3200, -2400, 6400, 2400), .22); { const r = rand(40), A = [], B = []; for (let y = 0, j = 0; y < 1800; y += 62 + j * 7, j++) for (let x = -3200 - r() * 700; x < 3200;) { const w = 620 + r() * 700; (r() < .5 ? A : B).push(R(x + 3, y + 3, w - 6, 62 + j * 7 - 6, 2)); x += w; } k.floor = P.mask([-3200, 0, 6400, 1800], A, .5); k.floorB = P.mask([-3200, 0, 6400, 1800], B, .5); } k.base = P.mask([-3200, -74, 6400, 74], [R(-3200, -70, 6400 / 2 - W - K, 70), R(W + K, -70, 3200 - W - K, 70)], .3);
    k.stripe = P.mask([-3200, -2400, 6400, 2326], (x) => { x.fillStyle = '#fff'; for (let i = -3160; i < 3200; i += 120) x.fillRect(i, -2400, 40, 2326); }, .3);
    // the room that was behind the wall
    const X = 1240, hw = 820, t = -1500, b = -430; this.win = [X - hw, t, hw * 2, b - t];
    k.sky = P.mask([X - hw, t, hw * 2, b - t], R(X - hw, t, hw * 2, b - t, 3), .5);
    k.m1 = P.mask([X - hw, t, hw * 2, b - t], peaks(b - 330, 410, 430, X - hw, X + hw, b, 5), .6); k.m2 = P.mask([X - hw, t, hw * 2, b - t], peaks(b - 190, 250, 200, X - hw, X + hw, b, 12), .6);
    k.snow = P.mask([X - hw, t, hw * 2, b - t], (c) => { const r = rand(5); c.fillStyle = '#fff'; c.beginPath(); for (let x = X - hw; x < X + hw; x += 410) { const h = 430 * (.35 + r() * .65), a = r(), px = x + 410 * (.3 + a * .2), e = r(); r(); const y = b - 330 - h; c.moveTo(px, y); const z = h / 430; c.lineTo(px - 92 * z, y + 190 * z); c.lineTo(px - 54 * z, y + 150 * z); c.lineTo(px - 14 * z, y + 236 * z); c.lineTo(px + 20 * z, y + 140 * z); c.lineTo(px + 62 * z, y + 112 * z); c.closePath(); } c.fill(); }, .6);
    const tr = rand(8); this.trees = Array.from({ length: 13 }, (_, i) => { const x = X - hw + 50 + i * 127 + tr() * 50, h = 120 + tr() * 150; return `M${x},${b - h}Q${x - 14},${b - h * .6} ${x - h * .22},${b}L${x + h * .22},${b}Q${x + 14},${b - h * .6} ${x},${b - h}Z`; }); k.trees = P.mask([X - hw, b - 300, hw * 2, 300], this.trees, .8);
    k.frame = P.mask([X - hw - 40, t - 40, hw * 2 + 80, b - t + 80], (c) => { c.fillStyle = '#fff'; c.fillRect(X - hw - 34, t - 34, hw * 2 + 68, b - t + 68); c.fillStyle = '#000'; for (let i = 0; i < 4; i++) c.fillRect(X - hw + i * hw / 2 + 12, t + 12, hw / 2 - 24, b - t - 24); }, .6);
    this.frameL = [0, 1, 2, 3].map((i) => R(X - hw + i * hw / 2 + 12, t + 12, hw / 2 - 24, b - t - 24, 3)).join('') + R(X - hw - 34, t - 34, hw * 2 + 68, b - t + 68, 3);
    k.sun = P.mask([X - hw - 500, 10, hw * 2 + 400, 560], [0, 1, 2, 3].map((i) => { const a = X - hw + i * hw / 2 + 20; return `M${a},24L${a + hw / 2 - 50},24L${a + hw / 2 - 320},500L${a - 330},500Z`; }), .4);
    const T = X, tw = 620, ty = -335; this.table = [R(T - tw, ty - 34, tw * 2, 34, 8), `M${T - tw + 60},${ty}L${T - tw + 84},-4L${T - tw + 116},-4L${T - tw + 118},${ty}Z`, `M${T + tw - 118},${ty}L${T + tw - 116},-4L${T + tw - 84},-4L${T + tw - 60},${ty}Z`]; k.table = P.mask([T - tw, ty - 34, tw * 2, 34 - ty], this.table);
    this.runner = `M${T - 240},${ty - 36}L${T + 260},${ty - 36}L${T + 250},${ty + 70}L${T - 230},${ty + 62}Z`; k.runner = P.mask([T - 240, ty - 36, 500, 110], this.runner);
    this.lampL = [-330, 0, 330].map((i) => `M${T + i - 10},-1010Q${T + i - 70},-1000 ${T + i - 92},-910L${T + i + 92},-910Q${T + i + 70},-1000 ${T + i + 10},-1010Z`); k.pend = P.mask([T - 430, -1012, 860, 104], this.lampL); this.cord = [-330, 0, 330].map((i) => Ln(T + i, -2300, T + i, -1010, 2)).join('');
    this.bowl = `M${T - 70},${ty - 100}Q${T - 60},${ty - 36} ${T},${ty - 36}Q${T + 66},${ty - 36} ${T + 76},${ty - 100}Z`; this.fruit = [E(T - 30, ty - 108, 30), E(T + 26, ty - 112, 32), E(T, ty - 132, 28)]; k.bowl = P.mask([T - 80, ty - 104, 160, 70], this.bowl); k.fruit = P.mask([T - 70, ty - 170, 140, 80], this.fruit);
    // two people who measure
    const ch = { hair: 'M-58,-334Q-66,-398 0,-402Q62,-398 56,-326Q52,-282 34,-268Q0,-256 -36,-270Q-56,-290 -58,-334Z', face: [E(0, -318, 46, 50), 'M-14,-280L14,-280L16,-250L-16,-250Z', 'M-66,-240Q-92,-190 -84,-140L-68,-142Q-66,-190 -48,-220Z', 'M66,-240Q92,-190 84,-140L68,-142Q66,-190 48,-220Z', R(-36, -92, 24, 84), R(12, -92, 24, 84)], dress: 'M-46,-254Q0,-268 46,-254Q74,-240 66,-214L58,-200Q60,-140 88,-84Q0,-62 -88,-84Q-60,-140 -58,-200L-66,-214Q-74,-240 -46,-254Z', shoe: [R(-44, -20, 38, 20, 8), R(8, -20, 38, 20, 8)] }; this.ch = ch;
    const B = [-100, -410, 200, 410]; k.cHair = P.mask(B, ch.hair); k.cFace = P.mask(B, ch.face); k.cDress = P.mask(B, ch.dress); k.cShoe = P.mask(B, ch.shoe);
    this.font = "'Reenie Beanie'";
  }
  // an object from the house; p 0..1
  thing(n, x, y, p, o = {}) {
    if (p <= 0) return; const t = THINGS[n], P = this.P, sc = o.sc || 1, f = o.flip || 1, pl = cl(p * 1.9), pw = cl((p - .18) / .82), v = P.view, r = 720 * sc; if (x + r < v[0] || x - r > v[0] + v[2] || y - 720 * sc > v[1] + v[3] || y + 340 * sc + (o.run || 0) * 2 < v[1]) return;
    const c = P.px; if (o.knock !== false) { c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(sc * f, sc); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = cl(p * 2.5) * .93; for (const w of t.w) for (const q of w[0]) { if (typeof q === 'string') c.fill(new Path2D(q)); else { c.lineWidth = q.w || q[1]; c.stroke(new Path2D(q.line)); } } c.restore(); }
    t.w.forEach((w, i) => P.lay(this.k[n][i], { x: x + 3, y: y - 2, rot: o.rot, sc, flip: f, p: cl((pw - i * .14) / (1 - i * .14)), col: o.cols?.[i] || w[1], col2: o.cols?.[i] || w[2], d: (w[3] || 1) * 1.12, seed: (o.seed || 1) + i * 3.7, body: o.body ?? .94, run: o.run || 0, wob: 4.5 }));
    for (const l of t.l) P.pencil(l, { x, y, rot: o.rot, sc, flip: f, p: pl, w: 2.7 });
  }
  door(p, o = {}) { const P = this.P, k = this.k, q = (a) => cl((p - a) / (1 - a)), w = { col: C.wood, col2: '#e6cb96', d: .62, body: .97, wob: 3.5 };
    P.lay(k.jambL, { ...w, p: q(.35), seed: 3, from: [-W - 40, -60] }); P.lay(k.jambR, { ...w, p: q(.4), seed: 8, from: [W + 40, -60] }); P.lay(k.head, { ...w, p: q(.5), seed: 5, d: .72 }); }
  doorLines(p) { const P = this.P, L = [Ln(-W - K, 4, -W - K + 2, -H - K, 3), Ln(-W, 2, -W - 1, -H, 3), Ln(W, 2, W + 1, -H, -3), Ln(W + K, 5, W + K - 1, -H - K, 3), Ln(-W - K - 6, -H - K, W + K + 6, -H - K + 1, 3), Ln(-W, -H, W, -H + 1, 2), Ln(-W, -H, -W - K, -H - K, 1), Ln(W, -H, W + K, -H - K, 1), R(-W - K - 24, -H - K - 14, DOOR.w + K * 2 + 48, 22, 4)]; L.forEach((l, i) => P.pencil(l, { p: cl(p * 2.4 - i * .16), w: 3.2, a: .9 })); for (const y of [-160, -770]) P.pencil(R(-W - 5, y, 12, 66, 2), { p: cl(p * 3 - 2), w: 2.2 }); }
  mark(inch, txt, p, o = {}) { const c = this.P.px, y = -inch * IN, x = W; if (p <= 0) return; this.P.pencil(Ln(x + 2, y + 1, x + K * .62, y - 1, 1.5), { p: cl(p * 2), w: 3.6, a: 1 }); if (txt && p > .4 && !o.mute) { c.save(); c.globalAlpha = cl((p - .4) * 3); c.fillStyle = '#000'; c.font = `${o.size || 46}px ${this.font}`; c.textBaseline = 'alphabetic'; c.fillText(txt, x + (o.dx ?? 12), y - 6); c.restore(); this.P.used = true; } }
  oldRoom(y, o = {}) { // y: years gone by
    const P = this.P, k = this.k, s = {}, a = cl(y / 1.6), F = o.floor ?? a;
    P.lay(k.wall, { ...s, p: a, col: '#f0d9a4', col2: '#eab7a0', d: .5, seed: 4, from: [-100, -500], wob: 10, edge: .2 }); P.lay(k.stripe, { ...s, p: cl((y - .5) / 1.8), col: '#e9a79a', col2: '#d9b36a', d: .34, seed: 9, from: [0, -500] }); for (const [n, c, d] of [['floor', '#c79a68', .8], ['floorB', '#b07f55', .85]]) P.lay(k[n], { p: F, col: c, col2: '#b98a5e', d, seed: 6, from: [0, 60], wob: 3, calm: .4 }); P.lay(k.base, { ...s, p: a, col: '#dfe6ea', col2: '#b9cbd6', d: .7, body: 1, seed: 2 });
    P.lay(k.open, { ...s, p: cl((y - .2) / 1.6), col: '#c3d6e2', col2: '#e3e6e2', d: .62, body: 1, seed: 11, wob: 3 }); const mud = o.mud || 0; if (mud) P.lay(k.wall, { ...s, p: 3, fade: mud, col: '#8a8078', col2: '#6f6a70', d: .5, seed: 14, wob: 10 });
    PILE.forEach(([n, x, u, at, sc, f], i) => { const p = cl((y - at) / (o.dry ?? .55)); if (p > 0) this.thing(n, x, -u + (u ? (1 - ss(0, 1, p)) * -26 : 0), p, { sc, flip: f, seed: i + 1, ...s, run: (o.run || 0) * (.5 + (i * 37 % 10) / 12) }); });
    if (mud) P.lay(k.wall, { ...s, p: 3, fade: mud * .8, col: '#8f8880', col2: '#77706e', d: .55, seed: 21, wob: 10 });
  }
  newRoom(p, o = {}) { if (p <= 0) return; const P = this.P, k = this.k, q = (a, b) => cl((p - a) / (b - a)), X = this.win[0] + this.win[2] / 2;
    for (const [n, c, d] of [['floor', '#dcbd92', .62], ['floorB', '#cfa878', .66]]) P.lay(k[n], { p: q(0, .4), col: c, col2: '#d6b283', d, seed: 16, from: [1000, 60], wob: 3, calm: .4 });
    P.lay(k.sky, { p: q(.05, .4), col: '#6fa9d8', col2: '#f2cfae', grad: .9, d: .75, seed: 5, edge: .3 }); P.lay(k.m1, { p: q(.2, .55), col: '#7f95bd', col2: '#a99cc0', d: .95, seed: 3, body: .9 }); P.lay(k.snow, { p: q(.3, .6), col: '#eaf1f6', col2: '#d3e2ee', d: .5, seed: 2, body: 1 }); P.lay(k.m2, { p: q(.3, .62), col: '#5b7f86', col2: '#7f9f6e', d: 1, seed: 7, body: .9 }); P.lay(k.trees, { p: q(.4, .7), col: '#3f6b4f', col2: '#5f8a4a', d: 1, seed: 4, body: .85 });
    P.lay(k.frame, { p: q(.1, .5), col: '#cfd9de', col2: '#e6dcc8', d: .55, seed: 6, body: 1 }); P.lay(k.sun, { p: q(.5, .85), col: '#f7cf6a', col2: '#f5b95a', d: .42, seed: 8, edge: .3, wob: 9 });
    P.pencil(this.frameL, { p: q(.05, .4), w: 2.8 }); P.pencil(Ln(-3000, 2, 3000, 4, 4), { p: q(0, .3), w: 2.6 });
    const chairs = (a, f) => [-440, -150, 150, 440].forEach((x, i) => this.thing('chair', X + x, f ? 34 : -20, q(a + i * .03, a + .25 + i * .03), { sc: f ? 1.06 : .96, seed: 30 + i, body: .96 }));
    chairs(.42); for (const l of this.table) { const c = P.px; c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = q(.35, .5); c.fill(new Path2D(l)); c.restore(); P.pencil(l, { p: q(.35, .6), w: 3 }); } P.lay(k.table, { p: q(.4, .68), col: C.wood2, col2: C.brn, d: .95, seed: 12, body: .97 });
    P.lay(k.runner, { p: q(.5, .74), col: C.rose, col2: C.red, d: .9, body: .95, seed: 3 }); P.lay(k.bowl, { p: q(.56, .78), col: C.blue, col2: C.teal, d: 1, body: 1, seed: 4 }); P.lay(k.fruit, { p: q(.6, .8), col: C.ora, col2: C.yel, d: 1, body: .9, seed: 5 }); P.pencil(this.runner + this.bowl, { p: q(.5, .7) }); this.fruit.forEach((f) => P.pencil(f, { p: q(.55, .75) }));
    P.lay(k.pend, { p: q(.5, .76), col: C.teal, col2: C.grn, d: 1.05, body: .96, seed: 9 }); P.pencil(this.cord, { p: q(.4, .65), w: 2.4 }); this.lampL.forEach((l) => P.pencil(l, { p: q(.45, .7) }));
  }
  child(x, p, o = {}) { if (p <= 0) return; const P = this.P, k = this.k, sc = (o.inch || 33.9) * IN / 402, f = o.flip || 1, c = P.px; c.save(); c.translate(x, o.y || 0); c.scale(sc * f, sc); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = cl(p * 2); for (const d of [this.ch.hair, this.ch.dress, ...this.ch.face, ...this.ch.shoe]) c.fill(new Path2D(d)); c.restore(); const w = { x, y: o.y || 0, sc, flip: f, body: 1, wob: 3 }; P.lay(k.cFace, { ...w, p: cl(p * 1.4), col: C.skin, col2: '#b97a58', d: 1 }); P.lay(k.cShoe, { ...w, p: cl(p * 1.4 - .2), col: C.red, col2: C.brn, d: 1 }); P.lay(k.cDress, { ...w, p: cl(p * 1.5 - .25), col: o.dress || C.blue, col2: C.teal, d: 1.15, seed: 3 }); P.lay(k.cHair, { ...w, p: cl(p * 1.5 - .4), col: C.umb, col2: C.brn, d: 1.2, seed: 5 });
    for (const l of [this.ch.hair, this.ch.dress, ...this.ch.shoe]) P.pencil(l, { x, y: o.y || 0, sc, flip: f, p: cl(p * 1.6), w: 2.6 }); }
}
