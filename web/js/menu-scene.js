/* ISLE OF SECRETS · animated title-screen vista (procedural painting: sky, sun rays, sea, jungle island,
   waterfall, temple ruins, mist, framing palms, birds). Static layers are pre-rendered on resize. */
(() => {
'use strict';
const TAU = Math.PI * 2;
let cv, ctx, W = 0, H = 0, dpr = 1, raf = 0, t = 0, last = 0, base = null, L = {};
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296 };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c };

function cloudSprite(seed, w, h, tint) {
 const c = mk(w, h), g = c.getContext('2d'), r = mul(seed);
 for (let i = 0; i < 22; i++) {
  const x = w * (.15 + r() * .7), y = h * (.45 + r() * .3), rr = h * (.18 + r() * .25);
  const gr = g.createRadialGradient(x, y - rr * .3, 0, x, y, rr);
  gr.addColorStop(0, tint[0]); gr.addColorStop(.6, tint[1]); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
 }
 return c;
}

function layout() {
 const port = H > W * 1.05;
 L.hz = H * (port ? .5 : .56);                 // horizon
 L.sun = { x: W * (port ? .7 : .7), y: L.hz - H * (port ? .2 : .22) };
 L.iw = Math.min(W * (port ? 1.25 : .78), H * 1.6); L.ih = L.iw * (port ? .52 : .44);
 L.ix = W * (port ? .48 : .5); L.ib = L.hz + H * (port ? .1 : .085);
 L.fall = { x: L.ix - L.iw * .14, y0: L.ib - L.ih * .64, y1: L.ib - L.ih * .2, w: Math.max(6, L.iw * .016) };
 L.temple = { x: L.ix + L.iw * .21, y: L.ib - L.ih * .5 };
}

