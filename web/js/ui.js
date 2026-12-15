/* ISLE OF SECRETS · game UI: title menu, HUD, inventory & crafting, island map (fog of war), journal,
   totem puzzle tracker, treasure discovery cinematic, pause/settings, KUB Chain drawer.
   Reads game state through window.GAME (game.js); never changes rules, only calls the game's own actions. */
(() => {
'use strict';
const G = window.GAME, $ = id => document.getElementById(id);
const touch = () => document.body.classList.contains('touch');
const strip = s => String(s).replace(/^[^฀-๿A-Za-z0-9"(]+/, '').trim();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function fillIcons(root = document) { root.querySelectorAll('[data-i]').forEach(e => { e.innerHTML = icon(e.dataset.i); e.removeAttribute('data-i') }) }

const MATS = [['wood', 'ไม้'], ['stone', 'หิน'], ['fiber', 'เส้นใย'], ['rope', 'เชือก'], ['scrap', 'เศษเหล็ก'], ['shell', 'เปลือกหอย'], ['coconut', 'มะพร้าว'], ['berry', 'เบอร์รี่']];
const DESC = { wood: 'ตัดจากต้นไม้ ใช้คราฟเกือบทุกอย่าง', stone: 'เก็บจากก้อนหิน ใช้ทำพลั่ว หอก กองไฟ', fiber: 'เก็บจากพุ่มไม้ ฟั่นเป็นเชือก', rope: 'ฟั่นจากเส้นใย ใช้ในเกือบทุกสูตร', scrap: 'ค้นจากซากเรือ ใช้ทำพลั่วและแพ', shell: 'เก็บตามชายหาด ใช้ทำเครื่องราง', coconut: 'กินเองเมื่อหิว/กระหาย ใช้ทำคบเพลิง', berry: 'กินเองเมื่อหิว ใช้ล่อฉลามได้',
 bucket: 'วิดน้ำตอนพายุถล่มแคมป์', flashlight: 'ส่องทางตอนกลางคืน', net: 'ตกปลาได้ครั้งละ 2 ตัว', flare: 'ยิงขอความช่วยเหลือ', medkit: 'ใช้เองเมื่อเลือดต่ำกว่า 30', charm: 'ชูไล่เรือผีตอนกลางคืน', fish: 'เติมอาหารทันทีที่จับได้' };
const QUAL = { rope: 1, scrap: 1, bucket: 1, flashlight: 1, net: 1, medkit: 1, flare: 2, charm: 2 };
const QN = ['ธรรมดา', 'ดี', 'หายาก', 'ล้ำค่า'];
const TOOLS = [['spear', 'หอก', 'โจมตีแรงขึ้น ตัดไม้ 2 เท่า'], ['shovel', 'พลั่ว', 'ขุดสมบัติตรงกากบาท'], ['torch', 'คบเพลิง', 'ให้แสงกลางคืน จุดประภาคาร'], ['raft', 'แพไม้ไผ่', 'ฝ่าพายุ พายเร็วขึ้น']];
const ITEMN = { bucket: 'ถังน้ำ', flashlight: 'ไฟฉาย', net: 'อวน', flare: 'พลุขอความช่วยเหลือ', medkit: 'ชุดปฐมพยาบาล', charm: 'เครื่องรางเก่า' };
const RICON = { rope: 'rope', shovel: 'shovel', spear: 'spear', torch: 'torch', raft: 'raft', camp: 'torch', charm: 'charm' };
const CHAPTERS = ['intro', 'wake', 's1', 's4', 's6', 's8', 's9', 's11', 's10'];
const KIND = ['สมบัติ', 'ภารกิจลับสำเร็จ', 'สมบัติในตำนาน'];

/* ================= UI sounds (own tiny WebAudio graph, respects the game's mute) ================= */
const SND = (() => {
 let ac = null, lastHover = 0;
 const ctx = () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { } if (ac && ac.state === 'suspended') ac.resume(); return ac };
 function tone(f, d, type = 'sine', v = .05, slide = 0, delay = 0) {
  const a = ctx(); if (!a || G.muted) return; const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02);
 }
 function noise(d, v = .05, f = 900, delay = 0) {
  const a = ctx(); if (!a || G.muted) return; const t = a.currentTime + delay, b = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; g.gain.value = v; s.connect(fl).connect(g).connect(a.destination); s.start(t);
 }
 return {
  hover() { const n = performance.now(); if (n - lastHover < 70) return; lastHover = n; tone(1250, .05, 'triangle', .018) },
  click() { tone(240, .11, 'sine', .09, -110); noise(.05, .05, 1800) },
  open() { tone(520, .09, 'triangle', .03, 160); noise(.12, .025, 600) },
  creak() { noise(.6, .05, 320); tone(140, .5, 'sawtooth', .012, 40) },
  fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, .5, 'triangle', .05, 0, .09 * i); tone(f * 2, .35, 'sine', .012, 0, .09 * i) }); [1568, 2093, 2637].forEach((f, i) => tone(f, .9, 'sine', .015, 0, .55 + i * .12)); noise(.8, .02, 6000, .45) },
 };
})();
const SEL = 'button, .mbtn, .rb, .tab, .chap, .click';
document.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest(SEL); if (b && !b.disabled && e.pointerType === 'mouse' && !(e.relatedTarget && b.contains(e.relatedTarget))) SND.hover() });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest(SEL); if (b && !b.disabled) SND.click() }, true);

