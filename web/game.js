/* Secret Isles (เกาะลับสมบัติ) - island survival treasure hunt. Plain canvas, no dependencies. */
(() => {
'use strict';
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const R = (a, b) => a + Math.random() * (b - a);
let seed = 1337; const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------------- world ---------------- */
const WW = 6600, WH = 5000;
const ISL = [
 { n: 'เกาะบ้าน', x: 1350, y: 2600, r: 270, grass: '#5fa65a' },
 { n: 'เกาะมะพร้าว', x: 2300, y: 1550, r: 300, grass: '#6dbb5e' },
 { n: 'เกาะประภาคาร', x: 3450, y: 950, r: 240, grass: '#7aa860' },
 { n: 'เกาะหินโทเท็ม', x: 3600, y: 2650, r: 320, grass: '#5d9a52' },
 { n: 'อ่าวขวดข้อความ', x: 2300, y: 3800, r: 285, grass: '#6aae58' },
 { n: 'เกาะโซลานา', x: 4600, y: 3950, r: 225, grass: '#5b4fa0' },
 { n: 'เกาะต้องสาป', x: 5500, y: 1900, r: 330, grass: '#3c4a3a' },
 { n: 'เกาะสวรรค์', x: 1050, y: 900, r: 260, grass: '#7bd36e', kind: 'mirage' },
 { n: 'เกาะเต่ายักษ์', x: 4500, y: 2700, r: 150, grass: '#5e7a3a', kind: 'turtle', cx: 4500, cy: 2850, orb: 420 },
 { n: 'เกาะสมบัติ (?)', x: 700, y: 4300, r: 230, grass: '#6aae58', kind: 'fake' },
 { n: 'เกาะกะโหลกทอง', x: 5900, y: 4400, r: 210, grass: '#55704a', kind: 'fake' },
 { n: 'สันดอนทราย', x: 3000, y: 3150, r: 110, grass: '#d8c690', kind: 'sand' },
 { n: 'เกาะทองคำ', x: 6100, y: 650, r: 240, grass: '#d4b13a', kind: 'mirage' },
 { n: 'เกาะเรือแตก', x: 1200, y: 3550, r: 160, grass: '#6b8f4e', kind: 'wreck' },
];
ISL.forEach((is, i) => { is.i = i; is.p1 = sr() * TAU; is.p2 = sr() * TAU; is.p3 = sr() * TAU; });
const STORM = { x: ISL[6].x, y: ISL[6].y, r: 640 };
const rad = (is, a) => is.r * (1 + .11 * Math.sin(3 * a + is.p1) + .07 * Math.sin(5 * a + is.p2) + .04 * Math.sin(9 * a + is.p3));
function solid(is) { return !(is.kind === 'mirage' || (is.kind === 'sand' && S && S.day > .62 && S.day < .97) || (is.kind === 'turtle' && is.dive > .5)) }
function islandAt(x, y, pad = 0) {
 for (const is of ISL) { if (!solid(is)) continue; const dx = x - is.x, dy = y - is.y, d = Math.hypot(dx, dy); if (d < is.r * 1.3 + pad && d < rad(is, Math.atan2(dy, dx)) + pad) return is; }
 return null;
}
const onLand = (x, y) => !!islandAt(x, y);
function landPoint(is, k = .78) { for (let t = 0; t < 50; t++) { const a = sr() * TAU, d = Math.sqrt(sr()) * rad(is, a) * k; const x = is.x + Math.cos(a) * d, y = is.y + Math.sin(a) * d; if (!ents.some(e => Math.hypot(e.x - x, e.y - y) < 46)) return { x, y }; } return { x: is.x, y: is.y }; }
const shorePoint = (is, a) => { const d = rad(is, a) * .9; return { x: is.x + Math.cos(a) * d, y: is.y + Math.sin(a) * d }; };

/* ---------------- spots (treasures & quests) ---------------- */
const SPOTS = {
 1: { th: 'เข็มทิศเก่า', rar: 0, kind: 0 }, 2: { th: 'มงกุฎมะพร้าว', rar: 0, kind: 0 }, 3: { th: 'ไข่มุกลากูน', rar: 1, kind: 0 },
 4: { th: 'ตะเกียงผู้เฝ้าประภาคาร', rar: 1, kind: 1 }, 5: { th: 'ระฆังจมทะเล', rar: 1, kind: 0 }, 6: { th: 'ตราผนึกโทเท็ม', rar: 2, kind: 1 },
 7: { th: 'รูปเคารพหยก', rar: 2, kind: 0 }, 8: { th: 'จดหมายในขวด', rar: 1, kind: 1 }, 9: { th: 'หีบลับโจรสลัด', rar: 2, kind: 0 },
 10: { th: 'ปริซึมโซลานา', rar: 2, kind: 0, sol: 1 }, 11: { th: 'ตราผนึกกัปตันผี', rar: 2, kind: 1, ticket: 1 }, 12: { th: 'หัวใจแห่งหมู่เกาะ', rar: 3, kind: 2, ticket: 1 },
};
const RAR = ['ธรรมดา', 'หายาก', 'มหากาพย์', 'ตำนาน'], RARC = ['#e9d8a6', '#4cc9f0', '#c77dff', '#ffd60a'];

/* ---------------- entities ---------------- */
let ents = [];
function add(o) { ents.push(o); return o; }
function buildWorld() {
 ents = []; seed = 4242;
 ISL.forEach((is, i) => {
  const cursed = i === 6, sol = i === 5;
  if (is.kind === 'mirage' || is.kind === 'turtle') return;
  if (is.kind === 'sand') { add({ t: 'rock', ...landPoint(is, .4), hp: 6, cd: 0, isl: i, s: 1.2 }); return }
  const np = cursed ? 5 : sol ? 3 : is.kind ? 4 : 5 + Math.floor(sr() * 3);
  for (let k = 0; k < np; k++) add({ t: cursed ? 'deadtree' : 'palm', ...landPoint(is), hp: 3, cd: 0, isl: i });
  for (let k = 0; k < (cursed ? 5 : 2 + Math.floor(sr() * 2)); k++) add({ t: 'rock', ...landPoint(is), hp: 4, cd: 0, isl: i, s: R(.8, 1.3) });
  if (is.kind === 'fake') for (let k = 0; k < 3; k++) add({ t: 'xmark', fake: 1, ...landPoint(is, .7), vis: 1, spot: 0 });
  if (is.kind === 'wreck') { add({ t: 'wreck', x: is.x + 20, y: is.y + 10, cd: 0 }); add({ t: 'xmark', fake: 1, x: is.x - 70, y: is.y + 40, vis: 1, spot: 0 }) }
  if (!cursed) for (let k = 0; k < 2 + Math.floor(sr() * 2); k++) add({ t: 'bush', ...landPoint(is), cd: 0, isl: i });
  if ([1, 3, 4].includes(i)) add({ t: 'spring', ...landPoint(is, .5), isl: i });
 });
 // fixed specials
 add({ t: 'xmark', spot: 1, x: ISL[0].x + 90, y: ISL[0].y - 60, vis: 1 });
 add({ t: 'camp', x: ISL[0].x - 40, y: ISL[0].y + 40, perm: 1 });
 add({ t: 'wreck', ...shorePoint(ISL[0], 2.6), cd: 0, small: 1 });
 add({ t: 'spring', x: ISL[0].x + 150, y: ISL[0].y + 120, isl: 0 });
 add({ t: 'sign', x: ISL[0].x - 110, y: ISL[0].y - 20, txt: 'ป้ายไม้: "ขุดตรงกากบาทด้วยพลั่ว · เศษเหล็กหาได้จากซากเรือและลังที่ลอยในทะเล · ไม่ใช่ทุกเกาะที่เห็นจะมีอยู่จริง และไม่ใช่ทุกกากบาทที่มีสมบัติ..."' });
 add({ t: 'xmark', spot: 2, x: ISL[1].x - 60, y: ISL[1].y - 110, vis: 0 });
 add({ t: 'xmark', spot: 3, x: ISL[1].x + 150, y: ISL[1].y + 120, vis: 0, hint: 'ประกายระยิบระยับที่ชายหาด...' });
 add({ t: 'lighthouse', x: ISL[2].x + 20, y: ISL[2].y - 30, lit: 0 });
 add({ t: 'xmark', spot: 5, x: ISL[2].x - 150, y: ISL[2].y + 110, vis: 0, lock: 'light' });
 add({ t: 'hermit', x: ISL[3].x - 140, y: ISL[3].y - 120 });
 const TC = [['ไฟ', '#ff4d4d'], ['น้ำ', '#4cc9f0'], ['ใบไม้', '#6bd96b'], ['ทอง', '#ffd60a']];
 [[-90, 60], [90, 60], [-90, 180], [90, 180]].forEach(([dx, dy], k) => add({ t: 'totem', x: ISL[3].x + dx, y: ISL[3].y + dy - 60, k, name: TC[k][0], col: TC[k][1], on: 0 }));
 add({ t: 'xmark', spot: 7, x: ISL[3].x + 10, y: ISL[3].y + 30, vis: 0, lock: 'totem' });
 add({ t: 'bottle', k: 0, ...shorePoint(ISL[1], 2.2) });
 add({ t: 'bottle', k: 1, ...shorePoint(ISL[3], .4) });
 add({ t: 'bottle', k: 2, ...shorePoint(ISL[4], -1.2) });
 add({ t: 'xmark', spot: 9, x: ISL[4].x + 40, y: ISL[4].y + 150, vis: 0, lock: 'bottles' });
 add({ t: 'palm', x: ISL[4].x + 10, y: ISL[4].y + 170, hp: 3, cd: 0, isl: 4 }); add({ t: 'palm', x: ISL[4].x + 70, y: ISL[4].y + 170, hp: 3, cd: 0, isl: 4 });
 add({ t: 'shrine', x: ISL[5].x, y: ISL[5].y - 40 });
 add({ t: 'xmark', spot: 10, x: ISL[5].x, y: ISL[5].y + 40, vis: 1 });
 add({ t: 'skull', x: ISL[6].x + 120, y: ISL[6].y + 90 });
 add({ t: 'xmark', spot: 12, x: ISL[6].x + 120, y: ISL[6].y + 140, vis: 0, lock: 'captain' });
 add({ t: 'sign', x: ISL[6].x - 200, y: ISL[6].y + 60, txt: 'ป้ายผุพัง: "กัปตันผีออกมาเมื่อพระจันทร์ขึ้น... ใครชนะเขา จะได้แผนที่สู่หัวใจแห่งหมู่เกาะ"' });
 for (const i of [0, 1, 2, 3, 4]) for (let k = 0; k < 2; k++) add({ t: 'shellpile', ...shorePoint(ISL[i], sr() * TAU), cd: 0 });
 // wildlife
 [1, 3, 4, 2].forEach(i => { for (let k = 0; k < 3; k++) { const p = shorePoint(ISL[i], sr() * TAU); add({ t: 'crab', x: p.x, y: p.y, hx: p.x, hy: p.y, hp: 20, mhp: 20, dmg: 5, sp: 70, cd: 0 }); } });
 [3, 4, 6].forEach(i => { for (let k = 0; k < 2; k++) { const p = landPoint(ISL[i], .6); add({ t: 'snake', x: p.x, y: p.y, hx: p.x, hy: p.y, hp: 30, mhp: 30, dmg: 8, sp: 85, cd: 0 }); } });
}

/* ---------------- state ---------------- */
const S = {
 x: ISL[0].x - 10, y: ISL[0].y + 90, a: 0, hp: 100, food: 100, water: 100, inv: { wood: 0, stone: 0, fiber: 0, coconut: 0, berry: 0, rope: 0, scrap: 0, shell: 0 },
 tools: { spear: 0, shovel: 0, torch: 0, raft: 0 }, found: [], pending: [], claimed: [], bottles: [0, 0, 0], light: 0, totem: 0, captain: 0,
 camp: { x: ISL[0].x - 40, y: ISL[0].y + 70 }, camps: [], day: 0.18, playT: 0, deaths: 0,
 items: { bucket: 0, flashlight: 0, net: 0, flare: 0, medkit: 0, charm: 0 }, dayN: 1, seen: [], ending: '', salvaged: 0, rescued: 0, lastEvt: '', evNight: 0, fish: 0,
};
let chain = { ticket: false, solana: false, connected: false };
const FW = 66, FH = 50, fog = new Uint8Array(FW * FH); // map fog of war: 100x100 world cells
function revealFog() {
 const cx = Math.floor(S.x / 100), cy = Math.floor(S.y / 100); if (cx === revealFog.cx && cy === revealFog.cy) return; revealFog.cx = cx; revealFog.cy = cy;
 for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const x = cx + dx, y = cy + dy; if (dx * dx + dy * dy <= 36 && x >= 0 && y >= 0 && x < FW && y < FH) fog[y * FW + x] = 1 }
}
function save() { try { S.fog = Array.from(fog).join(''); localStorage.setItem('secretisles2', JSON.stringify(S)) } catch (e) { } }
function load() {
 try {
  const s = JSON.parse(localStorage.getItem('secretisles2')); if (!s) return;
  const num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
  S.x = clamp(num(s.x, S.x), 0, WW); S.y = clamp(num(s.y, S.y), 0, WH); S.hp = clamp(num(s.hp, 100), 1, 100);
  S.food = clamp(num(s.food, 100), 0, 100); S.water = clamp(num(s.water, 100), 0, 100);
  for (const k in S.inv) S.inv[k] = Math.max(0, Math.floor(num(s.inv && s.inv[k], 0)));
  for (const k in S.tools) S.tools[k] = s.tools && s.tools[k] ? 1 : 0;
  const ids = a => Array.isArray(a) ? a.filter(n => SPOTS[n]) : [];
  S.found = ids(s.found); S.pending = ids(s.pending); S.claimed = ids(s.claimed);
  S.bottles = Array.isArray(s.bottles) ? s.bottles.slice(0, 3).map(v => v ? 1 : 0) : [0, 0, 0];
  S.light = s.light ? 1 : 0; S.totem = s.totem ? 1 : 0; S.captain = s.captain ? 1 : 0;
  if (s.camp) S.camp = { x: clamp(num(s.camp.x, S.camp.x), 0, WW), y: clamp(num(s.camp.y, S.camp.y), 0, WH) };
  S.camps = Array.isArray(s.camps) ? s.camps.slice(0, 12).filter(c => c && isFinite(c.x) && isFinite(c.y)) : [];
  S.day = clamp(num(s.day, .2), 0, 1); S.playT = num(s.playT, 0); S.deaths = num(s.deaths, 0);
  for (const k in S.items) S.items[k] = clamp(Math.floor(num(s.items && s.items[k], 0)), 0, 9);
  S.dayN = clamp(Math.floor(num(s.dayN, 1)), 1, 9999); S.salvaged = s.salvaged ? 1 : 0; S.seen = Array.isArray(s.seen) ? s.seen.filter(x => typeof x === 'string').slice(0, 20) : []; S.ending = typeof s.ending === 'string' ? s.ending.slice(0, 10) : ''; S.rescued = num(s.rescued, 0); S.evNight = num(s.evNight, 0); S.fish = num(s.fish, 0); S.lastEvt = typeof s.lastEvt === 'string' ? s.lastEvt.slice(0, 10) : '';
  if (typeof s.fog === 'string' && s.fog.length === FW * FH) for (let i = 0; i < fog.length; i++) fog[i] = s.fog.charCodeAt(i) === 49 ? 1 : 0;
 } catch (e) { }
}

/* ---------------- audio ---------------- */
let AC = null, waves = null, muted = false;
function audio() {
 if (AC) return; try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
 const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
 const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = AC.createGain(); g.gain.value = .05;
 const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = .12; lg.gain.value = .035; l.connect(lg); lg.connect(g.gain); l.start();
 s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); waves = g;
}
function tone(f, d = .12, type = 'square', v = .08, slide = 0) {
 if (!AC || muted) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
 g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
const SFX = {
 pick: () => tone(660, .08, 'triangle', .07), chop: () => tone(160, .08, 'square', .06, -60), hit: () => tone(220, .1, 'sawtooth', .07, -120), hurt: () => tone(120, .2, 'sawtooth', .09, -50),
 craft: () => { tone(523, .1, 'triangle'); setTimeout(() => tone(784, .14, 'triangle'), 90) },
 treasure: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .22, 'triangle', .09), i * 110)),
 drink: () => tone(900, .15, 'sine', .06, -500), err: () => tone(140, .15, 'square', .05),
};