function paintStatic() {
 base = mk(W * dpr, H * dpr); const g = base.getContext('2d'); g.scale(dpr, dpr);
 const r = mul(7);
 // sky
 const sky = g.createLinearGradient(0, 0, 0, L.hz);
 sky.addColorStop(0, '#1d4f7a'); sky.addColorStop(.45, '#4f95b8'); sky.addColorStop(.8, '#f3c98d'); sky.addColorStop(1, '#ffe3b0');
 g.fillStyle = sky; g.fillRect(0, 0, W, L.hz + 2);
 // sun glow
 const sg = g.createRadialGradient(L.sun.x, L.sun.y, 0, L.sun.x, L.sun.y, H * .55);
 sg.addColorStop(0, 'rgba(255,247,214,1)'); sg.addColorStop(.06, 'rgba(255,236,170,.95)'); sg.addColorStop(.2, 'rgba(255,206,120,.35)'); sg.addColorStop(1, 'rgba(255,190,110,0)');
 g.fillStyle = sg; g.fillRect(0, 0, W, L.hz);
 // far islands in haze
 for (const [fx, fw, fh, a] of [[.12, .22, .05, .55], [.9, .18, .04, .5], [.34, .1, .025, .4]]) {
  g.fillStyle = `rgba(92,128,140,${a})`; g.beginPath(); const x0 = W * fx - W * fw / 2, x1 = W * fx + W * fw / 2;
  g.moveTo(x0, L.hz); for (let k = 0; k <= 20; k++) { const u = k / 20; g.lineTo(x0 + (x1 - x0) * u, L.hz - H * fh * Math.sin(u * Math.PI) * (.7 + .3 * Math.sin(u * 9 + fx * 10))) } g.closePath(); g.fill();
 }
 // ocean
 const sea = g.createLinearGradient(0, L.hz, 0, H);
 sea.addColorStop(0, '#5aa7b5'); sea.addColorStop(.18, '#1f8fa6'); sea.addColorStop(.6, '#13708e'); sea.addColorStop(1, '#0a4a66');
 g.fillStyle = sea; g.fillRect(0, L.hz, W, H - L.hz);
 // sun path on water
 const sp = g.createLinearGradient(0, L.hz, 0, H);
 sp.addColorStop(0, 'rgba(255,236,180,.55)'); sp.addColorStop(1, 'rgba(255,236,180,0)');
 g.fillStyle = sp; g.beginPath(); g.moveTo(L.sun.x - 18, L.hz); g.lineTo(L.sun.x + 18, L.hz); g.lineTo(L.sun.x + W * .16, H); g.lineTo(L.sun.x - W * .16, H); g.fill();
 paintIsland(g, r);
 // foreground sand bank (bottom-left) with grass
 const fy = H * .9;
 const sand = g.createLinearGradient(0, fy - H * .08, 0, H);
 sand.addColorStop(0, '#f6dfa6'); sand.addColorStop(1, '#c79a5a');
 g.fillStyle = 'rgba(160,240,230,.35)'; g.beginPath(); g.ellipse(W * .12, fy + H * .04, W * .36, H * .12, 0, 0, TAU); g.fill();
 g.fillStyle = sand; g.beginPath(); g.ellipse(W * .1, fy + H * .06, W * .32, H * .1, 0, 0, TAU); g.fill();
 g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(W * .06, fy, W * .2, H * .025, 0, 0, TAU); g.fill();
 for (let i = 0; i < 40; i++) { const x = r() * W * .38, y = fy - H * .01 + r() * H * .1; g.strokeStyle = r() < .5 ? '#3f7d2c' : '#6fae3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 10, x + 2 + r() * 8, y - 16 - r() * 10); g.stroke() }
}

function paintIsland(g, r) {
 const { ix, ib, iw, ih } = L;
 // shallow lagoon & reef
 const lg = g.createRadialGradient(ix, ib, iw * .2, ix, ib, iw * .62);
 lg.addColorStop(0, 'rgba(150,245,225,.85)'); lg.addColorStop(.7, 'rgba(70,210,205,.45)'); lg.addColorStop(1, 'rgba(70,210,205,0)');
 g.fillStyle = lg; g.beginPath(); g.ellipse(ix, ib + ih * .02, iw * .62, ih * .16, 0, 0, TAU); g.fill();
 // mountain silhouette
 const P = [[-.5, 0], [-.42, -.16], [-.34, -.3], [-.27, -.58], [-.22, -.72], [-.16, -.6], [-.1, -.7], [-.02, -.88], [.06, -1], [.12, -.9], [.18, -.74], [.26, -.56], [.34, -.4], [.42, -.22], [.5, 0]];
 const pts = P.map(([x, y]) => [ix + x * iw, ib - ih * .06 + y * ih]);
 const path = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath() };
 const rock = g.createLinearGradient(ix + iw * .3, ib - ih, ix - iw * .3, ib);
 rock.addColorStop(0, '#b9a57e'); rock.addColorStop(.5, '#7b6c55'); rock.addColorStop(1, '#3e372e');
 path(); g.fillStyle = rock; g.fill();
 g.save(); path(); g.clip();
 // sunlit facets (sun is to the right)
 for (let k = 1; k < pts.length - 1; k++) {
  const [x, y] = pts[k]; if (y > ib - ih * .45) continue;
  g.fillStyle = 'rgba(255,230,170,.22)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + iw * .07, y + ih * .32); g.lineTo(x + iw * .015, y + ih * .34); g.fill();
  g.fillStyle = 'rgba(20,16,12,.25)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - iw * .06, y + ih * .34); g.lineTo(x - iw * .01, y + ih * .36); g.fill();
 }
 // cliff behind the waterfall
 const f = L.fall; g.fillStyle = '#3a3329'; g.fillRect(f.x - f.w * 2.2, f.y0 - 6, f.w * 4.4, f.y1 - f.y0 + 10);
 g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(f.x - f.w * 2.2, f.y0 - 6, f.w * .8, f.y1 - f.y0 + 10);
 // jungle canopy: clustered, lobed tree crowns (flat painterly shading, no specular), painted back-to-front
 const N = Math.round(iw * 1.1), trees = [];
 const PAL = [['#2c6a32', '#4f9a3e', '#8cc65a'], ['#285f3a', '#3f8646', '#79b862'], ['#3a6e2a', '#5f9a35', '#a6cf5e'], ['#21543a', '#357a4c', '#6aaa6a'], ['#356628', '#548c32', '#94c050']];
 for (let i = 0; i < N; i++) {
  const u = r() * 2 - 1, x = ix + u * iw * .48, top = ib - ih * .06 - ih * (1 - Math.abs(u) * 1.05) * .9;
  const y = top + (ib - top) * Math.pow(r(), .7) + ih * .05;
  if (y < ib - ih * .78) continue;
  if (Math.abs(x - f.x) < f.w * 2.6 && y > f.y0 && y < f.y1 + 6) continue;
  trees.push({ x, y, rr: iw * (.016 + r() * .018) * (1 + (y - (ib - ih)) / ih * .5), p: PAL[(r() * PAL.length) | 0], seed: r() });
 }
 trees.sort((a, b) => a.y - b.y);
 const lobe = (x, y, rr, n, sd) => { g.beginPath(); for (let k = 0; k < n; k++) { const a = sd * 6 + k / n * TAU, d = rr * .5; g.moveTo(x + Math.cos(a) * d + rr * .55, y + Math.sin(a) * d * .7); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, rr * .55, 0, TAU) } g.arc(x, y, rr * .62, 0, TAU); g.fill() };
 for (const t of trees) {
  const depth = (t.y - (ib - ih)) / ih, n = 5 + ((t.seed * 3) | 0);
  g.fillStyle = 'rgba(10,30,16,.55)'; lobe(t.x + t.rr * .18, t.y + t.rr * .22, t.rr, n, t.seed);
  g.fillStyle = t.p[0]; lobe(t.x, t.y, t.rr, n, t.seed);
  g.fillStyle = t.p[1]; lobe(t.x - t.rr * .16, t.y - t.rr * .16, t.rr * .74, n, t.seed + .3);
  g.fillStyle = t.p[2]; g.globalAlpha = .8; lobe(t.x - t.rr * .3, t.y - t.rr * .32, t.rr * .36, 4, t.seed + .6); g.globalAlpha = 1;
  if (depth < .55) { g.fillStyle = `rgba(190,215,200,${(.55 - depth) * .5})`; lobe(t.x, t.y, t.rr * 1.02, n, t.seed) }
 }
 // temple ruins on the ridge
 const tp = L.temple, tw = iw * .085;
 for (let k = 0; k < 4; k++) {
  const w = tw * (1 - k * .2), y = tp.y - k * tw * .16;
  g.fillStyle = k % 2 ? '#a99a78' : '#bcae8a'; g.fillRect(tp.x - w / 2, y - tw * .16, w, tw * .16);
  g.fillStyle = 'rgba(40,30,20,.35)'; g.fillRect(tp.x + w / 2 - w * .18, y - tw * .16, w * .18, tw * .16);
  g.fillStyle = 'rgba(70,120,50,.55)'; g.fillRect(tp.x - w / 2, y - tw * .16, w * .3, tw * .05);
 }
 g.fillStyle = '#d8c79c'; g.fillRect(tp.x - tw * .12, tp.y - tw * .82, tw * .24, tw * .2);
 g.fillStyle = '#1e1810'; g.beginPath(); g.arc(tp.x, tp.y - tw * .66, tw * .05, Math.PI, 0); g.fillRect(tp.x - tw * .05, tp.y - tw * .66, tw * .1, tw * .05); g.fill();
 for (const s of [-1, 1]) { g.fillStyle = '#b5a782'; g.fillRect(tp.x + s * tw * .75 - tw * .04, tp.y - tw * .5, tw * .08, tw * .5); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(tp.x + s * tw * .75 + tw * .01, tp.y - tw * .5, tw * .03, tw * .5) }
 g.restore();
 // waterfall pool
 g.fillStyle = 'rgba(160,240,235,.8)'; g.beginPath(); g.ellipse(f.x, f.y1 + 4, f.w * 4, f.w * 1.2, 0, 0, TAU); g.fill();
 // beach crescent
 const bg = g.createLinearGradient(0, ib - ih * .08, 0, ib + ih * .08);
 bg.addColorStop(0, '#fff1c4'); bg.addColorStop(1, '#d9b072');
 g.fillStyle = bg; g.beginPath(); g.ellipse(ix + iw * .02, ib - ih * .015, iw * .5, ih * .065, 0, 0, Math.PI); g.lineTo(ix - iw * .48, ib - ih * .03); g.fill();
 // beach palms (small, static)
 for (let i = 0; i < 9; i++) {
  const x = ix - iw * .42 + i * iw * .1 + (r() - .5) * iw * .04, y = ib - ih * .03 + r() * ih * .03, hh = ih * (.12 + r() * .06), lean = (r() - .5) * hh * .5;
  g.strokeStyle = '#6b4a2b'; g.lineWidth = Math.max(2, iw * .004); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * .2, y - hh * .5, x + lean, y - hh); g.stroke();
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, L2 = hh * .45; g.strokeStyle = k % 2 ? '#2f7a35' : '#4c9a3c'; g.lineWidth = Math.max(2, iw * .005); g.beginPath(); g.moveTo(x + lean, y - hh); g.quadraticCurveTo(x + lean + Math.cos(a) * L2 * .6, y - hh - L2 * .3, x + lean + Math.cos(a) * L2, y - hh + Math.abs(Math.sin(a)) * L2 * .25 + L2 * .25); g.stroke() }
 }
 // rocks at both ends
 for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = ix + s * (iw * .47 + k * iw * .018), y = ib - ih * .01 + k * 3; const rg = g.createLinearGradient(x, y - 14, x, y + 6); rg.addColorStop(0, '#9a9488'); rg.addColorStop(1, '#4a463e'); g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, iw * .02 * (1 - k * .15), iw * .012, 0, Math.PI, 0); g.fill() }
}