/* ================= title menu ================= */
const menu = $('menu'), fader = $('fader');
fillIcons();
$('hFace').innerHTML = icon('hero0');
function fade(fn, ms = 650) { fader.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => fader.classList.remove('on'), 80) }, ms) }
function refreshMenu() {
 const s = G.hasSave();
 $('mLoad').disabled = !s; $('mSaveInfo').textContent = s ? `วันที่ ${s.dayN || 1} · สมบัติ ${(s.found || []).length}/12` : 'ยังไม่มีเกมที่บันทึก';
}
function screen(id, html) {
 const el = $(id); el.innerHTML = html; fillIcons(el); el.hidden = false; $('mMain').hidden = true;
 const f = el.querySelector('button:not([disabled])'); if (f) f.focus(); return el;
}
function backToMain() { ['sHeroes', 'sSettings', 'sBye'].forEach(i => $(i).hidden = true); $('mMain').hidden = false; refreshMenu() }
function beginGame() {
 fade(() => {
  menu.hidden = true; MenuScene.stop(); $('hud').hidden = false; $('ctrl').hidden = false; G.start();
 }, 700);
 menu.classList.add('out');
}
$('mNew').onclick = () => {
 const s = G.hasSave();
 if (!s) return beginGame();
 const el = screen('sBye', `<div class="card parch frame-corners"><h2>เริ่มการผจญภัยใหม่?</h2><div class="dlgtxt">เกมที่บันทึกไว้ (วันที่ ${s.dayN || 1} · สมบัติ ${(s.found || []).length}/12) จะถูกลบ<br><small>Relic ที่บันทึกขึ้น KUB Chain แล้วยังเป็นของคุณ</small></div>
  <div class="row"><button class="btn gold" id="cNew"><span data-i="play"></span>เริ่มใหม่</button><button class="btn teal" id="cBack">ยกเลิก</button></div></div>`);
 el.querySelector('#cBack').onclick = backToMain;
 el.querySelector('#cNew').onclick = () => { G.resetSave(); try { sessionStorage.setItem('isles_auto', '1') } catch (e) { } fade(() => location.reload(), 500) };
};
$('mLoad').onclick = () => { if (G.hasSave()) beginGame() };
$('mSet').onclick = () => { const el = screen('sSettings', `<div class="card parch frame-corners"><h2>ตั้งค่า</h2>${settingsHTML()}<div class="row"><button class="btn gold" id="sBack">กลับ</button></div></div>`); bindSettings(el); el.querySelector('#sBack').onclick = backToMain };
$('mExit').onclick = () => {
 G.save && G.started && G.save();
 const el = screen('sBye', `<div class="card parch frame-corners"><h2>ขอบคุณที่ร่วมผจญภัย</h2><div class="dlgtxt">ความคืบหน้าของคุณถูกบันทึกไว้แล้ว<br>ทะเลจะรอคุณกลับมา... <i>หัวใจแห่งหมู่เกาะยังรออยู่</i></div><div class="row"><button class="btn gold" id="bBack">กลับเมนูหลัก</button></div></div>`);
 el.querySelector('#bBack').onclick = backToMain; try { window.close() } catch (e) { }
};
function settingsHTML() {
 return `<div class="set" style="margin:10px auto 0">
  <label>เสียงประกอบและเสียงคลื่น<span class="seg"><button data-snd="1" class="${G.muted ? '' : 'on'}">เปิด</button><button data-snd="0" class="${G.muted ? 'on' : ''}">ปิด</button></span></label>
  <div class="keys">${touch() ? '<b>มือถือ</b><span>จอยซ้ายเดิน/พายเรือ · ปุ่มมือ = ใช้/โจมตี/ตกปลา · ค้อน = คราฟ · ปุ่มด้านขวา = แผนที่ กระเป๋า สมุด KUB เมนู</span>' :
  '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span>เดิน / พายเรือ</span><span><kbd>E</kbd><kbd>Space</kbd></span><span>ใช้ · โจมตี · ตกปลา</span><span><kbd>C</kbd> <kbd>I</kbd></span><span>คราฟ / กระเป๋า</span><span><kbd>N</kbd></span><span>แผนที่หมู่เกาะ</span><span><kbd>J</kbd></span><span>สมุดบันทึก & ภารกิจ</span><span><kbd>K</kbd></span><span>KUB Chain</span><span><kbd>M</kbd></span><span>ปิดเสียง</span><span><kbd>Esc</kbd></span><span>หยุดเกม / ปิดหน้าต่าง</span>'}</div>
  <label>ลบความคืบหน้าทั้งหมด<button class="btn sm" id="sReset">ลบเกมที่บันทึก</button></label></div>`;
}
function bindSettings(el) {
 el.querySelectorAll('[data-snd]').forEach(b => b.onclick = () => { if ((b.dataset.snd === '1') === G.muted) G.toggleMute(); el.querySelectorAll('[data-snd]').forEach(x => x.classList.toggle('on', x === b)) });
 const r = el.querySelector('#sReset'); if (r) r.onclick = () => { if (r.dataset.ok) { G.resetSave(); location.reload() } else { r.dataset.ok = 1; r.textContent = 'กดอีกครั้งเพื่อยืนยัน' } };
}

/* ================= windows (#panel) ================= */
const panel = $('panel'); let cur = null;
function openWin(name, title, ic, tabs, tab) {
 if (!$('ov').hidden || !G.started || G.phase === 'salvage') return false;
 cur = { name, tab };
 panel.innerHTML = `<div class="win parch"><div class="win-h"><h2>${icon(ic)}${title}</h2><div class="tabs">${(tabs || []).map(([k, n, i]) => `<button class="tab ${k === tab ? 'on' : ''}" data-tab="${k}">${icon(i)}<span>${n}</span></button>`).join('')}</div><button class="x" aria-label="ปิด">${icon('close')}</button></div><div class="win-b" id="winB"></div></div>`;
 panel.hidden = false; panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in');
 panel.querySelector('.x').onclick = closeWin;
 panel.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { cur.tab = b.dataset.tab; panel.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b)); render() });
 G.setPaused(true); render(); return true;
}
function closeWin() { panel.hidden = true; panel.innerHTML = ''; cur = null; if ($('ov').hidden && $('kubDrawer').hidden) G.setPaused(false) }
function render() { const b = $('winB'); if (!b || !cur) return; ({ bag: bagView, map: mapView, journal: journalView, settings: setView })[cur.name](b); fillIcons(b) }
panel.addEventListener('pointerdown', e => { if (e.target === panel) closeWin() });
function toggle(name, tab) {
 if (cur && cur.name === name && (!tab || cur.tab === tab)) return closeWin();
 if (cur) closeWin();
 if (name === 'bag') return openWin('bag', 'กระเป๋านักสำรวจ', 'bag', [['items', 'สิ่งของ', 'bag'], ['craft', 'คราฟ', 'hammer'], ['relics', 'สมบัติ', 'chest']], tab || 'items');
 if (name === 'map') return openWin('map', 'แผนที่หมู่เกาะ', 'map', null, 'map');
 if (name === 'journal') return openWin('journal', 'สมุดบันทึกของปู่', 'book', null, 'journal');
 if (name === 'settings') return openWin('settings', 'ตั้งค่า', 'gear', null, 'settings');
}