/* ---------------- input ---------------- */
const keys = {}; let joy = { x: 0, y: 0, on: false, id: null, ox: 0, oy: 0 };
addEventListener('keydown', e => {
 if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
 keys[e.code] = true; audio();
 if (!started) return;
 if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); act() }
 if (e.code === 'KeyM') toggleMute();
 if (window.UI) UI.key(e);
 if (/^Arrow/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false });
function toggleMute() { muted = !muted; if (waves) waves.gain.value = muted ? 0 : .05; try { localStorage.setItem('isles_mute', muted ? 1 : 0) } catch (e) { } }
try { muted = localStorage.getItem('isles_mute') === '1' } catch (e) { }
const stick = $('stick'), knob = $('knob');
stick.addEventListener('pointerdown', e => { audio(); joy.on = true; joy.id = e.pointerId; const r = stick.getBoundingClientRect(); joy.ox = r.left + r.width / 2; joy.oy = r.top + r.height / 2; stick.setPointerCapture(e.pointerId); mv(e) });
stick.addEventListener('pointermove', e => { if (joy.on && e.pointerId === joy.id) mv(e) });
const end = () => { joy.on = false; joy.x = joy.y = 0; knob.style.transform = 'translate(-50%,-50%)' };
stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
function mv(e) { let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const m = Math.hypot(dx, dy), lim = 46; if (m > lim) { dx *= lim / m; dy *= lim / m } joy.x = dx / lim; joy.y = dy / lim; knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))` }
$('bAct').addEventListener('pointerdown', e => { e.preventDefault(); audio(); act() });
$('bCraft').addEventListener('click', () => toggleCraft());
$('bBook') && $('bBook').addEventListener('click', () => { if (phase !== 'salvage' && started) journal() });

/* ---------------- UI helpers ---------------- */
let toasts = [];
function toast(t, c = '#fff') {
 toasts.push({ t, c, l: 4 }); if (toasts.length > 4) toasts.shift();
 const box = $('toasts'); if (!box) return; const d = document.createElement('div'); d.className = 'toast'; d.style.setProperty('--c', c); d.textContent = t; box.append(d);
 while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400) }, 3600);
}
let banner = null;
function big(t, s, c) {
 banner = { t, s, c, l: 3.2 }; const b = $('banner'); if (!b) return;
 b.querySelector('.bt').textContent = t; b.querySelector('.bs').textContent = s; b.style.setProperty('--c', c); b.hidden = false;
 b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout(big.tm); big.tm = setTimeout(() => { b.hidden = true }, 3300);
}
function dialog(title, html, btns) {
 paused = true; const o = $('ov');
 o.innerHTML = ''; const card = document.createElement('div'); card.className = 'card parch frame-corners';
 const h = document.createElement('h2'); h.textContent = title; card.append(h);
 const p = document.createElement('div'); p.className = 'dlgtxt'; p.innerHTML = html; card.append(p);
 const row = document.createElement('div'); row.className = 'row';
 btns.forEach((b, i) => { const x = document.createElement('button'); x.textContent = b.l; x.className = b.alt ? 'btn teal' : i === 0 ? 'btn gold' : 'btn'; x.disabled = !!b.dis; x.onclick = () => { o.hidden = true; paused = false; if (window.UI) UI.dialogClosed(); if (b.f) b.f() }; row.append(x) });
 card.append(row); o.append(card); o.hidden = false; o.classList.remove('in'); void o.offsetWidth; o.classList.add('in');
 const f = o.querySelector('button:not([disabled])'); if (f) f.focus();
}

/* ---------------- crafting ---------------- */
const MAT = { wood: '🪵', stone: '🪨', fiber: '🌿', rope: '🪢', scrap: '🔩', shell: '🐚', coconut: '🥥' };
const RECIPES = [
 { id: 'rope', n: '🪢 เชือก', need: { fiber: 3 }, d: 'วัตถุดิบขั้นกลาง ใช้ในเกือบทุกสูตร', mat: 1 },
 { id: 'shovel', n: '⛏ พลั่ว', need: { wood: 2, stone: 2, scrap: 1, rope: 1 }, d: 'ใช้ขุดสมบัติตรงกากบาท' },
 { id: 'spear', n: '🔱 หอก', need: { wood: 3, stone: 2, rope: 1 }, d: 'โจมตีแรงขึ้น ระยะไกลขึ้น ตัดไม้ได้ 2 เท่า' },
 { id: 'torch', n: '🔥 คบเพลิง', need: { wood: 2, rope: 1, coconut: 2 }, d: 'น้ำมันมะพร้าวให้แสงทั้งคืน · ใช้จุดประภาคาร' },
 { id: 'raft', n: '🛶 แพไม้ไผ่', need: { wood: 10, rope: 4, scrap: 2 }, d: 'ฝ่าพายุไปเกาะต้องสาปได้ และพายเร็วขึ้น' },
 { id: 'camp', n: '🏕 กองไฟ', need: { wood: 3, stone: 2 }, d: 'วางบนพื้น · เป็นจุดเกิดใหม่และเซฟเกม' },
 { id: 'charm', n: '🧿 เครื่องรางเปลือกหอย', need: { shell: 3, rope: 1 }, d: 'ใช้รับมือเรือผีตอนกลางคืน', item: 1 },
];
const canMake = r => Object.entries(r.need).every(([k, v]) => (S.inv[k] || 0) >= v);
function toggleCraft() { if (window.UI) UI.toggle('bag', 'craft') }
function craft(r) {
 for (const [k, v] of Object.entries(r.need)) S.inv[k] -= v;
 if (r.id === 'camp') { if (!onLand(S.x, S.y)) { for (const [k, v] of Object.entries(r.need)) S.inv[k] += v; toast('วางกองไฟได้บนบกเท่านั้น', '#ff8a80'); return } const c = { x: S.x, y: S.y + 20 }; S.camps.push(c); if (S.camps.length > 12) S.camps.shift(); S.camp = { x: S.x, y: S.y }; toast('🏕 จุดกองไฟแล้ว · บันทึกเกม และเกิดใหม่ที่นี่', '#ffb347') }
 else if (r.mat) { S.inv[r.id] = (S.inv[r.id] || 0) + 1; toast('ได้ ' + r.n + ' 1 เส้น', '#9cff8a') }
 else if (r.item) { S.items[r.id] = (S.items[r.id] || 0) + 1; toast('สร้าง ' + r.n + ' สำเร็จ!', '#9cff8a') }
 else { S.tools[r.id] = 1; toast('สร้าง ' + r.n + ' สำเร็จ!', '#9cff8a') }
 SFX.craft(); save();
}

/* ---------------- interactions ---------------- */
let attackCD = 0, swing = 0, near = null;
function nearest() {
 let best = null, bd = 64;
 for (const e of ents) {
  if (e.dead || e.t === 'crab' || e.t === 'snake' || e.t === 'ghost' || e.t === 'captain') continue;
  if (e.t === 'xmark' && !xVisible(e)) continue;
  if (e.t === 'bottle' && S.bottles[e.k]) continue;
  const d = Math.hypot(e.x - S.x, e.y - S.y), r = e.t === 'lighthouse' ? 90 : e.t === 'shrine' ? 80 : 60;
  if (d < r && d < bd + (r - 60)) { best = e; bd = d }
 }
 for (const c of S.camps) if (Math.hypot(c.x - S.x, c.y - S.y) < 50) return { t: 'camp', x: c.x, y: c.y };
 return best;
}
function xVisible(e) {
 if (e.fake) return !e.dead;
 if (S.found.includes(e.spot)) return false;
 if (e.vis) return true;
 if (e.lock === 'light') return !!S.light; if (e.lock === 'totem') return !!S.totem; if (e.lock === 'bottles') return S.bottles.every(Boolean); if (e.lock === 'captain') return !!S.captain;
 return Math.hypot(e.x - S.x, e.y - S.y) < 90; // hidden sparkle
}
const PROMPT = { wreck: 'ค้นซากเรือ', shellpile: 'เก็บเปลือกหอย', debris: 'เก็บของลอยน้ำ', palm: 'ตัดไม้ / เขย่ามะพร้าว', deadtree: 'ตัดไม้', rock: 'ทุบหิน', bush: 'เก็บเส้นใยและเบอร์รี่', spring: 'ดื่มน้ำ', xmark: 'ขุดสมบัติ', camp: 'พักที่กองไฟ (เซฟ)', sign: 'อ่านป้าย', lighthouse: 'จุดประภาคาร', hermit: 'คุยกับฤาษี', totem: 'เหยียบหินโทเท็ม', bottle: 'เก็บขวด', shrine: 'สำรวจศาลโซลานา', skull: 'สำรวจหินกะโหลก' };
function act() {
 if (paused || dead) return;
 if (phase === 'salvage') return salvageAct();
 // attack first if an enemy is close
 const foe = ents.find(e => !e.dead && (e.t === 'crab' || e.t === 'snake' || e.t === 'ghost' || e.t === 'captain') && Math.hypot(e.x - S.x, e.y - S.y) < (S.tools.spear ? 78 : 56));
 const e = nearest();
 if (foe && (!e || Math.hypot(foe.x - S.x, foe.y - S.y) < Math.hypot(e.x - S.x, e.y - S.y))) return attack(foe);
 if (!e) { if (boat) return fishAct(); if (attackCD <= 0) { swing = .2; attackCD = .3 } return }
 const tA = { palm: chop, deadtree: chop, rock: mine, bush: forage, spring: drink, xmark: dig, camp: sleepNight, wreck: scavenge, debris: grabDebris, shellpile: e => { if (e.cd > 0) return toast('ยังไม่มีเปลือกหอยใหม่', '#ccc'); S.inv.shell++; e.cd = 120; SFX.pick(); toast('🐚 +เปลือกหอย', '#ffd6e0') }, sign: e => dialog('📜 ป้าย', esc(e.txt), [{ l: 'ตกลง' }]), lighthouse, hermit, totem: stepTotem, bottle: getBottle, shrine, skull };
 (tA[e.t] || (() => { }))(e);
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function chop(e) { if (e.cd > 0) return toast('ต้นไม้ยังไม่ฟื้น รอสักพัก', '#ccc'); swing = .2; SFX.chop(); S.inv.wood += S.tools.spear ? 2 : 1; if (e.t === 'palm' && Math.random() < .3) { S.inv.coconut++; toast('🥥 ได้มะพร้าว! (กินอัตโนมัติเมื่อหิว)', '#ffe0a0') } e.hp--; if (e.hp <= 0) { e.hp = 2; e.cd = 90 } fx(e.x, e.y - 30, '#a0703c'); toast('🪵 +ไม้', '#e9c46a') }
function mine(e) { if (e.cd > 0) return toast('หินหมดแล้ว รอสักพัก', '#ccc'); swing = .2; SFX.hit(); S.inv.stone++; if (Math.random() < .12) { S.inv.scrap++; toast('🔩 เจอเศษเหล็กในซอกหิน!', '#c0c0c0') } e.hp--; if (e.hp <= 0) { e.hp = 3; e.cd = 100 } fx(e.x, e.y, '#aaa'); toast('🪨 +หิน', '#ddd') }
function forage(e) { if (e.cd > 0) return toast('พุ่มไม้ยังโตไม่เต็มที่', '#ccc'); SFX.pick(); S.inv.fiber += 1 + (Math.random() < .4 ? 1 : 0); const b = Math.random() < .5; if (b) S.inv.berry++; e.cd = 60; toast('🌿 +เส้นใย' + (b ? ' · 🫐 +เบอร์รี่' : ''), '#9cff8a') }
function drink() { SFX.drink(); S.water = 100; toast('💧 ดื่มน้ำจนชุ่มคอ', '#7fdbff') }
function rest(c) { S.camp = { x: c.x, y: c.y }; S.hp = Math.min(100, S.hp + 35); save(); SFX.craft(); toast('🏕 พักผ่อนแล้ว · บันทึกเกมเรียบร้อย', '#ffb347') }
function dig(e) {
 if (!S.tools.shovel) { SFX.err(); return toast('ต้องมี ⛏ พลั่ว ก่อน (ไม้ 2 หิน 2 เศษเหล็ก 1 เชือก 1)', '#ff8a80') }
 swing = .3; SFX.chop(); fx(e.x, e.y, '#c9a26b');
 if (e.fake) { e.dead = true; return setTimeout(() => trap(e), 250) }
 setTimeout(() => findSpot(e.spot), 250);
}
function trap(e) {
 const r = Math.random(); shake = .35;
 if (r < .22) { for (let k = 0; k < 4; k++) add({ t: 'crab', x: e.x + R(-40, 40), y: e.y + R(-40, 40), hx: e.x, hy: e.y, hp: 20, mhp: 20, dmg: 6, sp: 80, cd: .5, respawn: false }); dialog('🦀 กับดัก!', 'หีบว่างเปล่า... มีแต่รังปูยักษ์ที่โกรธจัด!', [{ l: 'สู้!' }]) }
 else if (r < .4) { S.hp -= 25; SFX.hurt(); dialog('💥 กับดักระเบิด!', 'โจรสลัดฝังดินปืนไว้ใต้กากบาท (เลือด -25)', [{ l: 'โอ๊ย' }]); if (S.hp <= 0) die() }
 else if (r < .55) { const p = landPoint(islandAt(e.x, e.y) || ISL[0], .5); add({ t: 'snake', x: e.x + 30, y: e.y, hx: p.x, hy: p.y, hp: 40, mhp: 40, dmg: 10, sp: 95, cd: .4, respawn: false }); dialog('🐍 งูพิษ!', 'มีงูขดอยู่ในหลุม!', [{ l: 'สู้!' }]) }
 else if (r < .7) { S.food = Math.max(0, S.food - 30); S.water = Math.max(0, S.water - 30); dialog('☠️ คำสาป', 'หีบมีโน้ตเขียนว่า "ฮ่าๆ โดนหลอก" แล้วกลิ่นเหม็นก็ลอยออกมา (หิว -30 · น้ำ -30)', [{ l: 'ให้ตายสิ' }]) }
 else { const n = 1 + Math.floor(Math.random() * 2); S.inv.scrap += n; S.inv.shell += 1; dialog('📦 หีบเก่า', `ไม่ใช่สมบัติ แต่มีของใช้ได้: 🔩 เศษเหล็ก ${n} · 🐚 เปลือกหอย 1`, [{ l: 'ดีกว่าไม่มี' }]) }
 save();
}
function scavenge(e) {
 if (e.cd > 0) return toast('ซากเรือถูกค้นหมดแล้ว รอคลื่นซัดของมาใหม่', '#ccc');
 SFX.chop(); swing = .3; const n = e.small ? 1 : 2; S.inv.scrap += n; if (!e.small) S.inv.rope += 1; e.cd = e.small ? 150 : 120; fx(e.x, e.y, '#9a8c7a');
 toast(`🔩 ค้นซากเรือ: เศษเหล็ก +${n}` + (e.small ? '' : ' · 🪢 เชือก +1'), '#c0c0c0');
}
function grabDebris(e) {
 e.dead = true; SFX.pick(); const loot = [['wood', 2], ['scrap', 1], ['rope', 1], ['shell', 1], ['coconut', 1]][Math.floor(Math.random() * 5)];
 S.inv[loot[0]] += loot[1]; toast(`📦 เก็บของลอยน้ำ: ${MAT[loot[0]]} +${loot[1]}`, '#bde0fe');
}
function lighthouse(e) {
 if (S.light) return toast('ประภาคารส่องแสงนำทางอยู่แล้ว', '#ffe14d');
 if (!S.tools.torch) return dialog('🗼 ประภาคารร้าง', 'ตะเกียงบนยอดดับมานานหลายปี บันทึกของผู้เฝ้าเขียนว่า <i>"ใครจุดไฟได้อีกครั้ง แสงจะชี้ไปยังระฆังที่จมอยู่"</i><br><br>ต้องมี 🔥 คบเพลิง', [{ l: 'ไว้ก่อน' }]);
 S.light = 1; e.lit = 1; save(); findSpot(4); toast('แสงประภาคารชี้ไปทางชายหาดตะวันตกเฉียงใต้ของเกาะ...', '#ffe14d');
}
function hermit() {
 const msg = S.totem ? 'ตราผนึกถูกปลดแล้ว รูปเคารพหยกรอเจ้าอยู่ใต้ดินกลางวงหิน' :
  'ดวงตาเจ้าเหมือนใครบางคนที่ข้าเคยรู้จัก... ถ้าอยากรู้ความจริง จงเหยียบหินโทเท็มทั้งสี่ให้ถูกลำดับ:<br><br><b>"เริ่มที่ไฟ จบที่น้ำ<br>ใบไม้ไม่เคยเดินตามหลังทอง"</b><br><br>เหยียบผิด หินจะดับทั้งหมด ต้องเริ่มใหม่';
 dialog('🧙 ฤาษีเกาะหิน', msg, [{ l: 'เข้าใจแล้ว' }]);
}
const TOTEM_ORDER = [0, 2, 3, 1];
let totemStep = 0;
function stepTotem(e) {
 if (S.totem) return toast('หินโทเท็มสว่างอยู่แล้ว', '#9cff8a');
 if (e.on) return;
 if (TOTEM_ORDER[totemStep] === e.k) { e.on = 1; totemStep++; tone(400 + totemStep * 120, .2, 'sine', .08); toast('หิน' + e.name + ' เรืองแสง!', e.col); if (totemStep === 4) { S.totem = 1; save(); findSpot(6) } }
 else { ents.forEach(t => { if (t.t === 'totem') t.on = 0 }); totemStep = 0; SFX.err(); shake = .3; toast('ผิดลำดับ! หินทั้งหมดดับลง', '#ff8a80') }
}
const LETTERS = ['"...สมบัติของข้าซ่อนอยู่ที่อ่าวขวดข้อความ..."', '"...ใต้ต้นปาล์มคู่ทางทิศใต้ของเกาะ..."', '"...ขุดลงไปตรงกลางระหว่างปาล์มทั้งสอง — กัปตันเรือหางแดง"'];
function getBottle(e) {
 S.bottles[e.k] = 1; SFX.pick(); const n = S.bottles.filter(Boolean).length;
 dialog(`🍾 ขวดข้อความ ${n}/3`, 'กระดาษเปียกน้ำเขียนว่า<br><i>' + LETTERS[e.k] + '</i>', [{ l: 'เก็บไว้' }]);
 if (n === 3) { findSpot(8); toast('จดหมายครบ 3 ฉบับ! ไปที่อ่าวขวดข้อความ', '#ffe14d') }
 save();
}
function shrine() {
 dialog('◎ ศาลโซลานา', 'แท่นหินสลักสัญลักษณ์สีม่วง-เขียว มีคำจารึกว่า<br><i>"สมบัติของที่นี่เป็นของผู้ที่เชื่อมสองโลกเข้าด้วยกัน"</i><br><br>ขุดหาปริซึมได้เลย แต่ตอนบันทึกขึ้นเชน ต้อง <b>เชื่อมกระเป๋า Phantom</b> ไว้ก่อน (แผง KUB Chain · ปุ่มโซ่)' + (chain.solana ? '<br><br>✅ คุณเชื่อม Solana แล้ว' : ''), [{ l: 'ตกลง' }]);
}
function skull() { dialog('💀 หินกะโหลก', S.captain ? 'แผนที่ของกัปตันผีชี้ลงใต้หินกะโหลก ขุดได้เลย!' : 'หินรูปหัวกะโหลกจ้องมองทะเล... บางอย่างถูกซ่อนไว้ แต่ต้องปราบกัปตันผีให้ได้ก่อน (เขาออกมาตอนกลางคืน)', [{ l: 'ตกลง' }]) }

function findSpot(id) {
 if (S.found.includes(id)) return;
 const sp = SPOTS[id]; S.found.push(id); S.pending.push(id); save(); SFX.treasure(); shake = .25;
 if (window.UI) UI.treasure(id); else big((sp.kind === 1 ? 'ภารกิจลับสำเร็จ: ' : 'พบสมบัติ: ') + sp.th, RAR[sp.rar], RARC[sp.rar]);
 for (let i = 0; i < 30; i++) parts.push({ x: S.x, y: S.y, vx: R(-160, 160), vy: R(-260, -60), l: 1.2, c: RARC[sp.rar], s: R(2, 5) });
 window.dispatchEvent(new Event('isles:pending'));
 story('s' + id);
 if (id === 12) setTimeout(heartEnding, 2500);
 if (false) setTimeout(() => dialog('👑 ผู้พิชิตหมู่เกาะ', `คุณพบ <b>หัวใจแห่งหมู่เกาะ</b> ในวันที่ ${S.dayN}!<br>สมบัติ ${S.found.length}/12 ชิ้น<br><br>ฉากจบ: <b>"ราชาแห่งทะเลลึก"</b><br><small>บันทึกขึ้นเชนเป็นคนแรก แล้วรับ 80% ของกองสมบัติ USDT!</small>`, [{ l: 'สำรวจต่อ' }]), 2500);
}

/* ---------------- combat ---------------- */
let shake = 0, parts = [];
function fx(x, y, c) { for (let i = 0; i < 8; i++) parts.push({ x, y, vx: R(-90, 90), vy: R(-140, -20), l: .5, c, s: R(2, 4) }) }
function attack(foe) {
 if (attackCD > 0) return; attackCD = S.tools.spear ? .35 : .45; swing = .2; SFX.hit();
 const dmg = S.tools.spear ? 22 : 9; foe.hp -= dmg; foe.hurt = .2; fx(foe.x, foe.y, '#fff');
 const a = Math.atan2(foe.y - S.y, foe.x - S.x); foe.x += Math.cos(a) * 18; foe.y += Math.sin(a) * 18;
 if (foe.hp <= 0) {
  foe.dead = true;
  if (foe.t === 'crab') { S.inv.coconut++; toast('🦀 ปราบปูได้! ได้เนื้อปู (นับเป็นอาหาร)', '#ffb4a2') }
  if (foe.t === 'snake') toast('🐍 ปราบงูได้!', '#9cff8a');
  if (foe.t === 'captain') { S.captain = 1; save(); findSpot(11); toast('กัปตันผีทิ้งแผนที่ไว้: "หัวใจซ่อนอยู่ใต้หินกะโหลก"', '#ffe14d') }
  if (foe.respawn !== false && foe.t !== 'captain' && foe.t !== 'ghost') setTimeout(() => { foe.dead = false; foe.hp = foe.mhp; foe.x = foe.hx; foe.y = foe.hy }, 60000);
 }
}
function hurtPlayer(d) { if (dead) return; S.hp -= d; hurtT = .3; shake = Math.max(shake, .15); SFX.hurt(); if (S.hp <= 0) die() }
let hurtT = 0, dead = false;
function die() {
 dead = true; S.deaths++; const at = { x: S.x, y: S.y };
 const web3 = window.ISLES_WEB3;
 dialog('🐟 หลับใหลกับเหล่าปลา', `คุณรอดมาได้ ${S.dayN} วัน... ทะเลกลืนกินนักสำรวจอีกคน<br><br>`+'• เกิดใหม่ที่กองไฟล่าสุด: <b>เสียวัตถุดิบทั้งหมด</b> (สมบัติไม่หาย)<br>• ชุบชีวิตด้วย <b>0.05 USDT</b> บน KUB: ฟื้นตรงนี้ ของอยู่ครบ (เงินเข้ากองสมบัติ)', [
  { l: '🏕 เกิดใหม่ที่กองไฟ', f: () => { for (const k in S.inv) S.inv[k] = 0; respawn(S.camp) } },
  { l: '💎 ชุบชีวิต 0.05 USDT', dis: !(web3 && web3.ready()), f: async () => { try { await web3.revive(); respawn(at); toast('💎 ชุบชีวิตบนเชนสำเร็จ!', '#c77dff') } catch (e) { toast('ชุบชีวิตไม่สำเร็จ: ' + (e.short || e.message || e), '#ff8a80'); for (const k in S.inv) S.inv[k] = 0; respawn(S.camp) } } },
 ]);
}
function respawn(p) { dead = false; S.x = p.x; S.y = p.y; S.hp = 100; S.food = Math.max(S.food, 60); S.water = Math.max(S.water, 60); ents.forEach(e => { if ((e.t === 'crab' || e.t === 'snake') && Math.hypot(e.x - S.x, e.y - S.y) < 200) { e.x = e.hx; e.y = e.hy } }); save() }

/* ---------------- story: "ทะเลของปู่" ---------------- */
const STORY = {
 intro: ['📜 ทะเลของปู่', 'สี่สิบปีก่อน <b>กัปตันเรือง "หางแดง"</b> ปู่ของคุณ ออกเรือไปตามหาตำนาน <b>หัวใจแห่งหมู่เกาะ</b> แล้วไม่เคยกลับมาอีกเลย<br><br>คืนนี้ คุณนั่งเรือสินค้า "ดาวทะเล" ผ่านน่านน้ำเดียวกัน ในมือกำสมุดบันทึกขาดวิ่นของปู่ไว้แน่น<br><br><i>"ถ้าวันหนึ่งหลานได้ยินเสียงเพลงจากใต้ทะเล... จงอย่าฟัง"</i><br><br>แล้วฟ้าก็ผ่าลงกลางเสากระโดง...'],
 wake: ['📖 บทที่ 1 · ผู้รอดชีวิต', 'คุณลืมตาบนเกาะร้าง เรือ "ดาวทะเล" หายไปกับคลื่นแล้ว<br>สมุดบันทึกของปู่ยังอยู่ หน้าแรกเขียนว่า<br><br><i>"ข้าฝังเข็มทิศไว้ที่เกาะแรกที่ข้ามาถึง ใครได้มันไป จะไม่มีวันหลงทาง"</i><br><br>🎯 หาเศษเหล็กจากซากเรือบนชายหาด คราฟพลั่ว แล้วขุดกากบาท'],
 s1: ['📖 บทที่ 2 · แสงนำทาง', 'เข็มทิศของปู่! เข็มไม่ได้ชี้ไปทางเหนือ... มันชี้ไปทาง <b>ประภาคารร้าง</b> ทางตะวันออกเฉียงเหนือ<br><br>ในกล่องมีกระดาษพับไว้ <i>"เพื่อนเก่าของข้า ผู้เฝ้าประภาคาร จะรู้ว่าต้องทำอะไรต่อ"</i><br><br>🎯 ทำคบเพลิงจากน้ำมันมะพร้าว แล้วไปจุดประภาคาร'],
 s4: ['📖 บทที่ 3 · คำสารภาพของผู้เฝ้า', 'ในห้องตะเกียง มีจดหมายเปื้อนเกลือจากผู้เฝ้าประภาคาร<br><br><i>"เรืองเอ๋ย ข้าเตือนแล้ว... หัวใจแห่งหมู่เกาะไม่ใช่สมบัติ มันคือตราผนึก ตั้งแต่เจ้าขโมยมันไป พายุก็ไม่เคยหยุดอีกเลย ไปถามฤาษีที่เกาะหินเถิด"</i><br><br>🎯 ไปหาฤาษีบนเกาะหินโทเท็ม'],
 s6: ['📖 บทที่ 4 · ความจริงจากฤาษี', 'ฤาษีมองหน้าคุณนานผิดปกติ<br><br><i>"ดวงตาเหมือนเรืองไม่มีผิด... ปู่เจ้าไม่ได้ตาย เขาถูกสาปให้เฝ้าหัวใจแห่งหมู่เกาะ กลายเป็นกัปตันผีบนเกาะต้องสาป ก่อนจะถูกสาป เขาโยนจดหมายลงทะเลไว้สามขวด... เพื่อคนที่จะมาปลดปล่อยเขา"</i><br><br>🎯 ตามหาขวดข้อความของปู่ 3 ขวดตามชายหาด'],
 s8: ['📖 บทที่ 5 · จดหมายของปู่', 'ลายมือในจดหมายทั้งสามคือลายมือเดียวกับในสมุด<br><br><i>"หลานรัก ข้าซ่อนของที่จำเป็นไว้ในหีบใต้ปาล์มคู่ อย่าเชื่อเกาะที่สวยเกินจริง และอย่าขุดทุกกากบาทที่เห็น... ทะเลนี้ชอบหลอกคน"</i><br><br>🎯 ขุดหีบของปู่ที่อ่าวขวดข้อความ'],
 s9: ['📖 บทที่ 6 · หีบของกัปตัน', 'ในหีบมีแผนที่พายุ และบันทึกหน้าสุดท้าย<br><br><i>"พายุรอบเกาะต้องสาปจะยอมให้ผ่านเฉพาะเรือที่แข็งแรง และคนที่จ่ายค่าผ่านทางให้ทะเล เมื่อพระจันทร์ขึ้น ข้าจะออกมา... ถ้าข้าทำร้ายหลาน จงอย่าลังเล"</i><br><br>🎯 สร้างแพ ซื้อตั๋วข้ามพายุ แล้วไปเกาะต้องสาปตอนกลางคืน'],
 s11: ['📖 บทที่ 7 · กัปตันหางแดง', 'กัปตันผีทรุดลง หมวกหล่นไปบนพื้นทราย ใต้หมวกคือใบหน้าของชายชราที่คุณเคยเห็นแค่ในรูปถ่าย<br><br><i>"...หลานข้า โตขนาดนี้แล้วหรือ หัวใจอยู่ใต้หินกะโหลก เอามันไปเสีย แล้วตัดสินใจเองว่าจะทำอย่างไรกับมัน"</i><br><br>🎯 ขุดหัวใจแห่งหมู่เกาะใต้หินกะโหลก'],
 s10: ['📖 บันทึกนอกเรื่อง · สองโลก', 'ปริซึมสะท้อนแสงเป็นสองสี ม่วงกับเขียว<br><i>"ปู่เคยเล่าว่ามีทะเลอีกฟากหนึ่ง ที่ดวงดาวเรียงตัวเป็นเส้นทางเชื่อมสองโลก"</i>'],
};
function story(id) { if (S.seen.includes(id) || !STORY[id]) return; S.seen.push(id); save(); const [t, h] = STORY[id]; setTimeout(() => dialog(t, h, [{ l: 'ต่อไป' }]), id === 'intro' ? 0 : 900) }
function heartEnding() {
 story('end');
 dialog('💗 หัวใจแห่งหมู่เกาะ', `หัวใจเต้นตุบอยู่ในมือคุณ อุ่นเหมือนสิ่งมีชีวิต ทะเลรอบตัวเงียบสงัด (วันที่ ${S.dayN})<br><br>เงาของปู่ยืนอยู่ที่ชายหาด รอคำตอบของคุณ`, [
  { l: '🌊 คืนหัวใจสู่ทะเล', f: () => { S.ending = 'free'; save(); dialog('🌅 ฉากจบ: ทะเลที่สงบ', 'คุณวางหัวใจลงบนคลื่น พายุรอบเกาะต้องสาปค่อยๆ สลายไป<br>ปู่ยิ้มให้เป็นครั้งสุดท้าย ก่อนจะกลายเป็นละอองน้ำ<br><br><i>"ขอบใจนะ หลาน... กลับบ้านเถอะ"</i><br><br>⛓ อย่าลืมกด "บันทึกขึ้นเชน" ถ้าคุณเป็นคนแรก รางวัล 80% ของกองสมบัติคือของคุณ', [{ l: 'สำรวจต่อ' }]) } },
  { l: '👑 เก็บหัวใจไว้', f: () => { S.ending = 'keeper'; save(); dialog('🌑 ฉากจบ: ผู้เฝ้าคนใหม่', 'คุณกำหัวใจไว้แน่น ปู่ส่ายหน้าช้าๆ แล้วหายไป<br>ลมพายุหมุนรอบตัวคุณ เสียงเพลงจากใต้ทะเลดังขึ้นอีกครั้ง... คราวนี้มันเรียกชื่อคุณ<br><br><i>ทะเลได้ผู้เฝ้าคนใหม่แล้ว</i><br><br>⛓ อย่าลืมกด "บันทึกขึ้นเชน" ถ้าคุณเป็นคนแรก รางวัล 80% ของกองสมบัติคือของคุณ', [{ l: 'สำรวจต่อ' }]) } }]);
}
function objective() {
 const f = id => S.found.includes(id);
 if (!S.tools.shovel) return S.inv.scrap ? 'คราฟ ⛏ พลั่ว (🔨): ไม้ 2 · หิน 2 · เศษเหล็ก 1 · เชือก 1' : 'ค้นซากเรือบนชายหาดเพื่อหา 🔩 เศษเหล็ก';
 if (!f(1)) return 'ขุดกากบาทของปู่บนเกาะบ้าน';
 if (!S.light) return S.tools.torch ? 'ไปจุดประภาคาร (ทิศตะวันออกเฉียงเหนือ)' : 'คราฟ 🔥 คบเพลิง (ไม้ 2 · เชือก 1 · มะพร้าว 2)';
 if (!S.totem) return 'ไปหาฤาษีบนเกาะหินโทเท็ม แล้วไขปริศนาหิน';
 const nb = S.bottles.filter(Boolean).length;
 if (nb < 3) return `ตามหาขวดข้อความของปู่ตามชายหาด (${nb}/3)`;
 if (!f(9)) return 'ขุดหีบของปู่ใต้ปาล์มคู่ ที่อ่าวขวดข้อความ (ทิศใต้)';
 if (!S.tools.raft) return 'คราฟ 🛶 แพ: ไม้ 10 · เชือก 4 · เศษเหล็ก 2';
 if (!chain.ticket) return 'ซื้อ 🎫 ตั๋วข้ามพายุ (0.1 USDT) ที่แผง KUB Chain (ปุ่มโซ่)';
 if (!S.captain) return 'ไปเกาะต้องสาป (ตะวันออกสุด) ตอนกลางคืน เผชิญหน้ากัปตันผี';
 if (!f(12)) return 'ขุดหัวใจแห่งหมู่เกาะใต้หินกะโหลก';
 return S.found.length < 12 ? `ตามหาสมบัติที่เหลือ (${S.found.length}/12) · บางเกาะไม่มีอยู่จริง...` : 'คุณพบทุกอย่างแล้ว! บันทึกขึ้นเชนให้ครบ';
}
function journal() { if (window.UI) UI.toggle('journal') }

/* ---------------- sea survival: salvage, days, night events, fishing, endings ---------------- */
const ITEMS = { scrap: '🔩 เศษเหล็ก x2', rope: '🪢 เชือก x2', bucket: '🪣 ถังน้ำ', flashlight: '🔦 ไฟฉาย', net: '🕸 อวน', flare: '🎆 พลุขอความช่วยเหลือ', medkit: '🩹 ชุดปฐมพยาบาล', charm: '🧿 เครื่องรางเก่า', canned: '🥫 อาหารกระป๋อง', bottle: '🧴 น้ำขวด', plank: '🪵 แผ่นไม้' };
const hasLight = () => S.items.flashlight > 0 || S.tools.torch;
let phase = 'island', salv = null, fish = null, evtLock = false;
function startSalvage() {
 phase = 'salvage'; seed = (Date.now() % 100000) + 7;
 const pool = ['bucket', 'flashlight', 'net', 'flare', 'medkit', 'charm', 'canned', 'bottle', 'plank', 'scrap', 'rope', 'scrap'];
 const crates = [];
 for (let k = 0; k < 9; k++) { crates.push({ x: R(-230, 230), y: R(-120, 120), it: pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || 'plank', got: 0 }) }
 salv = { t: 32, crates, px: -260, py: 0, tilt: 0, got: [] };
 big('🚢 เรือกำลังจม!', 'มีเวลา 30 วินาที รีบคว้าเสบียงจากลัง แล้วกระโดดลงเรือแคนูทางซ้าย', '#ff6b6b');
}
function salvageUpdate(dt) {
 salv.t -= dt; salv.tilt = Math.min(.18, (32 - salv.t) / 32 * .18);
 let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y;
 const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m }
 salv.px = clamp(salv.px + mx * 170 * dt, -300, 280); salv.py = clamp(salv.py + my * 170 * dt + salv.tilt * 40 * dt, -150, 150);
 if (salv.t < 10 && Math.random() < dt * 2) shake = .12;
 if (salv.px <= -295 || salv.t <= 0) endSalvage();
 toasts.forEach(t => t.l -= dt); toasts = toasts.filter(t => t.l > 0); if (banner) { banner.l -= dt; if (banner.l <= 0) banner = null }
 if (shake > 0) shake -= dt;
 for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.l -= dt } parts = parts.filter(p => p.l > 0);
}
function salvageAct() {
 const c = salv.crates.find(c => !c.got && Math.hypot(c.x - salv.px, c.y - salv.py) < 46);
 if (!c) return; c.got = 1; salv.got.push(c.it); SFX.pick(); toast('คว้า ' + ITEMS[c.it] + ' ได้!', '#ffe14d');
}
function endSalvage() {
 phase = 'island'; S.salvaged = 1; const late = salv.t <= 0;
 for (const it of salv.got) {
  if (!it) continue;
  if (it === 'canned') S.food = 100, S.inv.berry += 2; else if (it === 'bottle') S.water = 100, S.inv.coconut += 1; else if (it === 'plank') S.inv.wood += 4; else if (it === 'scrap') S.inv.scrap += 2; else if (it === 'rope') S.inv.rope += 2; else S.items[it] = (S.items[it] || 0) + 1;
 }
 if (late) { S.hp = 70; toast('เรือจมลงพร้อมคุณ... คุณตะเกียกตะกายขึ้นเรือแคนูได้ทันเวลา (เลือด -30)', '#ff8a80') }
 S.x = ISL[0].x - rad(ISL[0], PI) - 60; S.y = ISL[0].y; S.dayN = 1; save();
 big('🏝 วันที่ 1', 'คุณรอดจากเรือล่ม · ได้ของ ' + salv.got.length + ' ชิ้น · พายขึ้นเกาะทางขวา', '#ffe9b0');
 setTimeout(() => story('wake'), 2600);
 salv = null;
}
function drawSalvage() {
 ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
 const og = ctx.createLinearGradient(0, 0, 0, H); og.addColorStop(0, '#0a2a44'); og.addColorStop(1, '#04121f'); ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
 ctx.save(); ctx.translate(W / 2 + (shake > 0 ? R(-5, 5) : 0), H / 2); const z = Math.min(1.2, W / 720); ctx.scale(z, z); ctx.rotate(salv.tilt);
 // waves
 ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; for (let y = -400; y < 400; y += 40) { ctx.beginPath(); for (let x = -700; x < 700; x += 30) ctx.lineTo(x, y + Math.sin(x * .03 + T * 2 + y) * 5); ctx.stroke() }
 // hull & deck
 ctx.fillStyle = '#3d2b1f'; ctx.beginPath(); ctx.moveTo(-300, -170); ctx.lineTo(300, -170); ctx.quadraticCurveTo(420, 0, 300, 170); ctx.lineTo(-300, 170); ctx.closePath(); ctx.fill();
 ctx.fillStyle = '#8b6239'; ctx.beginPath(); ctx.moveTo(-285, -155); ctx.lineTo(290, -155); ctx.quadraticCurveTo(395, 0, 290, 155); ctx.lineTo(-285, 155); ctx.closePath(); ctx.fill();
 ctx.strokeStyle = 'rgba(0,0,0,.18)'; for (let y = -150; y < 155; y += 22) { ctx.beginPath(); ctx.moveTo(-285, y); ctx.lineTo(300, y); ctx.stroke() }
 // flooding water from the right
 const fl = (32 - salv.t) / 32; ctx.fillStyle = 'rgba(30,110,160,.55)'; ctx.fillRect(340 - fl * 640, -160, fl * 660, 320);
 // canoe on the left
 ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.ellipse(-345, 0, 16, 40, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 16px Sarabun'; ctx.textAlign = 'center'; ctx.fillText('⬅ เรือแคนู', -345, -54);
 // mast
 ctx.fillStyle = '#2b1d14'; ctx.beginPath(); ctx.arc(60, 0, 14, 0, TAU); ctx.fill();
 for (const c of salv.crates) { if (c.got) continue; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(c.x - 16, c.y - 10, 34, 26); ctx.fillStyle = '#c49a6c'; ctx.fillRect(c.x - 18, c.y - 18, 36, 30); ctx.strokeStyle = '#6b4a22'; ctx.lineWidth = 3; ctx.strokeRect(c.x - 18, c.y - 18, 36, 30); ctx.beginPath(); ctx.moveTo(c.x - 18, c.y - 18); ctx.lineTo(c.x + 18, c.y + 12); ctx.stroke(); if (Math.hypot(c.x - salv.px, c.y - salv.py) < 46) { ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 14px Sarabun'; ctx.fillText('E: คว้า', c.x, c.y - 26) } }
 // player
 const x = salv.px, y = salv.py; shadow(x, y + 2, 12); ctx.fillStyle = '#1d3557'; ctx.fillRect(x - 6, y - 12, 5, 10); ctx.fillRect(x + 1, y - 12, 5, 10); ctx.fillStyle = '#e76f51'; ctx.beginPath(); ctx.roundRect(x - 9, y - 30, 18, 20, 5); ctx.fill(); ctx.fillStyle = '#f2c79a'; ctx.beginPath(); ctx.arc(x, y - 37, 8, 0, TAU); ctx.fill();
 ctx.restore();
 // rain + flash
 ctx.strokeStyle = 'rgba(180,210,255,.35)'; ctx.lineWidth = 1; for (let i = 0; i < 80; i++) { const rx = (i * 97 + T * 600) % W, ry = (i * 53 + T * 900) % H; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 14); ctx.stroke() }
 if (Math.sin(T * 1.7) > .985) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, 0, W, H) }
 ctx.textAlign = 'center'; ctx.font = `bold ${W < 600 ? 30 : 44}px Sarabun`; ctx.fillStyle = salv.t < 10 ? '#ff4d4d' : '#fff'; ctx.fillText('⏱ ' + Math.max(0, Math.ceil(salv.t)), W / 2, 50);
 ctx.font = '15px Sarabun'; ctx.fillStyle = '#ffe9b0'; ctx.fillText('ได้แล้ว: ' + (salv.got.map(i => ITEMS[i].split(' ')[0]).join(' ') || '-'), W / 2, 78);
}
/* night events: the right item saves you */
const EVENTS = [
 { id: 'knock', t: '🌊 ก๊อก... ก๊อก... ก๊อก...', d: 'มีอะไรบางอย่างเคาะใต้เรือ เสียงช้าๆ เป็นจังหวะ เหมือนกำลังขอให้เปิดประตู',
  o: [{ l: '🔦 ส่องไฟลงไปดู', need: () => hasLight(), f: () => { S.inv.coconut += 2; return 'แสงไฟทำให้มันตกใจหนีไป... เหลือไว้แค่ปลาตัวโตติดอวนข้างเรือ (+อาหาร)' } },
   { l: '🔱 แทงสวนลงไป', need: () => S.tools.spear, f: () => { S.hp -= 8; return 'หอกแทงโดนอะไรแข็งๆ มันกระชากหอกกลับมา... คุณถูกบาดเล็กน้อย (เลือด -8)' } },
   { l: '🤫 เงียบ แกล้งหลับ', f: () => { if (Math.random() < .5) { S.hp -= 20; return 'เสียงเคาะเงียบลง... แล้วมือเย็นเฉียบก็จับข้อเท้าคุณ! (เลือด -20)' } return 'เช้าแล้ว... บนเรือมีรอยมือเปียกน้ำอยู่เต็มไปหมด' } }] },
 { id: 'leak', t: '💧 น้ำรั่วเข้าเรือ!', d: 'คลื่นลูกใหญ่ซัดจนไม้ใต้ท้องเรือแตก น้ำเริ่มทะลักเข้ามา',
  o: [{ l: '🪣 วิดน้ำด้วยถัง', need: () => S.items.bucket > 0, f: () => 'คุณวิดน้ำทั้งคืนจนคลื่นสงบ ทุกอย่างปลอดภัย' },
   { l: '🪵 อุดด้วยไม้ 3', need: () => S.inv.wood >= 3, f: () => { S.inv.wood -= 3; return 'อุดรอยรั่วได้ทัน (ไม้ -3)' } },
   { l: '😰 ปล่อยไว้', f: () => { const lost = Math.ceil(S.inv.wood / 2) + Math.ceil(S.inv.fiber / 2); S.inv.wood = Math.floor(S.inv.wood / 2); S.inv.fiber = Math.floor(S.inv.fiber / 2); S.water -= 20; return `ของลอยหายไปกับน้ำ ${lost} ชิ้น และน้ำจืดเสียหาย (น้ำ -20)` } }] },
 { id: 'shark', t: '🦈 ครีบดำวนรอบเรือ', d: 'ฉลามตัวใหญ่ว่ายวนเป็นวงแคบลงเรื่อยๆ มันได้กลิ่นอาหารของคุณ',
  o: [{ l: '🔱 สู้ด้วยหอก', need: () => S.tools.spear, f: () => { S.inv.coconut += 3; return 'แทงโดนจมูกมัน! ฉลามหนีไป ทิ้งปลาเล็กๆ ที่ไล่ตามไว้ (+อาหาร)' } },
   { l: '🫐 โยนอาหารล่อไปทางอื่น', need: () => S.inv.berry + S.inv.coconut > 0, f: () => { if (S.inv.berry) S.inv.berry--; else S.inv.coconut--; return 'ฉลามตามอาหารไป คุณพายหนีได้ (อาหาร -1)' } },
   { l: '🚣 พายหนีสุดแรง', f: () => { S.hp -= 22; S.food -= 15; return 'มันพุ่งชนเรือก่อนคุณจะหนีพ้น (เลือด -22 · หิว -15)' } }] },
 { id: 'ghost', t: '👻 เรือผีลอยผ่าน', d: 'เรือใบเก่าโทรมลอยมาโดยไม่มีลม บนดาดฟ้ามีคนยืนนิ่ง... เขาเรียกชื่อคุณ',
  o: [{ l: '🧿 ชูเครื่องรางขึ้น', need: () => S.items.charm > 0, f: () => { const x = ents.find(e => e.t === 'xmark' && e.spot === 3); if (x) x.vis = 1; return 'เงาบนเรือก้มหัวให้แล้วชี้ไปทางเกาะมะพร้าว... "ไข่มุกอยู่ที่หาดตะวันออก" (ปรากฏกากบาทลับ!)' } },
   { l: '🙋 ขานรับ', f: () => { S.hp -= 25; return 'คุณขานรับ... ร่างกายเย็นเฉียบจนหายใจไม่ออก (เลือด -25)' } },
   { l: '🙈 ปิดตา อุดหู', f: () => { S.food -= 10; return 'คุณกอดเข่าจนรุ่งเช้า เรือผีหายไปแล้ว (หิว -10)' } }] },
 { id: 'song', t: '🎵 เสียงร้องเพลงจากใต้น้ำ', d: 'เพลงกล่อมที่ไพเราะที่สุดที่คุณเคยได้ยิน... มันเรียกให้คุณกระโดดลงไป',
  o: [{ l: '🌿 อุดหูด้วยเส้นใย 2', need: () => S.inv.fiber >= 2, f: () => { S.inv.fiber -= 2; return 'เสียงเพลงจางหายไป คุณปลอดภัย' } },
   { l: '🔦 ส่องหาต้นเสียง', need: () => hasLight(), f: () => { S.water -= 10; return 'แสงไฟสะท้อนดวงตานับร้อยใต้น้ำ... มันดำหายไป คุณสั่นจนเหงื่อแตก (น้ำ -10)' } },
   { l: '🎧 ฟังต่อ', f: () => { S.hp -= 30; return 'คุณรู้ตัวอีกทีครึ่งตัวก็จมน้ำอยู่แล้ว (เลือด -30)' } }] },
 { id: 'light', t: '🚨 แสงไฟไกลๆ บนขอบฟ้า', d: 'แสงไฟกะพริบ... เหมือนเรือลาดตระเวน! ถ้าส่งสัญญาณตอนนี้ อาจมีคนมาช่วย',
  o: [{ l: '🎆 ยิงพลุ', need: () => S.items.flare > 0, f: () => { S.items.flare--; setTimeout(rescueEnding, 600); return 'พลุสีแดงพุ่งขึ้นฟ้า... แสงไฟหันมาทางคุณ!' } },
   { l: '🔦 กะพริบไฟ', need: () => hasLight(), f: () => (Math.random() < .35 ? (setTimeout(rescueEnding, 600), 'แสงไฟตอบกลับมา! พวกเขาเห็นคุณแล้ว!') : 'แสงไฟลับขอบฟ้าไป... พวกเขาไม่เห็นคุณ') },
   { l: '😶 ปล่อยผ่าน', f: () => 'คุณมองแสงไฟจนลับตา บางทีที่นี่อาจมีอะไรที่คุณยังต้องค้นหา...' }] },
];
function nightEvent() {
 if (evtLock || dead || paused) return; evtLock = true;
 let pool = EVENTS.filter(e => e.id !== S.lastEvt && (e.id !== 'light' || S.dayN >= 3));
 const ev = pool[Math.floor(Math.random() * pool.length)]; S.lastEvt = ev.id; tone(110, .6, 'sawtooth', .07, -40);
 dialog(ev.t, `<i>คืนที่ ${S.dayN}</i><br>${ev.d}`, ev.o.map(o => ({ l: o.l, dis: o.need && !o.need(), f: () => { const r = o.f(); S.hp = clamp(S.hp, 0, 100); S.food = clamp(S.food, 0, 100); S.water = clamp(S.water, 0, 100); evtLock = false; save(); if (S.hp <= 0) return die(); dialog(ev.t, esc(r), [{ l: 'ต่อไป' }]) } })));
}
function rescueEnding() {
 S.rescued = (S.rescued || 0) + 1; save(); SFX.treasure();
 dialog('🚁 ได้รับการช่วยเหลือ!', `คุณรอดกลางทะเลมา <b>${S.dayN} วัน</b> พบสมบัติ <b>${S.found.length}/12</b> ชิ้น<br><br>ฉากจบ: <b>"กลับบ้าน"</b><br><small>แต่หัวใจแห่งหมู่เกาะยังรออยู่...</small>`,
  [{ l: '🏝 ปฏิเสธ แล้วอยู่ล่าสมบัติต่อ' }]);
}
function fishAct() {
 if (fish) { if (fish.st === 'bite') { const n = S.items.net ? 2 : 1; S.inv.coconut += 0; S.fish = (S.fish || 0) + n; S.food = Math.min(100, S.food + 18 * n); SFX.treasure(); toast(`🐟 ได้ปลา ${n} ตัว! (อิ่มขึ้น)` + (S.items.net ? ' · อวนช่วยได้ 2 เท่า' : ''), '#7fdbff'); for (let i = 0; i < 12; i++) parts.push({ x: fish.x, y: fish.y, vx: R(-80, 80), vy: R(-160, -40), l: .6, c: '#bde0fe', s: 3 }) } else { toast('ดึงเร็วไป ปลาหนีแล้ว', '#ccc') } fish = null; return }
 fish = { st: 'wait', t: R(1.4, 3.2), x: S.x + Math.cos(S.a) * 70, y: S.y + Math.sin(S.a) * 70 }; tone(500, .1, 'sine', .05, -300); toast('🎣 เหวี่ยงเบ็ด... รอให้ทุ่นจม แล้วกด E/✋', '#bde0fe');
}
function fishUpdate(dt) { if (!fish) return; if (!boat) { fish = null; return } fish.t -= dt; if (fish.st === 'wait' && fish.t <= 0) { fish.st = 'bite'; fish.t = .9; tone(880, .08, 'square', .07) } else if (fish.st === 'bite' && fish.t <= 0) { fish = null; toast('ปลากินเหยื่อแล้วหนีไป...', '#ccc') } }
function drawFish() { if (!fish) return; const b = fish.st === 'bite'; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(S.x, S.y - 30); ctx.quadraticCurveTo((S.x + fish.x) / 2, Math.min(S.y, fish.y) - 50, fish.x, fish.y + (b ? 6 : 0)); ctx.stroke(); ctx.fillStyle = b ? '#ff4d4d' : '#fff'; ctx.beginPath(); ctx.arc(fish.x, fish.y + (b ? 6 : Math.sin(T * 4) * 2), 5, 0, TAU); ctx.fill(); if (b) { ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', fish.x, fish.y - 14) } }
function sleepNight(c) {
 if (!isNight()) return rest(c);
 dialog('🏕 นอนพักจนรุ่งเช้า?', 'ฟื้นเลือดเต็ม แต่คืนนี้อาจมีบางอย่างมาเยือน...', [
  { l: '😴 นอนเลย', f: () => { S.hp = 100; S.day = .97; S.camp = { x: c.x, y: c.y }; save(); setTimeout(nightEvent, 300) } },
  { l: 'พักแป๊บเดียว', alt: 1, f: () => rest(c) }]);
}

/* ---------------- living world: turtle island, drifting debris ---------------- */
function worldUpdate(dt) {
 const tu = ISL.find(i => i.kind === 'turtle');
 if (tu) {
  tu.t = (tu.t || 0) + dt; tu.ang = (tu.ang || 0) + dt * .02;
  const on = !boat && islandAt(S.x, S.y) === tu;
  const ox = tu.x, oy = tu.y; tu.x = tu.cx + Math.cos(tu.ang) * tu.orb; tu.y = tu.cy + Math.sin(tu.ang) * tu.orb * .6;
  const cyc = tu.t % 80, wasDive = tu.dive > .5; tu.dive = cyc > 68 ? Math.min(1, (cyc - 68) / 2) : cyc < 2 && tu.t > 80 ? 1 - cyc / 2 : 0;
  if (on && tu.dive <= .5) { S.x += tu.x - ox; S.y += tu.y - oy }
  if (on && tu.dive > .5 && !wasDive) { S.water = Math.max(0, S.water - 10); toast('🐢 เกาะเต่ายักษ์ดำน้ำ! คุณหล่นลงทะเล (น้ำจืดเปียก -10)', '#7fdbff'); shake = .3 }
  if (cyc > 60 && cyc < 61 && Math.hypot(tu.x - S.x, tu.y - S.y) < 500) toast('🐢 พื้นดินสั่นไหว... เกาะกำลังจะดำน้ำ!', '#ffe14d');
 }
 if (boat) {
  const deb = ents.filter(e => e.t === 'debris' && !e.dead);
  if (deb.length < 7 && Math.random() < dt * .5) { const a = Math.random() * TAU, d = R(500, 900), x = S.x + Math.cos(a) * d, y = S.y + Math.sin(a) * d; if (x > 50 && y > 50 && x < WW - 50 && y < WH - 50 && !onLand(x, y)) add({ t: 'debris', x, y, vx: R(-12, 12), vy: R(-12, 12), k: Math.floor(Math.random() * 2) }) }
 }
 for (const e of ents) if (e.t === 'debris' && !e.dead) { e.x += e.vx * dt; e.y += e.vy * dt; if (Math.hypot(e.x - S.x, e.y - S.y) > 1600 || onLand(e.x, e.y)) e.dead = true }
 if (Math.random() < dt * .2) ents = ents.filter(e => !(e.t === 'debris' && e.dead));
}

/* ---------------- update ---------------- */
let started = false, paused = false, last = 0, T = 0, boat = false, stormWarn = 0;
const DAYLEN = 240;
const isNight = () => S.day > .62 && S.day < .97;
function update(dt) {
 T += dt; S.playT += dt; const pd = S.day; S.day = (S.day + dt / DAYLEN) % 1;
 if (S.day < pd) { S.dayN++; big('☀️ รุ่งเช้า วันที่ ' + S.dayN, 'คุณรอดมาได้อีกคืน', '#ffe9b0'); save() }
 if (isNight() && S.evNight !== S.dayN && S.day > .7) { S.evNight = S.dayN; setTimeout(nightEvent, 200) }
 fishUpdate(dt);
 worldUpdate(dt);
 // movement
 let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x;
 let my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y;
 const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m }
 const land = onLand(S.x, S.y); boat = !land;
 const sp = boat ? (S.tools.raft ? 250 : 195) : 145;
 if (m > .05) {
  S.a = Math.atan2(my, mx);
  let nx = clamp(S.x + mx * sp * dt, 30, WW - 30), ny = clamp(S.y + my * sp * dt, 30, WH - 30);
  const inStorm = Math.hypot(nx - STORM.x, ny - STORM.y) < STORM.r && !onLand(nx, ny);
  const wasStorm = Math.hypot(S.x - STORM.x, S.y - STORM.y) < STORM.r;
  if (inStorm && !wasStorm && !(S.tools.raft && chain.ticket)) {
   nx = S.x; ny = S.y;
   if (stormWarn <= 0) { stormWarn = 3; SFX.err(); toast(!S.tools.raft ? '🌊 พายุแรงเกินไป! ต้องมี 🛶 แพไม้ไผ่' : '🎫 ต้องมีตั๋วเรือข้ามพายุ (0.1 USDT) · ซื้อได้ที่แผง KUB Chain (ปุ่มโซ่)', '#ff8a80') }
  }
  S.x = nx; S.y = ny;
 }
 if (stormWarn > 0) stormWarn -= dt;
 // survival
 S.food -= dt * (100 / 300); S.water -= dt * (100 / 220);
 if (S.food < 35 && (S.inv.coconut || S.inv.berry)) { if (S.inv.coconut) { S.inv.coconut--; S.food += 28; S.water += 15; toast('🥥 กินมะพร้าว', '#ffe0a0') } else { S.inv.berry--; S.food += 15; toast('🫐 กินเบอร์รี่', '#c9b6ff') } SFX.pick() }
 if (S.hp < 30 && S.items.medkit > 0) { S.items.medkit--; S.hp = Math.min(100, S.hp + 50); toast('🩹 ใช้ชุดปฐมพยาบาล (+50 เลือด)', '#9cff8a') }
 if (S.water < 30 && S.inv.coconut) { S.inv.coconut--; S.water += 30; S.food += 10; toast('🥥 ดื่มน้ำมะพร้าว', '#ffe0a0') }
 S.food = clamp(S.food, 0, 100); S.water = clamp(S.water, 0, 100);
 if (S.food <= 0 || S.water <= 0) { S.hp -= dt * 4; if (S.hp <= 0) die() }
 else if (S.food > 50 && S.water > 50) S.hp = Math.min(100, S.hp + dt * 1.5);
 if (attackCD > 0) attackCD -= dt; if (swing > 0) swing -= dt; if (hurtT > 0) hurtT -= dt; if (shake > 0) shake -= dt;
 for (const e of ents) if (e.cd > 0) e.cd -= dt;
 // night spawns on cursed isle
 const night = isNight();
 if (night && !S.captain && !ents.some(e => e.t === 'captain' && !e.dead)) add({ t: 'captain', x: ISL[6].x - 40, y: ISL[6].y - 40, hx: ISL[6].x, hy: ISL[6].y, hp: 260, mhp: 260, dmg: 14, sp: 95, cd: 0, respawn: false });
 if (night && ents.filter(e => e.t === 'ghost' && !e.dead).length < 3 && Math.random() < dt * .2) { const p = landPoint(ISL[6], .7); add({ t: 'ghost', x: p.x, y: p.y, hx: p.x, hy: p.y, hp: 35, mhp: 35, dmg: 9, sp: 75, cd: 0 }) }
 if (!night) ents = ents.filter(e => !((e.t === 'ghost' || (e.t === 'captain' && !e.dead)) && (e.dead = true)));
 // foes
 for (const e of ents) {
  if (e.dead || !(e.t === 'crab' || e.t === 'snake' || e.t === 'ghost' || e.t === 'captain')) continue;
  if (e.hurt > 0) e.hurt -= dt;
  const d = Math.hypot(S.x - e.x, S.y - e.y), aggro = e.t === 'captain' ? 420 : e.t === 'ghost' ? 300 : 170;
  let tx = e.hx, ty = e.hy;
  if (d < aggro && !boat && !dead) { tx = S.x; ty = S.y }
  const dx = tx - e.x, dy = ty - e.y, dd = Math.hypot(dx, dy);
  if (dd > 4) { const nx = e.x + dx / dd * e.sp * dt, ny = e.y + dy / dd * e.sp * dt; if (e.t === 'ghost' || onLand(nx, ny)) { e.x = nx; e.y = ny } e.a = Math.atan2(dy, dx) }
  e.cd -= dt; if (d < (e.t === 'captain' ? 46 : 30) && e.cd <= 0 && !boat) { e.cd = e.t === 'captain' ? 1.1 : 1; hurtPlayer(e.dmg) }
 }
 ents = ents.filter(e => !(e.dead && (e.t === 'ghost')));
 // particles
 for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.l -= dt } parts = parts.filter(p => p.l > 0);
 toasts.forEach(t => t.l -= dt); toasts = toasts.filter(t => t.l > 0); if (banner) { banner.l -= dt; if (banner.l <= 0) banner = null }
 near = nearest(); revealFog();
 if (Math.floor(T) % 10 === 0 && Math.floor(T - dt) % 10 !== 0) save();
}

/* ---------------- render ---------------- */
let W = 0, H = 0, dpr = 1, camX = 0, camY = 0;
function resize() { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight; cv.width = W * dpr; cv.height = H * dpr }
addEventListener('resize', resize);
let zoomV = 1; const zoom = () => zoomV * (W < 600 ? .78 : 1);
function islandPath(is, grow, n = 72) { ctx.beginPath(); for (let k = 0; k <= n; k++) { const a = k / n * TAU, r = rad(is, a) + grow; const x = is.x + Math.cos(a) * r, y = is.y + Math.sin(a) * r; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y) } ctx.closePath() }
function draw() {
 zoomV += ((boat ? .8 : 1) - zoomV) * .04; const z = zoom();
 camX += (S.x - camX) * .12; camY += (S.y - camY) * .12;
 ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
 // ocean
 const og = ctx.createLinearGradient(0, 0, 0, H); og.addColorStop(0, '#0b5d7a'); og.addColorStop(1, '#083f57'); ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
 ctx.save();
 const sx = shake > 0 ? R(-4, 4) : 0, sy = shake > 0 ? R(-4, 4) : 0;
 ctx.translate(W / 2 + sx, H / 2 + sy); ctx.scale(z, z); ctx.translate(-camX, -camY);
 const vx0 = camX - W / 2 / z - 100, vx1 = camX + W / 2 / z + 100, vy0 = camY - H / 2 / z - 100, vy1 = camY + H / 2 / z + 100;
 // wave lines
 ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2;
 for (let y = Math.floor(vy0 / 60) * 60; y < vy1; y += 60) { ctx.beginPath(); for (let x = vx0; x < vx1; x += 30) { const yy = y + Math.sin(x * .02 + T * 1.5 + y) * 6; x === vx0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy) } ctx.stroke() }
 // storm
 const sg = ctx.createRadialGradient(STORM.x, STORM.y, STORM.r * .55, STORM.x, STORM.y, STORM.r);
 sg.addColorStop(0, 'rgba(20,20,40,.0)'); sg.addColorStop(.8, 'rgba(30,30,60,.35)'); sg.addColorStop(1, 'rgba(30,30,60,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(STORM.x, STORM.y, STORM.r, 0, TAU); ctx.fill();
 ctx.strokeStyle = 'rgba(200,200,255,.25)'; ctx.setLineDash([18, 14]); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(STORM.x, STORM.y, STORM.r, T * .05, T * .05 + TAU); ctx.stroke(); ctx.setLineDash([]);
 // islands
 for (const is of ISL) {
  if (is.x + is.r * 1.5 < vx0 || is.x - is.r * 1.5 > vx1 || is.y + is.r * 1.5 < vy0 || is.y - is.r * 1.5 > vy1) continue;
  let al = 1;
  if (is.kind === 'mirage') al = clamp((Math.hypot(is.x - S.x, is.y - S.y) - is.r - 120) / 600, 0, .9) * (.85 + Math.sin(T * 2 + is.i) * .15);
  if (is.kind === 'turtle') al = 1 - (is.dive || 0) * .85;
  if (is.kind === 'sand' && !solid(is)) al = .25;
  if (al < .02) continue;
  ctx.globalAlpha = al;
  islandPath(is, 46 + Math.sin(T + is.i) * 4); ctx.fillStyle = is.i === 6 ? 'rgba(80,110,120,.45)' : 'rgba(120,220,230,.38)'; ctx.fill();
  islandPath(is, 0); ctx.fillStyle = is.i === 6 ? '#8a8270' : is.i === 5 ? '#d9c8f0' : is.kind === 'turtle' ? '#6b5b3e' : '#ecd9a0'; ctx.fill();
  islandPath(is, is.kind === 'sand' ? -60 : -34); ctx.fillStyle = is.grass; ctx.fill();
  islandPath(is, -90); ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fill();
  if (is.kind === 'turtle') { const a = Math.atan2(Math.cos(is.ang || 0) * .6, -Math.sin(is.ang || 0)); ctx.fillStyle = '#7a9a52'; ctx.beginPath(); ctx.ellipse(is.x + Math.cos(a) * (is.r + 40), is.y + Math.sin(a) * (is.r + 40), 46, 34, a, 0, TAU); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(is.x + Math.cos(a) * (is.r + 60) + Math.cos(a + 1.2) * 14, is.y + Math.sin(a) * (is.r + 60) + Math.sin(a + 1.2) * 14, 5, 0, TAU); ctx.fill(); for (const d of [.8, -.8, 2.4, -2.4]) { ctx.fillStyle = '#7a9a52'; ctx.beginPath(); ctx.ellipse(is.x + Math.cos(a + d) * (is.r + 10), is.y + Math.sin(a + d) * (is.r + 10), 40, 18, a + d + Math.sin(T * 2) * .3, 0, TAU); ctx.fill() } ctx.strokeStyle = 'rgba(60,40,20,.35)'; ctx.lineWidth = 4; for (let k = 0; k < 6; k++) { const b = k / 6 * TAU; ctx.beginPath(); ctx.moveTo(is.x, is.y); ctx.lineTo(is.x + Math.cos(b) * is.r * .8, is.y + Math.sin(b) * is.r * .8); ctx.stroke() } }
  if (is.kind === 'mirage') { for (let k = 0; k < 6; k++) { const a = k * 1.1 + is.p1, d = is.r * .5; const x = is.x + Math.cos(a) * d, y = is.y + Math.sin(a) * d; ctx.strokeStyle = '#8b6239'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 50); ctx.stroke(); ctx.fillStyle = '#2f8f3a'; ctx.beginPath(); ctx.ellipse(x + 3, y - 54, 26, 9, 0, 0, TAU); ctx.fill() } ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(is.x, is.y, 18 + Math.sin(T * 3) * 3, 0, TAU); ctx.fill() }
  ctx.globalAlpha = 1;
 }
 // campfires
 for (const c of S.camps.concat([{ x: ISL[0].x - 40, y: ISL[0].y + 40 }])) drawCamp(c.x, c.y);
 // entities sorted by y
 const vis = ents.filter(e => !e.dead && e.x > vx0 && e.x < vx1 && e.y > vy0 && e.y < vy1).sort((a, b) => a.y - b.y);
 let playerDrawn = false;
 for (const e of vis) { if (!playerDrawn && e.y > S.y) { drawPlayer(); playerDrawn = true } drawEnt(e) }
 if (!playerDrawn) drawPlayer();
 drawFish();
 for (const p of parts) { ctx.globalAlpha = clamp(p.l * 2, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s) } ctx.globalAlpha = 1;
 // lighthouse beam
 if (S.light) { const lh = ents.find(e => e.t === 'lighthouse'); const a = T * .8; ctx.save(); ctx.translate(lh.x, lh.y - 70); ctx.rotate(a); const bg = ctx.createLinearGradient(0, 0, 600, 0); bg.addColorStop(0, 'rgba(255,240,150,.5)'); bg.addColorStop(1, 'rgba(255,240,150,0)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(600, -60); ctx.lineTo(600, 60); ctx.fill(); ctx.restore() }
 // island names
 ctx.font = 'bold 20px Sarabun, sans-serif'; ctx.textAlign = 'center';
 for (const is of ISL) { if (is.kind === 'mirage' && Math.hypot(is.x - S.x, is.y - S.y) < is.r + 200) continue; if (Math.hypot(is.x - S.x, is.y - S.y) < is.r + 420) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(is.n, is.x + 2, is.y - is.r - 22 + 2); ctx.fillStyle = '#fff'; ctx.fillText(is.n, is.x, is.y - is.r - 22) } }
 ctx.restore();
 // night overlay
 const dark = nightAmount();
 if (dark > .02) {
  const lr = (S.tools.torch ? 230 : 120) * zoom();
  const px = W / 2 + (S.x - camX) * zoom(), py = H / 2 + (S.y - camY) * zoom();
  const g = ctx.createRadialGradient(px, py, lr * .3, px, py, lr);
  g.addColorStop(0, `rgba(5,8,30,${dark * .15})`); g.addColorStop(1, `rgba(5,8,30,${dark})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
 }
 if (hurtT > 0) { ctx.fillStyle = `rgba(255,0,0,${hurtT * .8})`; ctx.fillRect(0, 0, W, H) }
}
function nightAmount() { const d = S.day; if (d < .55) return 0; if (d < .65) return (d - .55) / .1 * .78; if (d < .92) return .78; if (d < 1) return (1 - d) / .08 * .78; return 0 }
function drawCamp(x, y) { ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 14, y - 3, 28, 6); ctx.save(); ctx.translate(x, y - 4); const f = 1 + Math.sin(T * 12) * .12; ctx.scale(f, f); ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(0, -30, 9, 0); ctx.fill(); ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(0, -16, 5, 0); ctx.fill(); ctx.restore(); if (nightAmount() > .1) { const g = ctx.createRadialGradient(x, y, 5, x, y, 70); g.addColorStop(0, 'rgba(255,160,50,.35)'); g.addColorStop(1, 'rgba(255,160,50,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 70, 0, TAU); ctx.fill() } }
function shadow(x, y, rx, ry = rx * .4) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill() }
function drawEnt(e) {
 const x = e.x, y = e.y;
 switch (e.t) {
  case 'palm': { shadow(x + 10, y + 2, 22); ctx.strokeStyle = e.cd > 0 ? '#7a5a3a' : '#8b6239'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 26, x + 2, y - 52); ctx.stroke(); if (e.cd <= 0) { ctx.fillStyle = '#2f8f3a'; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.sin(T + x) * .05; ctx.beginPath(); ctx.ellipse(x + 2 + Math.cos(a) * 20, y - 54 + Math.sin(a) * 9, 22, 7, a, 0, TAU); ctx.fill() } ctx.fillStyle = '#6b4a22'; ctx.beginPath(); ctx.arc(x - 2, y - 47, 5, 0, TAU); ctx.arc(x + 6, y - 46, 5, 0, TAU); ctx.fill() } break }
  case 'deadtree': { shadow(x, y + 2, 16); ctx.strokeStyle = '#3b3128'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.moveTo(x, y - 30); ctx.lineTo(x - 16, y - 44); ctx.moveTo(x, y - 36); ctx.lineTo(x + 14, y - 52); ctx.stroke(); break }
  case 'rock': { if (e.cd > 0) { ctx.globalAlpha = .4 } shadow(x, y + 4, 20 * e.s); ctx.fillStyle = '#8d99ae'; ctx.beginPath(); ctx.ellipse(x, y - 6 * e.s, 20 * e.s, 14 * e.s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#b8c0cc'; ctx.beginPath(); ctx.ellipse(x - 5, y - 11 * e.s, 9 * e.s, 6 * e.s, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; break }
  case 'bush': { shadow(x, y + 3, 18); ctx.fillStyle = e.cd > 0 ? '#4f7a3a' : '#3d9140'; ctx.beginPath(); ctx.arc(x - 9, y - 8, 11, 0, TAU); ctx.arc(x + 9, y - 8, 11, 0, TAU); ctx.arc(x, y - 16, 12, 0, TAU); ctx.fill(); if (e.cd <= 0) { ctx.fillStyle = '#7b2cbf'; [[-8, -10], [6, -14], [9, -5]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(x + a, y + b, 3, 0, TAU); ctx.fill() }) } break }
  case 'spring': { ctx.fillStyle = '#5aa0c8'; ctx.beginPath(); ctx.ellipse(x, y, 30, 16, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 12 + Math.sin(T * 3) * 6, 6 + Math.sin(T * 3) * 3, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = '#7a7a7a'; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 32, y + Math.sin(a) * 18, 5, 0, TAU); ctx.fill() } break }
  case 'xmark': {
   if (!xVisible(e)) break;
   if (!e.vis && !e.lock) { for (let k = 0; k < 3; k++) { const a = T * 3 + k * 2; ctx.fillStyle = `rgba(255,255,220,${.5 + Math.sin(a) * .5})`; ctx.fillRect(x + Math.cos(a) * 10 - 2, y + Math.sin(a * 1.3) * 6 - 2, 4, 4) } }
   ctx.strokeStyle = '#b5121b'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 12, y - 8); ctx.lineTo(x + 12, y + 8); ctx.moveTo(x + 12, y - 8); ctx.lineTo(x - 12, y + 8); ctx.stroke(); ctx.lineCap = 'butt';
   if (!e.fake && SPOTS[e.spot].rar >= 2) { ctx.fillStyle = RARC[SPOTS[e.spot].rar]; ctx.globalAlpha = .3 + Math.sin(T * 4) * .2; ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill(); ctx.globalAlpha = 1 } break
  }
  case 'sign': { ctx.fillStyle = '#6b4a22'; ctx.fillRect(x - 2, y - 26, 4, 26); ctx.fillStyle = '#b08850'; ctx.fillRect(x - 18, y - 36, 36, 18); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 12, y - 30, 24, 2); ctx.fillRect(x - 12, y - 25, 18, 2); break }
  case 'lighthouse': { shadow(x, y + 4, 34); for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? '#e63946' : '#f1faee'; ctx.fillRect(x - 18 + k * 1.5, y - k * 16 - 16, 36 - k * 3, 16) } ctx.fillStyle = '#333'; ctx.fillRect(x - 14, y - 96, 28, 16); ctx.fillStyle = S.light ? '#ffe14d' : '#555'; ctx.fillRect(x - 10, y - 92, 20, 10); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.moveTo(x - 16, y - 96); ctx.lineTo(x, y - 110); ctx.lineTo(x + 16, y - 96); ctx.fill(); break }
  case 'hermit': { shadow(x, y + 2, 12); ctx.fillStyle = '#7f5539'; ctx.fillRect(x - 9, y - 26, 18, 24); ctx.fillStyle = '#f2c79a'; ctx.beginPath(); ctx.arc(x, y - 32, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#eee'; ctx.beginPath(); ctx.moveTo(x - 6, y - 28); ctx.lineTo(x, y - 14); ctx.lineTo(x + 6, y - 28); ctx.fill(); ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 14, y); ctx.lineTo(x + 14, y - 40); ctx.stroke(); ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x, y - 48 + Math.sin(T * 4) * 3); break }
  case 'totem': { shadow(x, y + 3, 18); ctx.fillStyle = '#6c757d'; ctx.beginPath(); ctx.ellipse(x, y - 6, 18, 12, 0, 0, TAU); ctx.fill(); ctx.fillStyle = e.on || S.totem ? e.col : 'rgba(255,255,255,.25)'; ctx.font = 'bold 13px Sarabun, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(e.name, x, y - 2); if (e.on || S.totem) { ctx.globalAlpha = .35; ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(x, y - 6, 26, 0, TAU); ctx.fill(); ctx.globalAlpha = 1 } break }
  case 'bottle': { if (S.bottles[e.k]) break; const b = Math.sin(T * 2 + e.k) * 2; ctx.save(); ctx.translate(x, y + b); ctx.rotate(.6); ctx.fillStyle = 'rgba(80,200,120,.85)'; ctx.fillRect(-5, -10, 10, 18); ctx.fillRect(-2, -16, 4, 6); ctx.fillStyle = '#f5ebe0'; ctx.fillRect(-3, -6, 6, 8); ctx.restore(); break }
  case 'shrine': { shadow(x, y + 4, 40); ctx.fillStyle = '#2b2d42'; ctx.fillRect(x - 34, y - 20, 68, 20); const g = ctx.createLinearGradient(x - 20, 0, x + 20, 0); g.addColorStop(0, '#9945ff'); g.addColorStop(1, '#14f195'); ctx.fillStyle = g; for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(x, y - 60 + k * 12); ctx.transform(1, 0, -.4, 1, 0, 0); ctx.fillRect(-22, -4, 44, 8); ctx.restore() } break }
  case 'skull': { shadow(x, y + 4, 26); ctx.fillStyle = '#d6d2c4'; ctx.beginPath(); ctx.arc(x, y - 18, 22, 0, TAU); ctx.fill(); ctx.fillRect(x - 12, y - 6, 24, 10); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x - 8, y - 20, 6, 0, TAU); ctx.arc(x + 8, y - 20, 6, 0, TAU); ctx.fill(); break }
  case 'wreck': { shadow(x, y + 4, e.small ? 26 : 50); ctx.save(); ctx.translate(x, y); ctx.rotate(-.3); ctx.fillStyle = e.cd > 0 ? '#4a3a2a' : '#5c4033'; ctx.beginPath(); ctx.moveTo(-(e.small ? 26 : 55), 0); ctx.quadraticCurveTo(0, e.small ? 18 : 34, e.small ? 26 : 55, 0); ctx.lineTo(e.small ? 20 : 45, -12); ctx.lineTo(-(e.small ? 20 : 45), -12); ctx.fill(); ctx.strokeStyle = '#2b1d14'; ctx.lineWidth = 3; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * (e.small ? 8 : 16), -12); ctx.lineTo(k * (e.small ? 9 : 18), 8); ctx.stroke() } if (!e.small) { ctx.fillStyle = '#2b1d14'; ctx.fillRect(-3, -60, 6, 50) } if (e.cd <= 0) { ctx.fillStyle = `rgba(220,220,230,${.5 + Math.sin(T * 4) * .4})`; ctx.fillRect(8, -18, 4, 4) } ctx.restore(); break }
  case 'shellpile': { if (e.cd > 0) break; ctx.fillStyle = '#ffd6e0'; for (const [a, b] of [[-6, 0], [4, -3], [8, 3]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 4, PI, 0); ctx.fill() } break }
  case 'debris': { const b = Math.sin(T * 2 + x) * 2; ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 22, 7, 0, 0, TAU); ctx.fill(); if (e.k) { ctx.fillStyle = '#c49a6c'; ctx.fillRect(x - 12, y - 12 + b, 24, 18); ctx.strokeStyle = '#6b4a22'; ctx.lineWidth = 2; ctx.strokeRect(x - 12, y - 12 + b, 24, 18) } else { ctx.fillStyle = '#8b6239'; ctx.save(); ctx.translate(x, y + b); ctx.rotate(.4); ctx.fillRect(-20, -4, 40, 8); ctx.restore() } break }
  case 'crab': case 'snake': case 'ghost': case 'captain': drawFoe(e); break;
 }
}
function drawFoe(e) {
 const x = e.x, y = e.y, f = e.hurt > 0;
 if (e.t === 'crab') { shadow(x, y + 3, 14); ctx.fillStyle = f ? '#fff' : '#e63946'; ctx.beginPath(); ctx.ellipse(x, y - 5, 13, 9, 0, 0, TAU); ctx.fill(); const c = Math.sin(T * 10) * 3; ctx.beginPath(); ctx.arc(x - 15, y - 9 + c, 5, 0, TAU); ctx.arc(x + 15, y - 9 - c, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(x - 5, y - 13, 3, 3); ctx.fillRect(x + 2, y - 13, 3, 3) }
 if (e.t === 'snake') { ctx.strokeStyle = f ? '#fff' : '#4caf50'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); for (let k = 0; k < 6; k++) { const px = x - Math.cos(e.a || 0) * k * 6 + Math.sin(T * 8 + k) * 4 * Math.sin(e.a || 0), py = y - Math.sin(e.a || 0) * k * 6 + Math.sin(T * 8 + k) * 4; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py) } ctx.stroke(); ctx.lineCap = 'butt'; ctx.fillStyle = '#ff0'; ctx.fillRect(x - 2, y - 2, 3, 3) }
 if (e.t === 'ghost' || e.t === 'captain') {
  const s = e.t === 'captain' ? 1.7 : 1, b = Math.sin(T * 3 + x) * 4;
  ctx.globalAlpha = .75; ctx.fillStyle = f ? '#fff' : e.t === 'captain' ? '#a8f0e0' : '#dfe7fd';
  ctx.beginPath(); ctx.arc(x, y - 26 * s + b, 14 * s, PI, 0); ctx.lineTo(x + 14 * s, y - 6 * s + b); for (let k = 0; k < 4; k++) ctx.lineTo(x + 14 * s - (k + .5) * 7 * s, y - (k % 2 ? 6 : 12) * s + b); ctx.lineTo(x - 14 * s, y - 6 * s + b); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x - 5 * s, y - 28 * s + b, 3 * s, 0, TAU); ctx.arc(x + 5 * s, y - 28 * s + b, 3 * s, 0, TAU); ctx.fill();
  if (e.t === 'captain') { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(x - 22, y - 50 + b); ctx.lineTo(x, y - 66 + b); ctx.lineTo(x + 22, y - 50 + b); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 60 + b, 6, 6) }
 }
 if (e.hp < e.mhp) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x - 18, y - (e.t === 'captain' ? 80 : 40), 36, 5); ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x - 18, y - (e.t === 'captain' ? 80 : 40), 36 * e.hp / e.mhp, 5) }
}
function drawPlayer() {
 const x = S.x, y = S.y, a = S.a;
 if (boat) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  if (S.tools.raft) { ctx.fillStyle = '#a3784a'; for (let k = -2; k <= 2; k++) ctx.fillRect(-26, k * 7 - 3, 52, 6); ctx.fillStyle = '#e9d8a6'; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4, -28); ctx.lineTo(14, -6); ctx.fill() }
  else { ctx.fillStyle = '#8b5a2b'; ctx.beginPath(); ctx.ellipse(0, 0, 28, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#5c3b1e'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 6, 0, 0, TAU); ctx.fill() }
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-30, 0, 6 + Math.sin(T * 6) * 2, PI * .6, PI * 1.4); ctx.stroke();
  ctx.restore();
 } else shadow(x, y + 2, 12);
 const bob = boat ? -6 : Math.abs(Math.sin(T * 10)) * (Math.hypot(joy.x, joy.y) > .1 || keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight ? 2 : 0);
 ctx.fillStyle = '#1d3557'; ctx.fillRect(x - 6, y - 12 - bob, 5, 10); ctx.fillRect(x + 1, y - 12 - bob, 5, 10);
 ctx.fillStyle = hurtT > 0 ? '#fff' : '#e76f51'; ctx.beginPath(); ctx.roundRect(x - 9, y - 30 - bob, 18, 20, 5); ctx.fill();
 ctx.fillStyle = '#f2c79a'; ctx.beginPath(); ctx.arc(x, y - 37 - bob, 8, 0, TAU); ctx.fill();
 ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.ellipse(x, y - 42 - bob, 13, 4, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x, y - 44 - bob, 7, PI, 0); ctx.fill();
 // tool
 const ta = a + (swing > 0 ? Math.sin(swing / .2 * PI) * 1.4 - .7 : 0);
 ctx.strokeStyle = S.tools.spear ? '#ccc' : '#8b6239'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(ta) * 8, y - 22 - bob + Math.sin(ta) * 8); ctx.lineTo(x + Math.cos(ta) * (S.tools.spear ? 34 : 20), y - 22 - bob + Math.sin(ta) * (S.tools.spear ? 34 : 20)); ctx.stroke();
 if (S.tools.torch && nightAmount() > .1) { ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(x - 12, y - 34 - bob + Math.sin(T * 15), 4, 0, TAU); ctx.fill() }
}
function bar(x, y, w, v, c, icon) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.roundRect(x, y, w, 14, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, w * v / 100), 14, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(icon, x - 20, y + 12) }
function hud() {
 ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
 const bw = Math.min(150, W * .3);
 bar(34, 12, bw, S.hp, '#ff4d6d', '❤️'); bar(34, 32, bw, S.food, '#f4a261', '🍖'); bar(34, 52, bw, S.water, '#4cc9f0', '💧');
 ctx.font = '13px Sarabun, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
 const inv = `🪵${S.inv.wood} 🪨${S.inv.stone} 🌿${S.inv.fiber} 🪢${S.inv.rope} 🔩${S.inv.scrap} 🐚${S.inv.shell} 🥥${S.inv.coconut} 🫐${S.inv.berry}`;
 const tools = (S.tools.spear ? '🔱' : '') + (S.tools.shovel ? '⛏' : '') + (S.tools.torch ? '🔥' : '') + (S.tools.raft ? '🛶' : '');
 txt(inv + '  ' + tools, 14, 84);
 txt(`📅 วันที่ ${S.dayN}  ` + Object.keys(S.items).filter(k => S.items[k] > 0).map(k => ITEMS[k].split(' ')[0] + (S.items[k] > 1 ? S.items[k] : '')).join(' ') + (S.fish ? `  🐟${S.fish}` : ''), 14, 124);
 txt(`🏆 ${S.found.length}/12` + (S.pending.length ? `  📜 รอบันทึกขึ้นเชน ${S.pending.length}` : '') + (isNight() ? '  🌙 กลางคืน' : '  ☀️ กลางวัน'), 14, 104);
 if (phase !== 'salvage') { const o = '🎯 ' + objective(); ctx.font = 'bold 14px Sarabun, sans-serif'; ctx.textAlign = 'left'; const w = ctx.measureText(o).width + 20; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.roundRect(10, 134, w, 26, 13); ctx.fill(); ctx.fillStyle = '#ffe14d'; ctx.fillText(o, 20, 152) }
 // minimap
 const mw = Math.min(150, W * .3), mh = mw * WH / WW, mx = W - mw - 10, my = 10, k = mw / WW;
 ctx.fillStyle = 'rgba(6,42,58,.8)'; ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1; ctx.stroke();
 ctx.strokeStyle = 'rgba(200,200,255,.5)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(mx + STORM.x * k, my + STORM.y * k, STORM.r * k, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
 for (const is of ISL) { if (is.kind === 'turtle' && is.dive > .5) continue; ctx.fillStyle = is.i === 6 ? '#6b705c' : is.i === 5 ? '#9b8fd6' : is.kind === 'turtle' ? '#8a9a5b' : '#e9d8a6'; ctx.beginPath(); ctx.arc(mx + is.x * k, my + is.y * k, is.r * k, 0, TAU); ctx.fill() }
 for (const e of ents) if (e.t === 'xmark' && xVisible(e) && (e.vis || e.lock)) { ctx.fillStyle = '#ff4d4d'; ctx.fillRect(mx + e.x * k - 2, my + e.y * k - 2, 4, 4) }
 ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + S.x * k, my + S.y * k, 3.5, 0, TAU); ctx.fill();
 // prompt
 if (!near && boat && !paused && !fish && phase !== 'salvage') { ctx.font = '13px Sarabun, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText('กด E / ✋ เพื่อตกปลา 🎣', W / 2, H - 130) }
 if (near && !paused) { const t = (PROMPT[near.t] || '') ; if (t) { ctx.font = 'bold 15px Sarabun, sans-serif'; ctx.textAlign = 'center'; const w = ctx.measureText(t).width + 70; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 150, w, 30, 15); ctx.fill(); ctx.fillStyle = '#ffe14d'; ctx.fillText('กด E / ✋  ' + t, W / 2, H - 130) } }
 // toasts
 ctx.textAlign = 'center'; ctx.font = '14px Sarabun, sans-serif';
 toasts.forEach((t, i) => { const y = 186 + i * 26; ctx.globalAlpha = clamp(t.l, 0, 1); const w = ctx.measureText(t.t).width + 24; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, y - 17, w, 24, 12); ctx.fill(); ctx.fillStyle = t.c; ctx.fillText(t.t, W / 2, y) }); ctx.globalAlpha = 1;
 if (banner) { ctx.globalAlpha = clamp(banner.l, 0, 1); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, H * .36, W, 74); ctx.fillStyle = banner.c; ctx.font = `bold ${W < 600 ? 20 : 28}px Sarabun, sans-serif`; ctx.fillText(banner.t, W / 2, H * .36 + 34); ctx.fillStyle = '#fff'; ctx.font = '14px Sarabun, sans-serif'; ctx.fillText(banner.s, W / 2, H * .36 + 60); ctx.globalAlpha = 1 }
}
function txt(t, x, y) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(t, x + 1, y + 1); ctx.fillStyle = '#fff'; ctx.fillText(t, x, y) }