function palm(x, y, h, sway, flip) {
 const lean = h * .28 * flip + sway * h * .04;
 ctx.lineCap = 'round';
 for (let k = 0; k < 14; k++) { // segmented trunk
  const u0 = k / 14, u1 = (k + 1) / 14;
  const px = (u) => x + lean * u * u, py = (u) => y - h * u;
  ctx.strokeStyle = k % 2 ? '#3d2716' : '#4f3420'; ctx.lineWidth = h * (.06 - u0 * .025);
  ctx.beginPath(); ctx.moveTo(px(u0), py(u0)); ctx.lineTo(px(u1), py(u1)); ctx.stroke();
 }
 const tx = x + lean, ty = y - h;
 for (let k = 0; k < 9; k++) {
  const a = -Math.PI / 2 + (k - 4) * .42 + Math.sin(t * 1.1 + k) * .03 + sway * .06, Lf = h * (.55 + (k % 3) * .06);
  const ex = tx + Math.cos(a) * Lf, ey = ty + Math.sin(a) * Lf * .55 + Lf * .55 * Math.abs(Math.cos(a));
  const cx = tx + Math.cos(a) * Lf * .5, cy = ty + Math.sin(a) * Lf * .5 - Lf * .1;
  ctx.fillStyle = '#123a1d'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(cx - 8, cy - 10, ex, ey); ctx.quadraticCurveTo(cx + 6, cy + 10, tx, ty); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(cx - 8, cy - 10, ex, ey); ctx.stroke();
  ctx.strokeStyle = '#0b2614'; ctx.lineWidth = 1.5;
  for (let s = 2; s < 12; s++) { const u = s / 12, qx = tx + (ex - tx) * u, qy = ty + (ey - ty) * u - Math.sin(u * Math.PI) * Lf * .15; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(qx + Math.cos(a + 1.4) * Lf * .12 * (1 - u), qy + Math.sin(a + 1.4) * Lf * .12 * (1 - u) + 6); ctx.stroke() }
 }
 ctx.fillStyle = '#3a2412'; for (const [dx, dy] of [[-6, 6], [5, 8], [0, 12]]) { ctx.beginPath(); ctx.arc(tx + dx * h / 260, ty + dy * h / 260, h * .025, 0, TAU); ctx.fill() }
}