/* ---------- inventory / crafting / relics ---------- */
function card(ic, name, cnt, cls = '', tag = '', desc = '', q = -1) { return `<div class="icard ${cls}" title="${esc(name)}${desc ? ' · ' + esc(desc) : ''}">${q >= 0 ? `<span class="qb">${QN[q]}</span>` : ''}<div class="nm">${esc(name)}</div>${icon(ic)}${desc ? `<div class="ds">${esc(desc)}</div>` : ''}${cnt !== '' && cnt != null ? `<span class="cnt">${cnt}</span>` : ''}${tag ? `<div class="tag">${tag}</div>` : ''}</div>` }
const qc = k => 'r' + (QUAL[k] || 0);
function bagView(b) {
 const S = G.S;
 if (cur.tab === 'items') {
  const items = Object.keys(ITEMN).filter(k => S.items[k] > 0);
  b.innerHTML = `<div class="sec">${icon('wood')}วัตถุดิบ</div><div class="cards">${MATS.map(([k, n]) => card(k, n, 'x' + (S.inv[k] || 0), qc(k) + (S.inv[k] ? '' : ' off'), '', DESC[k], QUAL[k] || 0)).join('')}</div>
   <div class="sec">${icon('hammer')}เครื่องมือ</div><div class="cards">${TOOLS.map(([k, n, d]) => card(k, n, '', S.tools[k] ? 'r2' : 'r2 off locked', S.tools[k] ? 'พร้อมใช้' : 'ยังไม่ได้คราฟ', d, 2)).join('')}</div>
   <div class="sec">${icon('chest')}ของที่กู้จากเรือ</div>${items.length || S.fish ? `<div class="cards">${items.map(k => card(k, ITEMN[k], S.items[k] > 1 ? 'x' + S.items[k] : '', qc(k), '', DESC[k], QUAL[k] || 0)).join('')}${S.fish ? card('fish', 'ปลาที่จับได้', 'x' + S.fish, 'r0', '', DESC.fish, 0) : ''}</div>` : '<div class="empty">ยังไม่มี: ของจากลังบนเรือที่กำลังจมจะมาอยู่ที่นี่</div>'}`;
 } else if (cur.tab === 'craft') {
  b.innerHTML = `<div class="recipes">${G.RECIPES.map((r, i) => {
   const done = !!S.tools[r.id], ok = G.canMake(r) && !done;
   return `<div class="rcp ${done ? 'done' : ''}">${icon(RICON[r.id] || 'hammer')}<h4>${esc(strip(r.n))}</h4><div class="req">${Object.entries(r.need).map(([k, v]) => `<span class="${(S.inv[k] || 0) >= v ? '' : 'miss'}">${icon(k)}${S.inv[k] || 0}/${v}</span>`).join('')}</div><p>${esc(r.d)}</p>
    <button class="btn sm ${ok ? 'gold' : ''}" data-r="${i}" ${ok ? '' : 'disabled'}>${done ? 'มีแล้ว' : ok ? 'คราฟเลย' : 'วัตถุดิบไม่พอ'}</button></div>` }).join('')}</div>`;
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { const i = +x.dataset.r; G.craft(i); SND.open(); render(); fillIcons(b) });
 } else {
  const ids = Object.keys(G.SPOTS).map(Number);
  b.innerHTML = `<div class="sec">${icon('chest')}สมบัติและภารกิจลับ · ${S.found.length}/12</div><div class="cards">${ids.map(id => {
   const sp = G.SPOTS[id], f = S.found.includes(id), st = S.claimed.includes(id) ? 'บนเชนแล้ว' : S.pending.includes(id) ? 'รอบันทึกขึ้นเชน' : '';
   return f ? card('t' + id, sp.th, '', 'r' + sp.rar, st) : card('t' + id, '???', '', 'off locked secret', G.RAR[sp.rar]) }).join('')}</div>
   ${S.pending.length ? `<div class="row"><button class="btn gold" id="goChain">${icon('chain')}บันทึก ${S.pending.length} ชิ้นขึ้น KUB Chain</button></div>` : ''}`;
  const gc = b.querySelector('#goChain'); if (gc) gc.onclick = () => { closeWin(); openChain() };
 }
}