/* ---------------- loop ---------------- */
function frame(ts) {
 const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
 if (started && !paused) { if (phase === 'salvage') salvageUpdate(dt); else update(dt) }
 if (!GAME.menuOpen) { if (phase === 'salvage') drawSalvage(); else draw() }
 if (window.UI) UI.tick(dt);
 requestAnimationFrame(frame);
}

/* ---------------- public bridge for web3.js ---------------- */
window.ISLES = {
 pending: () => S.pending.slice(),
 found: () => S.found.slice(),
 markClaimed(ids) { S.pending = S.pending.filter(i => !ids.includes(i)); ids.forEach(i => { if (!S.claimed.includes(i)) S.claimed.push(i) }); save(); window.dispatchEvent(new Event('isles:pending')) },
 setChain(c) { Object.assign(chain, c) },
 spots: SPOTS, rar: RAR, rarc: RARC,
 toast,
};

/* ---------------- start ---------------- */
if (/[?&]debug\b/.test(location.search)) window.__dbg = { S, get ents() { return ents }, get fish() { return fish }, get phase() { return phase }, ISL, act, isNight, setDay: d => S.day = d, endSalvage };
buildWorld(); load(); resize(); camX = S.x; camY = S.y;
const lh = ents.find(e => e.t === 'lighthouse'); if (S.light) lh.lit = 1;
if (S.totem) ents.forEach(e => { if (e.t === 'totem') e.on = 1 });
function startGame() {
 audio(); started = true; GAME.menuOpen = false; resize(); camX = S.x; camY = S.y; if (muted && waves) waves.gain.value = 0;
 if (!S.salvaged && S.playT < 5) { S.seen = S.seen.filter(x => x !== 'intro'); story('intro'); const go = () => { if ($('ov').hidden) startSalvage(); else setTimeout(go, 200) }; setTimeout(go, 300) }
}
const GAME = window.GAME = {
 menuOpen: true, start: startGame, save, dialog, toast, toggleMute, isNight, objective, canMake, xVisible, nightAmount,
 get S() { return S }, get ents() { return ents }, get phase() { return phase }, get started() { return started }, get paused() { return paused },
 get boat() { return boat }, get near() { return near }, get fish() { return fish }, get dead() { return dead }, get chain() { return chain },
 get muted() { return muted }, get totemStep() { return totemStep }, get fog() { return fog },
 ISL, rad, STORM, WW, WH, FW, FH, SPOTS, RAR, RARC, RECIPES, MAT, ITEMS, STORY, PROMPT, TOTEM_ORDER,
 setPaused(v) { paused = !!v },
 craft(i) { const r = RECIPES[i]; if (!r || !canMake(r) || S.tools[r.id]) return SFX.err(); craft(r) },
 hasSave() { try { const s = JSON.parse(localStorage.getItem('secretisles2')); return s && s.playT > 5 ? s : null } catch (e) { return null } },
 resetSave() { try { localStorage.removeItem('secretisles2') } catch (e) { } },
};
requestAnimationFrame(frame);
})();