const cam = { x: 0, y: 0 }, ptr = { x: 0, y: 0 };
function onPtr(e) { ptr.x = (e.clientX / innerWidth - .5) * -1.4; ptr.y = (e.clientY / innerHeight - .5) * -1.2 }
// a small sailing ship crossing the lagoon (with reflection and wake)
function ship() {
 const port = H > W * 1.05, s = Math.min(W, H) * (port ? .085 : .075), y0 = L.ib + (H - L.ib) * (port ? .42 : .3);
 const span = W + s * 6, x = ((t * W * .011 + W * .55) % span) - s * 3, y = y0 + Math.sin(t * 1.3) * s * .03, rk = Math.sin(t * 1.1) * .04;
 // wake
 for (let k = 1; k < 7; k++) { const a = (1 - k / 7) * .35; ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - s * .9 - k * s * .45, y + s * .08 + k * 1.5); ctx.quadraticCurveTo(x - s * .9 - k * s * .45 + s * .2, y + s * .02, x - s * .9 - k * s * .45 + s * .4, y + s * .08 + k * 1.5); ctx.stroke() }
 const draw = (refl) => {
  ctx.save(); ctx.translate(x, y); if (refl) { ctx.translate(0, s * .28); ctx.scale(1, -.55); ctx.translate(0, -s * .28); ctx.globalAlpha = .22 } ctx.rotate(rk);
  // hull
  const hg = ctx.createLinearGradient(0, -s * .05, 0, s * .32); hg.addColorStop(0, '#7a4a24'); hg.addColorStop(1, '#2e1a0c');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(-s * 1.05, -s * .06); ctx.lineTo(s * 1.2, -s * .1); ctx.quadraticCurveTo(s * .9, s * .3, s * .55, s * .3); ctx.lineTo(-s * .7, s * .3); ctx.quadraticCurveTo(-s * .95, s * .2, -s * 1.05, -s * .06); ctx.fill();
  ctx.fillStyle = '#e2b04a'; ctx.fillRect(-s * .95, -s * .02, s * 2, s * .035);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(-s * .55 + k * s * .32, s * .1, s * .03, 0, TAU); ctx.fill() }
  // masts and sails
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = Math.max(1.5, s * .035);
  for (const [mx, mh, sw] of [[-s * .3, s * 1.25, s * .62], [s * .45, s * 1.05, s * .5]]) {
   ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, -mh); ctx.stroke();
   const bil = Math.sin(t * 1.6 + mx) * s * .04;
   for (const [top, bot, w] of [[-mh * .95, -mh * .55, sw * .8], [-mh * .52, -mh * .1, sw]]) {
    const sg = ctx.createLinearGradient(mx - w / 2, 0, mx + w / 2, 0); sg.addColorStop(0, '#fff6e0'); sg.addColorStop(1, '#d9c69c');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(mx - w / 2, top); ctx.lineTo(mx + w / 2, top); ctx.quadraticCurveTo(mx + w / 2 + s * .12 + bil, (top + bot) / 2, mx + w / 2, bot); ctx.lineTo(mx - w / 2, bot); ctx.quadraticCurveTo(mx - w / 2 + s * .12 + bil, (top + bot) / 2, mx - w / 2, top); ctx.fill();
   }
  }
  ctx.fillStyle = '#d62828'; ctx.beginPath(); ctx.moveTo(-s * .3, -s * 1.25); ctx.lineTo(-s * .3 - s * .28, -s * 1.2 + Math.sin(t * 6) * s * .03); ctx.lineTo(-s * .3, -s * 1.13); ctx.fill();
  ctx.beginPath(); ctx.moveTo(s * 1.2, -s * .1); ctx.lineTo(s * .45, -s * 1.05); ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
 };
 draw(true); draw(false);
}