/* ---------- island map with fog of war ---------- */
function paper(c, w, h) {
 const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f3e2b8'); g.addColorStop(1, '#e2c68e'); c.fillStyle = g; c.fillRect(0, 0, w, h);
 let a = 9; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
 for (let i = 0; i < 2400; i++) { c.fillStyle = `rgba(${120 + r() * 60 | 0},${80 + r() * 40 | 0},30,${r() * .08})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3) }
 const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(110,60,15,.45)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
}
function islandShape(c, is, k, ox, oy, grow = 0) { c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, rr = G.rad(is, a) + grow, x = ox + (is.x + Math.cos(a) * rr) * k, y = oy + (is.y + Math.sin(a) * rr) * k; i ? c.lineTo(x, y) : c.moveTo(x, y) } c.closePath() }
function islandFill(is) { return is.i === 6 ? '#7d8a6a' : is.i === 5 ? '#9b8fd6' : is.kind === 'sand' ? '#e8d199' : is.kind === 'turtle' ? '#8a9a5b' : '#86b86a' }
const seenIsl = is => { const fog = G.fog, at = (x, y) => fog[Math.floor(y / 100) * G.FW + Math.floor(x / 100)]; return at(is.x, is.y) || [...Array(14).keys()].some(d => { const a = d / 14 * Math.PI * 2; return at(is.x + Math.cos(a) * is.r * .8, is.y + Math.sin(a) * is.r * .8) }) };
const ISKIND = { sand: 'เกาะทราย', turtle: 'เกาะเต่ายักษ์ (ดำน้ำได้)', mirage: 'เกาะภาพลวงตา' };
function paintMap(c, Wm, Hm, k) {
 const S = G.S, fog = G.fog;
 paper(c, Wm, Hm);
 c.fillStyle = 'rgba(70,160,170,.18)'; c.fillRect(0, 0, Wm, Hm);
 c.strokeStyle = 'rgba(110,70,30,.15)'; c.lineWidth = 1; for (let x = 0; x < Wm; x += 66) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, Hm); c.stroke() } for (let y = 0; y < Hm; y += 66) { c.beginPath(); c.moveTo(0, y); c.lineTo(Wm, y); c.stroke() }
 c.save(); c.translate(G.STORM.x * k, G.STORM.y * k); c.strokeStyle = 'rgba(60,50,90,.55)'; c.lineWidth = 3; c.setLineDash([10, 8]);
 for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, G.STORM.r * k * (1 - i * .12), i, i + 5.6); c.stroke() } c.setLineDash([]); c.restore();
 for (const is of G.ISL) {
  islandShape(c, is, k, 0, 0, 30); c.fillStyle = 'rgba(120,220,215,.45)'; c.fill();
  islandShape(c, is, k, 0, 0); c.fillStyle = '#ecd59e'; c.fill(); c.strokeStyle = '#5a3a1f'; c.lineWidth = 2; c.stroke();
  islandShape(c, is, k, 0, 0, -34); c.fillStyle = islandFill(is); c.fill();
  if (is.kind === 'mirage') { islandShape(c, is, k, 0, 0); c.setLineDash([5, 5]); c.strokeStyle = 'rgba(90,60,30,.6)'; c.stroke(); c.setLineDash([]) }
 }
 for (const e of G.ents) if (e.t === 'xmark' && G.xVisible(e) && (e.vis || e.lock)) { const x = e.x * k, y = e.y * k; c.strokeStyle = '#b5121b'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 7, y - 7); c.lineTo(x + 7, y + 7); c.moveTo(x + 7, y - 7); c.lineTo(x - 7, y + 7); c.stroke() }
 for (const p of S.camps.concat([{ x: G.ISL[0].x - 40, y: G.ISL[0].y + 40 }])) { c.fillStyle = '#ff9f1c'; c.strokeStyle = '#5a2a0a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x * k, p.y * k - 9); c.quadraticCurveTo(p.x * k + 7, p.y * k, p.x * k, p.y * k + 3); c.quadraticCurveTo(p.x * k - 7, p.y * k, p.x * k, p.y * k - 9); c.fill(); c.stroke() }
 const fc = document.createElement('canvas'); fc.width = G.FW; fc.height = G.FH; const fx = fc.getContext('2d'), im = fx.createImageData(G.FW, G.FH);
 for (let i = 0; i < fog.length; i++) { im.data[i * 4] = 214; im.data[i * 4 + 1] = 196; im.data[i * 4 + 2] = 150; im.data[i * 4 + 3] = fog[i] ? 0 : 245 }
 fx.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(fc, 0, 0, Wm, Hm);
 let a = 3; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
 for (let i = 0; i < 260; i++) { const x = r() * Wm, y = r() * Hm; if (fog[Math.floor(y / k / 100) * G.FW + Math.floor(x / k / 100)]) continue; const rr = 20 + r() * 40, g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,250,235,.35)'); g.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2) }
 c.textAlign = 'center'; c.font = '600 22px Mitr, sans-serif';
 for (const is of G.ISL) { const sn = seenIsl(is), y = (is.y - is.r) * k - 10; c.lineWidth = 4; c.strokeStyle = 'rgba(246,232,198,.9)'; c.strokeText(sn ? is.n : '???', is.x * k, y); c.fillStyle = sn ? '#4a2c15' : 'rgba(90,60,30,.6)'; c.fillText(sn ? is.n : '???', is.x * k, y) }
 c.font = '500 16px Mitr, sans-serif'; c.fillStyle = 'rgba(60,50,90,.85)'; c.fillText('เขตพายุ', G.STORM.x * k, (G.STORM.y + G.STORM.r) * k + 18);
 const px = S.x * k, py = S.y * k; c.fillStyle = 'rgba(255,214,90,.35)'; c.beginPath(); c.arc(px, py, 22, 0, 7); c.fill();
 c.save(); c.translate(px, py); c.rotate(S.a + Math.PI / 2); c.fillStyle = '#d62828'; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -14); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.fill(); c.stroke(); c.restore();
}
function mapOverlay(c, Wm, Hm) {
 c.save(); c.translate(Wm - 90, 92); c.fillStyle = 'rgba(246,232,198,.85)'; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.fill(); c.strokeStyle = '#5a3a1f'; c.lineWidth = 2; c.stroke();
 for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillStyle = i % 2 ? '#c98a22' : '#5a3a1f'; c.beginPath(); c.moveTo(0, i % 2 ? -32 : -52); c.lineTo(7, 0); c.lineTo(-7, 0); c.fill() }
 c.fillStyle = '#b5121b'; c.textAlign = 'center'; c.font = '700 18px Cinzel, serif'; c.fillText('N', 0, -66); c.restore();
 c.fillStyle = 'rgba(246,232,198,.92)'; c.strokeStyle = '#5a3a1f'; c.lineWidth = 2; c.beginPath(); c.roundRect(24, 22, 300, 58, 10); c.fill(); c.stroke();
 c.fillStyle = '#5a2e0c'; c.textAlign = 'left'; c.font = '600 26px Mitr, sans-serif'; c.fillText('หมู่เกาะลับ', 44, 61); c.font = '400 14px Sarabun, sans-serif'; c.fillText(`สำรวจแล้ว ${Math.round(G.fog.reduce((s, v) => s + v, 0) / G.fog.length * 100)}%`, 200, 60);
}
function mapView(b) {
 const S = G.S, Wm = 1320, Hm = 1000, k = Wm / G.WW, SC = 2;
 b.innerHTML = `<div class="mapwrap"><canvas id="bigmap" width="${Wm}" height="${Hm}"></canvas>
  <div class="mzoom"><button class="btn sm" data-z="in" aria-label="ซูมเข้า">+</button><button class="btn sm" data-z="out" aria-label="ซูมออก">−</button><button class="btn sm" data-z="me" aria-label="ไปที่ตำแหน่งของฉัน">${icon('compass')}</button></div>
  <div class="mtip" hidden></div>
  <div class="legend"><span>${icon('xmark')}สมบัติที่รู้ตำแหน่ง</span><span>${icon('torch')}กองไฟ (จุดเกิด)</span><span>${icon('compass')}ตำแหน่งของคุณ</span><span>${icon('hand')}ลาก = เลื่อน · ล้อเมาส์/จีบนิ้ว = ซูม · แตะเกาะ = ดูชื่อ</span></div></div>`;
 b.style.padding = '10px';
 const cv = $('bigmap'), c = cv.getContext('2d'), img = document.createElement('canvas'); img.width = Wm * SC; img.height = Hm * SC;
 const ic = img.getContext('2d'); ic.scale(SC, SC); paintMap(ic, Wm, Hm, k);
 const v = cur.view || (cur.view = { z: 1, x: 0, y: 0 });
 const clampV = () => { v.z = Math.max(1, Math.min(4, v.z)); v.x = Math.max(0, Math.min(Wm - Wm / v.z, v.x)); v.y = Math.max(0, Math.min(Hm - Hm / v.z, v.y)) };
 const draw = () => { clampV(); c.imageSmoothingQuality = 'high'; c.drawImage(img, v.x * SC, v.y * SC, Wm / v.z * SC, Hm / v.z * SC, 0, 0, Wm, Hm); mapOverlay(c, Wm, Hm) };
 const zoomAt = (f, mx, my) => { const wx = v.x + mx / v.z, wy = v.y + my / v.z; v.z *= f; clampV(); v.x = wx - mx / v.z; v.y = wy - my / v.z; draw() };
 const toC = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * Wm / r.width, (e.clientY - r.top) * Hm / r.height] };
 draw();
 const tip = b.querySelector('.mtip'), wrap = b.querySelector('.mapwrap');
 b.querySelectorAll('[data-z]').forEach(x => x.onclick = () => { tip.hidden = true; const z = x.dataset.z; if (z === 'in') zoomAt(1.5, Wm / 2, Hm / 2); else if (z === 'out') zoomAt(1 / 1.5, Wm / 2, Hm / 2); else { v.z = Math.max(v.z, 2.2); v.x = S.x * k - Wm / v.z / 2; v.y = S.y * k - Hm / v.z / 2; draw() } });
 cv.addEventListener('wheel', e => { e.preventDefault(); tip.hidden = true; const [mx, my] = toC(e); zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, mx, my) }, { passive: false });
 const pts = new Map(); let moved = 0, pinch = 0;
 cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, toC(e)); moved = 0; if (pts.size === 2) { const [p, q] = [...pts.values()]; pinch = Math.hypot(p[0] - q[0], p[1] - q[1]) } });
 cv.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; const n = toC(e), o = pts.get(e.pointerId); pts.set(e.pointerId, n);
  if (pts.size === 1) { const dx = n[0] - o[0], dy = n[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { v.x -= dx / v.z; v.y -= dy / v.z; tip.hidden = true; draw() } }
  else if (pts.size === 2) { const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); moved = 99; if (pinch) zoomAt(d / pinch, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); pinch = d }
 });
 const up = e => {
  if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
  if (moved > 6 || pts.size) return;
  const [mx, my] = toC(e), wx = (v.x + mx / v.z) / k, wy = (v.y + my / v.z) / k;
  const is = G.ISL.find(i => { const d = Math.hypot(wx - i.x, wy - i.y); return d < G.rad(i, Math.atan2(wy - i.y, wx - i.x)) + 60 });
  if (!is) { tip.hidden = true; return }
  const sn = seenIsl(is), here = Math.hypot(S.x - is.x, S.y - is.y) < is.r + 80;
  const xs = G.ents.filter(x => x.t === 'xmark' && G.xVisible(x) && (x.vis || x.lock) && Math.hypot(x.x - is.x, x.y - is.y) < is.r + 40).length;
  tip.innerHTML = `<b>${sn ? esc(is.n) : '??? เกาะที่ยังไม่ได้สำรวจ'}</b><span>${sn ? (ISKIND[is.kind] || 'เกาะป่า') + (xs ? ` · ${icon('xmark')} ${xs} จุด` : '') : 'แล่นเรือไปให้ใกล้เพื่อเปิดแผนที่'}${here ? ' · คุณอยู่ที่นี่' : ''}</span>`;
  const r = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
  tip.style.left = (e.clientX - wr.left) + 'px'; tip.style.top = (e.clientY - wr.top) + 'px'; tip.hidden = false; SND.hover();
 };
 cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = 0 });
}

/* ---------- journal & quest ---------- */
function chapterTitle() { const seen = G.S.seen; let k = null; for (const c of CHAPTERS) if (c !== 's10' && seen.includes(c)) k = c; return k ? strip(G.STORY[k][0]) : 'บทนำ · ทะเลของปู่' }
function journalView(b) {
 const seen = G.S.seen, have = CHAPTERS.filter(c => seen.includes(c));
 if (!cur.page || !seen.includes(cur.page)) cur.page = have[have.length - 1] || null;
 const idx = have.indexOf(cur.page), dir = cur.turn || ''; cur.turn = '';
 b.innerHTML = `<div class="book"><div class="chapters">${CHAPTERS.map(c => seen.includes(c) ? `<button class="chap ${c === cur.page ? 'on' : ''}" data-c="${c}">${icon('scroll')}${esc(strip(G.STORY[c][0]))}</button>` : `<div class="chap lock">${icon('lock')}บทที่ยังไม่ปลดล็อก</div>`).join('')}</div>
  <div class="spread ${dir}"><div class="lp"><div class="pn">บันทึกหน้า ${idx + 1} / ${have.length || 1}</div>${icon(cur.page === 's10' ? 'gem' : idx % 2 ? 'compass' : 'map', 'pic')}<h3>${cur.page ? esc(strip(G.STORY[cur.page][0])) : 'หน้าว่าง'}</h3><div class="orn"></div>
    <div class="goal">${icon('quest')} ภารกิจตอนนี้<br>${esc(G.objective())}</div></div>
   <div class="rp"><div class="txt">${cur.page ? G.STORY[cur.page][1] : 'เรื่องราวจะถูกบันทึกเมื่อคุณผจญภัย'}</div><div class="sig">— บันทึกของปู่</div></div>
   <button class="pg prev" aria-label="หน้าก่อน" ${idx > 0 ? '' : 'disabled'}>‹</button><button class="pg next" aria-label="หน้าถัดไป" ${idx < have.length - 1 ? '' : 'disabled'}>›</button></div></div>`;
 b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { const ni = have.indexOf(x.dataset.c); cur.turn = ni < idx ? 'back' : 'fwd'; cur.page = x.dataset.c; render() });
 b.querySelector('.pg.prev').onclick = () => turnPage(-1); b.querySelector('.pg.next').onclick = () => turnPage(1);
 if (dir) turnSnd();
}
function turnSnd() { /* soft paper rustle */ SND.open() }
function turnPage(d) { if (!cur || cur.name !== 'journal') return; const have = CHAPTERS.filter(c => G.S.seen.includes(c)), i = have.indexOf(cur.page) + d; if (i < 0 || i >= have.length) return; cur.page = have[i]; cur.turn = d > 0 ? 'fwd' : 'back'; render() }
function setView(b) { b.innerHTML = settingsHTML(); b.querySelector('.set').style.margin = '0 auto'; bindSettings(b) }

/* ================= KUB Chain drawer ================= */
function openChain() { if (!$('ov').hidden || !G.started) return; if (cur) closeWin(); $('kubDrawer').hidden = false; G.setPaused(true) }
function closeChain() { $('kubDrawer').hidden = true; if ($('ov').hidden && !cur) G.setPaused(false) }
$('kClose').onclick = closeChain;

/* ================= treasure discovery cinematic ================= */
let trT = 0, trR = 0;
function treasure(id) {
 const sp = G.SPOTS[id], el = $('treasure'), col = G.RARC[sp.rar];
 el.style.setProperty('--tc', col); el.className = 'chest';
 el.innerHTML = `<div class="rays"></div><div class="flash"></div><div class="box">${icon('chest')}<i class="leak"></i></div><div class="relic">${icon('t' + id)}</div><div class="kind">${KIND[sp.kind] || 'สมบัติ'}</div><h2>${esc(sp.th)}</h2>
  <div class="rar">${Array.from({ length: sp.rar + 1 }, () => icon('star')).join('')}</div>
  <div class="hint">${esc(G.RAR[sp.rar])} · เปิดแผง KUB Chain (ปุ่มโซ่) เพื่อบันทึกเป็น Relic NFT${sp.sol ? ' · ต้องเชื่อม Solana ก่อน' : ''}${sp.ticket ? ' · ต้องมีตั๋วเรือ' : ''}</div><div class="tap">แตะเพื่อเล่นต่อ</div>`;
 for (let i = 0; i < 30; i++) { const s = document.createElement('i'); s.className = 'spark'; s.style.left = (30 + Math.random() * 40) + '%'; s.style.top = (40 + Math.random() * 30) + '%'; s.style.animationDuration = (1.8 + Math.random() * 2.4) + 's'; s.style.animationDelay = (1.2 + Math.random() * 1.2) + 's'; el.append(s) }
 el.hidden = false; document.body.classList.add('tr-on'); clearTimeout(trT); clearTimeout(trR);
 SND.creak(); trR = setTimeout(reveal, 1250);
 const q = $('hQuest'); q.classList.remove('flash'); void q.offsetWidth; q.classList.add('flash');
}
function reveal() { const el = $('treasure'); if (el.hidden || el.classList.contains('open')) return; clearTimeout(trR); el.classList.add('open'); SND.fanfare(); clearTimeout(trT); trT = setTimeout(closeTreasure, 5600) }
function closeTreasure() { clearTimeout(trT); clearTimeout(trR); $('treasure').hidden = true; document.body.classList.remove('tr-on'); const o = $('ov'); if (!o.hidden) { o.classList.remove('in'); void o.offsetWidth; o.classList.add('in') } }
function tapTreasure() { $('treasure').classList.contains('open') ? closeTreasure() : reveal() }
$('treasure').addEventListener('pointerdown', tapTreasure);

/* ================= pause ================= */
function pause() {
 if (!G.started || G.phase === 'salvage' || !$('ov').hidden) return;
 G.dialog('หยุดเกมชั่วคราว', 'เกมบันทึกอัตโนมัติทุกครั้งที่พักที่กองไฟ และทุก 10 วินาที', [
  { l: 'เล่นต่อ' }, { l: 'ตั้งค่า', f: () => toggle('settings') }, { l: 'กลับเมนูหลัก', alt: 1, f: () => { G.save(); fade(() => location.reload(), 500) } }]);
}

/* ================= HUD ================= */
const hud = $('hud'); let tAcc = 1, lastBar = '', lastCnt = {};
function setBar(id, wrap, v) { const b = $(id); const s = `scaleX(${Math.max(0, Math.min(1, v / 100)).toFixed(3)})`; if (b.style.transform !== s) b.style.transform = s; $(wrap).classList.toggle('low', v < 25); txt('n' + id.slice(1), String(Math.max(0, Math.round(v)))) }
function txt(id, v) { const e = $(id); if (e.textContent !== v) e.textContent = v }
function hotbar(S) {
 const sig = MATS.map(([k]) => S.inv[k] || 0).join() + '|' + TOOLS.map(([k]) => S.tools[k] ? 1 : 0).join();
 if (sig === lastBar) return; lastBar = sig;
 const hb = $('hBar'), mats = MATS.filter(([k]) => S.inv[k] > 0), tools = TOOLS.filter(([k]) => S.tools[k]);
 hb.hidden = !mats.length && !tools.length;
 hb.innerHTML = mats.map(([k, n]) => `<div class="slot" data-k="${k}" title="${n}">${icon(k)}<b>${S.inv[k]}</b></div>`).join('') + (mats.length && tools.length ? '<i class="hb-sep"></i>' : '') +
  tools.map(([k, n]) => `<div class="slot tool" title="${n}">${icon(k)}</div>`).join('');
 for (const [k] of MATS) { const v = S.inv[k] || 0; if (lastCnt[k] != null && v > lastCnt[k]) { const s = hb.querySelector(`[data-k="${k}"]`); if (s) s.classList.add('bump') } lastCnt[k] = v }
}
function prompt() {
 const n = G.near, el = $('hPrompt'); let t = '';
 if (!G.paused && G.phase !== 'salvage') { if (n && G.PROMPT[n.t]) t = G.PROMPT[n.t]; else if (!n && G.boat && !G.fish) t = 'ตกปลา'; else if (G.fish && G.fish.st === 'bite') t = 'ดึงเบ็ดเลย!' }
 if (!t) { el.hidden = true; el.dataset.t = ''; return }
 if (el.dataset.t === t) return; el.dataset.t = t; el.hidden = false;
 el.innerHTML = `<span class="key">${touch() ? icon('hand') : 'E'}</span>${esc(t)}`;
}
const mini = $('mini'), mc = mini.getContext('2d');
function minimap(S) {
 const Wd = mini.width, R = Wd / 2, view = 1500, k = R / view;
 mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, Wd, Wd);
 const g = mc.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, '#1d93a8'); g.addColorStop(1, '#0a4a63'); mc.fillStyle = g; mc.fillRect(0, 0, Wd, Wd);
 mc.save(); mc.beginPath(); mc.arc(R, R, R, 0, 7); mc.clip(); mc.translate(R - S.x * k, R - S.y * k);
 mc.strokeStyle = 'rgba(200,200,255,.6)'; mc.setLineDash([6, 6]); mc.lineWidth = 2; mc.beginPath(); mc.arc(G.STORM.x * k, G.STORM.y * k, G.STORM.r * k, 0, 7); mc.stroke(); mc.setLineDash([]);
 for (const is of G.ISL) {
  if (Math.abs(is.x - S.x) > view + is.r * 1.3 || Math.abs(is.y - S.y) > view + is.r * 1.3) continue;
  if (is.kind === 'turtle' && is.dive > .5) continue;
  const sh = grow => { mc.beginPath(); for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2, rr = (G.rad(is, a) + grow) * k; i ? mc.lineTo(is.x * k + Math.cos(a) * rr, is.y * k + Math.sin(a) * rr) : mc.moveTo(is.x * k + Math.cos(a) * rr, is.y * k + Math.sin(a) * rr) } mc.closePath() };
  sh(40); mc.fillStyle = 'rgba(140,235,225,.5)'; mc.fill(); sh(0); mc.fillStyle = '#ecd59e'; mc.fill(); sh(-34); mc.fillStyle = islandFill(is); mc.fill();
 }
 for (const e of G.ents) if (e.t === 'xmark' && G.xVisible(e) && (e.vis || e.lock) && Math.abs(e.x - S.x) < view && Math.abs(e.y - S.y) < view) { const x = e.x * k, y = e.y * k; mc.strokeStyle = '#d62828'; mc.lineWidth = 3; mc.beginPath(); mc.moveTo(x - 5, y - 5); mc.lineTo(x + 5, y + 5); mc.moveTo(x + 5, y - 5); mc.lineTo(x - 5, y + 5); mc.stroke() }
 mc.restore();
 mc.save(); mc.translate(R, R); mc.rotate(S.a + Math.PI / 2); mc.fillStyle = '#ffe14d'; mc.strokeStyle = '#2b1a0c'; mc.lineWidth = 2.5; mc.beginPath(); mc.moveTo(0, -12); mc.lineTo(8, 9); mc.lineTo(0, 4); mc.lineTo(-8, 9); mc.closePath(); mc.fill(); mc.stroke(); mc.restore();
}
function puzzle(S) {
 const el = $('puzzle'), is = G.ISL[3];
 const show = !S.totem && G.phase !== 'salvage' && Math.hypot(S.x - is.x, S.y - is.y) < is.r + 60;
 if (!show) { el.hidden = true; return }
 const tot = G.ents.filter(e => e.t === 'totem').sort((a, b) => a.k - b.k), ic = ['torch', 'water', 'fiber', 'star'];
 const sig = tot.map(t => t.on ? 1 : 0).join(); if (!el.hidden && el.dataset.s === sig) return; el.dataset.s = sig; el.hidden = false;
 el.innerHTML = `<h4>ปริศนาหินโทเท็ม</h4><div class="riddle">"เริ่มที่ไฟ จบที่น้ำ · ใบไม้ไม่เคยเดินตามหลังทอง"</div><div class="tablets">${tot.map(t => `<div class="tablet ${t.on ? 'on' : ''}" style="--tc:${t.col}">${icon(ic[t.k])}${esc(t.name)}<div class="n">${t.on ? 'ลำดับที่ ' + (G.TOTEM_ORDER.indexOf(t.k) + 1) : 'เหยียบเพื่อจุด'}</div></div>`).join('')}</div>`;
}
function tick(dt) {
 if (!G.started) return;
 hud.classList.toggle('salv', G.phase === 'salvage');
 tAcc += dt; if (tAcc < .1) return; tAcc = 0;
 const S = G.S;
 setBar('hHp', 'vHp', S.hp); setBar('hFood', 'vFood', S.food); setBar('hWater', 'vWater', S.water);
 txt('hDay', 'วันที่ ' + S.dayN);
 const night = G.isNight(), ck = $('hClock'); if (ck.dataset.n !== String(night)) { ck.dataset.n = night; ck.innerHTML = icon(night ? 'moon' : 'sun') }
 const tre = $('hTre'), ts = `${S.found.length}/12`; if (tre.dataset.v !== ts) { tre.dataset.v = ts; tre.innerHTML = icon('chest') + ts }
 const cl = $('hClaim'), pn = S.pending.length; if (cl.dataset.v !== String(pn)) { cl.dataset.v = pn; cl.hidden = !pn; cl.innerHTML = icon('chain') + `บันทึกขึ้นเชน ${pn}`; $('hChainBadge').hidden = !pn; $('hChainBadge').textContent = pn }
 txt('hChap', chapterTitle()); txt('hObj', G.objective());
 hotbar(S); prompt(); minimap(S); puzzle(S);
}

/* ================= input & buttons ================= */
function key(e) {
 if (!G.started) return;
 if (e.code === 'Escape') { if (!$('treasure').hidden) return closeTreasure(); if (!$('kubDrawer').hidden) return closeChain(); if (cur) return closeWin(); return pause() }
 if (G.phase === 'salvage') return;
 if (!$('treasure').hidden && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) return tapTreasure();
 if (cur && cur.name === 'journal' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return turnPage(e.code === 'ArrowRight' ? 1 : -1);
 if (e.code === 'KeyC') toggle('bag', 'craft'); else if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); toggle('bag', 'items') }
 else if (e.code === 'KeyN') toggle('map'); else if (e.code === 'KeyJ') toggle('journal');
 else if (e.code === 'KeyK') { $('kubDrawer').hidden ? openChain() : closeChain() }
}
$('hMap').onclick = () => toggle('map'); $('hMini').onclick = () => toggle('map');
$('hBag').onclick = () => toggle('bag', 'items'); $('hBook').onclick = () => toggle('journal'); $('hQuest').onclick = () => toggle('journal');
$('hChain').onclick = () => $('kubDrawer').hidden ? openChain() : closeChain(); $('hClaim').onclick = openChain;
$('hPause').onclick = pause;
// collapsible quest card (remembered)
const qMin = v => { $('hQuest').classList.toggle('min', v); try { localStorage.setItem('isles_qmin', v ? 1 : 0) } catch (e) { } };
try { if (localStorage.getItem('isles_qmin') === '1') $('hQuest').classList.add('min') } catch (e) { }
$('hQx').addEventListener('click', e => { e.stopPropagation(); qMin(!$('hQuest').classList.contains('min')) });
// touch: press-and-hold a button to see what it does
const tipEl = document.createElement('div'); tipEl.id = 'holdTip'; tipEl.hidden = true; document.getElementById('app').append(tipEl);
let holdT = 0, tipT = 0, held = null;
const TIPS = { hMap: 'แผนที่หมู่เกาะ', hBag: 'กระเป๋า & คราฟ', hBook: 'สมุดบันทึก & ภารกิจ', hChain: 'บันทึกสมบัติขึ้น KUB Chain', hPause: 'เมนู / หยุดเกม', bCraft: 'คราฟของ', hMini: 'เปิดแผนที่ใหญ่', hQuest: 'ภารกิจตอนนี้ (แตะเพื่อเปิดสมุด)' };
document.addEventListener('pointerdown', e => {
 const b = e.target.closest && e.target.closest('#hud .rb, #bCraft, #hMini, #hQuest'); if (!b || e.pointerType === 'mouse') return;
 held = null; clearTimeout(holdT); holdT = setTimeout(() => {
  held = b; const r = b.getBoundingClientRect(); tipEl.textContent = TIPS[b.id] || b.title || b.getAttribute('aria-label') || ''; tipEl.hidden = false;
  const tw = tipEl.offsetWidth, left = Math.max(8, Math.min(innerWidth - tw - 8, r.left + r.width / 2 - tw / 2)), top = r.top > 70 ? r.top - 46 : r.bottom + 10;
  tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px'; navigator.vibrate && navigator.vibrate(12); clearTimeout(tipT); tipT = setTimeout(() => tipEl.hidden = true, 1800);
 }, 420);
}, true);
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => clearTimeout(holdT), true));
document.addEventListener('click', e => { if (held && held.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); held = null } }, true);
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#hud, #ctrl')) e.preventDefault() });

window.UI = { tick, key, toggle, treasure, dialogClosed() { }, openChain, closeWin };

/* ================= boot ================= */
refreshMenu();
let auto = false; try { auto = sessionStorage.getItem('isles_auto') === '1'; sessionStorage.removeItem('isles_auto') } catch (e) { }
if (auto) { menu.hidden = true; $('hud').hidden = false; $('ctrl').hidden = false; fader.classList.add('on'); G.start(); setTimeout(() => fader.classList.remove('on'), 300) }
else { MenuScene.start($('menuBg')); $('mNew').focus() }
})();