function frame(ts) {
 const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; t += dt;
 ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
 // parallax camera: slow drift + gentle follow of the pointer; world layer moves less than the foreground palms
 cam.x += ((Math.sin(t * .07) * .6 + ptr.x) * W * .012 - cam.x) * Math.min(1, dt * 2.5);
 cam.y += ((Math.cos(t * .05) * .4 + ptr.y) * H * .01 - cam.y) * Math.min(1, dt * 2.5);
 ctx.fillStyle = '#0b2a36'; ctx.fillRect(0, 0, W, H);
 ctx.save(); ctx.translate(W / 2 + cam.x, H / 2 + cam.y); ctx.scale(1.04, 1.04); ctx.translate(-W / 2, -H / 2);
 ctx.drawImage(base, 0, 0, W, H);
 // god rays
 ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(L.sun.x, L.sun.y);
 for (let k = 0; k < 10; k++) {
  const a = k / 10 * TAU + t * .02, w = .07 + (k % 3) * .03, al = .045 + .03 * Math.sin(t * .6 + k);
  ctx.fillStyle = `rgba(255,230,170,${al})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w) * W, Math.sin(a - w) * W); ctx.lineTo(Math.cos(a + w) * W, Math.sin(a + w) * W); ctx.fill();
 }
 ctx.restore();
 // clouds
 for (const c of L.clouds) { const x = ((c.x + t * c.v) % (W + c.w * 2)) - c.w; ctx.globalAlpha = c.a; ctx.drawImage(c.s, x, c.y, c.w, c.h) } ctx.globalAlpha = 1;
 // birds
 ctx.strokeStyle = 'rgba(30,40,50,.75)'; ctx.lineWidth = 1.6;
 for (let i = 0; i < 5; i++) { const x = ((t * (26 + i * 4) + i * 170) % (W + 200)) - 100, y = L.hz * (.25 + i * .07) + Math.sin(t * .8 + i) * 10, f = Math.sin(t * 7 + i * 2) * 4, s = 6 + i % 3 * 2; ctx.beginPath(); ctx.moveTo(x - s, y - f); ctx.quadraticCurveTo(x - s / 2, y - 3, x, y); ctx.quadraticCurveTo(x + s / 2, y - 3, x + s, y - f); ctx.stroke() }
 // waves + glitter
 for (let i = 0; i < 70; i++) {
  const row = (i * 0.618 % 1), y = L.hz + (H - L.hz) * Math.pow(row, 1.6) + 2, p = (t * .35 + i * .13) % 1, al = Math.sin(p * Math.PI);
  const x = ((i * 137.5) % W) + Math.sin(t * .3 + i) * 20, len = 8 + row * 60;
  if (y > L.ib - L.ih * .02 && y < L.ib + L.ih * .1 && Math.abs(x - L.ix) < L.iw * .55) continue;
  ctx.strokeStyle = `rgba(255,255,255,${al * (.18 + row * .2)})`; ctx.lineWidth = 1 + row * 1.5; ctx.beginPath(); ctx.moveTo(x - len, y); ctx.quadraticCurveTo(x, y - 2 - row * 3, x + len, y); ctx.stroke();
 }
 ctx.globalCompositeOperation = 'lighter';
 for (let i = 0; i < 46; i++) { const u = (i * .3819) % 1, y = L.hz + (H - L.hz) * Math.pow(u, 1.3), spread = 18 + (y - L.hz) * .3, x = L.sun.x + Math.sin(i * 12.9) * spread, tw = Math.max(0, Math.sin(t * 3 + i * 7.1)); if (tw < .6) continue; const s = (tw - .6) * 10 + (y - L.hz) * .01; ctx.fillStyle = `rgba(255,244,210,${tw * .9})`; ctx.fillRect(x - s, y - .6, s * 2, 1.2); ctx.fillRect(x - .6, y - s * .5, 1.2, s) }
 ctx.globalCompositeOperation = 'source-over';
 // shore foam
 ctx.strokeStyle = `rgba(255,255,255,${.5 + Math.sin(t * 1.4) * .2})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(L.ix + L.iw * .02, L.ib - L.ih * .015, L.iw * .5 + Math.sin(t * 1.4) * 3, L.ih * .068 + Math.sin(t * 1.4), 0, .05, Math.PI - .05); ctx.stroke();
 // waterfall
 const f = L.fall; const fg = ctx.createLinearGradient(0, f.y0, 0, f.y1); fg.addColorStop(0, 'rgba(200,245,255,.85)'); fg.addColorStop(1, 'rgba(255,255,255,.95)');
 ctx.fillStyle = fg; ctx.fillRect(f.x - f.w, f.y0, f.w * 2, f.y1 - f.y0);
 ctx.fillStyle = 'rgba(120,200,230,.6)'; for (let k = 0; k < 7; k++) { const y = f.y0 + ((t * 90 + k * 31) % (f.y1 - f.y0)); ctx.fillRect(f.x - f.w + (k % 3) * f.w * .6, y, f.w * .35, 9) }
 ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 6; k++) { const a = t * 2 + k; ctx.beginPath(); ctx.arc(f.x + Math.sin(a * 1.7) * f.w * 2.4, f.y1 + Math.cos(a) * 2, f.w * (.6 + (k % 3) * .3), 0, TAU); ctx.fill() }
 // temple glint
 const gl = Math.max(0, Math.sin(t * 1.3)); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(L.temple.x, L.temple.y - L.iw * .07, 0, L.temple.x, L.temple.y - L.iw * .07, 40); gr.addColorStop(0, `rgba(255,214,90,${.6 * gl})`); gr.addColorStop(1, 'rgba(255,214,90,0)'); ctx.fillStyle = gr; ctx.fillRect(L.temple.x - 40, L.temple.y - L.iw * .07 - 40, 80, 80); ctx.globalCompositeOperation = 'source-over';
 // mist bands
 for (const m of L.mist) { const x = ((m.x + t * m.v) % (W + m.w)) - m.w * .5; ctx.globalAlpha = m.a; ctx.drawImage(m.s, x, m.y, m.w, m.h) } ctx.globalAlpha = 1;
 ship();
 ctx.restore();
 // framing palms (foreground: twice the parallax)
 ctx.save(); ctx.translate(cam.x * 2.2, cam.y * 1.6);
 const sw = Math.sin(t * .9);
 const pt = H > W * 1.1, ph = pt ? Math.min(H * .5, W * 1.05) : H;
 palm(pt ? -W * .04 : W * .07, H * 1.02, ph * (pt ? .9 : .78), sw, 1);
 palm(pt ? W * 1.04 : W * .97, H * 1.03, ph * (pt ? .75 : .62), Math.sin(t * .8 + 1), -1);
 ctx.restore();
 // light motes
 ctx.globalCompositeOperation = 'lighter';
 for (let i = 0; i < 26; i++) { const x = (i * 97 + Math.sin(t * .3 + i) * 40) % W, y = H - ((t * (8 + i % 5 * 3) + i * 53) % H), a = .25 + .25 * Math.sin(t * 2 + i); ctx.fillStyle = `rgba(255,236,170,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.2 + i % 3 * .6, 0, TAU); ctx.fill() }
 ctx.globalCompositeOperation = 'source-over';
 // vignette
 ctx.drawImage(L.vig, 0, 0, W, H);
 raf = requestAnimationFrame(frame);
}

function resize() {
 const r = cv.getBoundingClientRect(); W = r.width || innerWidth; H = r.height || innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
 cv.width = W * dpr; cv.height = H * dpr; layout(); paintStatic();
 const c1 = cloudSprite(3, 420, 150, ['rgba(255,250,240,.95)', 'rgba(255,236,214,.6)']), c2 = cloudSprite(11, 360, 120, ['rgba(255,240,220,.9)', 'rgba(250,210,180,.5)']);
 L.clouds = [[0, .08, 1.1, 6, .9, c1], [W * .45, .16, .8, 4, .75, c2], [W * .8, .05, 1.3, 7, .85, c1], [W * .25, .26, .6, 3, .55, c2]].map(([x, y, s, v, a, sp]) => ({ x, y: L.hz * y, w: W * .32 * s, h: W * .32 * s * sp.height / sp.width, v, a, s: sp }));
 const ms = cloudSprite(21, 600, 120, ['rgba(255,255,255,.75)', 'rgba(255,255,255,.3)']);
 L.mist = [[0, L.ib - L.ih * .55, 1, 10, .35], [W * .5, L.ib - L.ih * .28, 1.3, 6, .3], [W * .2, L.hz - H * .02, 1.6, 4, .25]].map(([x, y, s, v, a]) => ({ x, y, w: W * .5 * s, h: W * .1 * s, v, a, s: ms }));
 L.vig = mk(W, H); const vg = L.vig.getContext('2d'), gr = vg.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .35, W / 2, H * .5, Math.max(W, H) * .8);
 gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(6,14,18,.75)'); vg.fillStyle = gr; vg.fillRect(0, 0, W, H);
}

window.MenuScene = {
 start(canvas) { cv = canvas; ctx = cv.getContext('2d'); resize(); addEventListener('resize', resize); addEventListener('pointermove', onPtr); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) },
 stop() { cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', resize); removeEventListener('pointermove', onPtr) },
};
})();
