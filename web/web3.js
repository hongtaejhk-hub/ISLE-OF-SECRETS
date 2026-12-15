/* Secret Isles - KUB Chain + Solana bridge for the game. Uses ethers v6 (UMD) and tweetnacl. */
(() => {
'use strict';
const CFG = window.ISLES_CONFIG;
const $ = id => document.getElementById(id);
const ABI = [
 'function claim(uint16[] ids,string[] codes)',
 'function buyTicket()', 'function revive()', 'function linkSolana(string solana,bytes signature)',
 'function pot() view returns (uint128)', 'function ticketPrice() view returns (uint96)', 'function revivePrice() view returns (uint96)',
 'function hasTicket(address) view returns (bool)', 'function solanaOf(address) view returns (string)',
 'function explorer(address) view returns (uint32 score,uint16 found,uint16 firsts,bool ticket,uint32 revives,string solana,uint256 relicCount)',
 'function foundMask(address) view returns (uint16[])',
 'function leaderboard() view returns (address[] who,uint32[] scores,uint16[] counts)',
 'function relicsOf(address) view returns (uint256[] ids,(uint16 spot,uint8 kind,uint8 rarity,uint8 island,bool first,uint64 at)[] list)',
 'function tokenURI(uint256) view returns (string)',
 'function legendPaid() view returns (bool)', 'function legendWinner() view returns (address)',
 'function getSpot(uint16) view returns ((bytes32 codeHash,uint8 kind,uint8 rarity,uint16 points,uint8 island,bool needSolana,bool needTicket,bool exists,address first,uint32 finds,string name))',
 'event Found(address indexed explorer,uint16 indexed spot,uint256 relicId,bool first,uint32 points)',
];
const ERC20 = ['function balanceOf(address) view returns (uint256)', 'function allowance(address,address) view returns (uint256)', 'function approve(address,uint256) returns (bool)', 'function decimals() view returns (uint8)'];

let read = null, rpcIdx = 0, game = null, usdtR = null;
let eip = null, browser = null, signer = null, me = null, state = { ticket: false, solana: '' };
const wallets = new Map();

const short = a => a ? a.slice(0, 6) + '…' + a.slice(-4) : '';
const usd = v => (Number(v) / 10 ** (CFG ? CFG.usdtDecimals : 6)).toLocaleString('en-US', { maximumFractionDigits: 2 });
const txLink = h => CFG && CFG.explorer ? `${CFG.explorer}/tx/${h}` : '';
function setStatus(t, cls = '') { const s = $('kStatus'); s.textContent = t; s.className = cls }
function link(el, h) { const u = txLink(h); el.textContent = ''; if (!u) { el.textContent = h; return } const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'ดูธุรกรรมบน KubScan ↗'; el.append(a) }
function errMsg(e) {
 if (!e) return 'เกิดข้อผิดพลาด';
 if (e.code === 'ACTION_REJECTED' || e.code === 4001 || /reject|denied|cancel/i.test(e.message || '')) return 'คุณกดยกเลิกในกระเป๋า';
 const r = e.reason || e.shortMessage || e.message || String(e);
 const map = { 'wrong code': 'รหัสสมบัติไม่ถูกต้อง', 'already found': 'บันทึกสมบัตินี้ไปแล้ว', 'link Solana first': 'ต้องเชื่อม Solana (Phantom) ก่อน', 'ferry ticket required': 'ต้องมีตั๋วเรือก่อน', 'already has ticket': 'คุณมีตั๋วอยู่แล้ว', 'transfer amount exceeds balance': 'USDT ไม่พอ', 'insufficient funds': 'KUB ไม่พอจ่ายค่าแก๊ส' };
 for (const k in map) if (r.includes(k)) return map[k];
 return r.slice(0, 140);
}

/* ---------- providers ---------- */
function makeRead() { read = new ethers.JsonRpcProvider(CFG.rpc[rpcIdx], CFG.chainId, { staticNetwork: true }); game = new ethers.Contract(CFG.game, ABI, read); usdtR = new ethers.Contract(CFG.usdt, ERC20, read) }
async function rpc(fn) {
 for (let t = 0; t < CFG.rpc.length; t++) { try { return await fn() } catch (e) { if (e && (e.code === 'CALL_EXCEPTION' || e.code === 'BAD_DATA')) throw e; rpcIdx = (rpcIdx + 1) % CFG.rpc.length; makeRead() } }
 return fn();
}
async function legacy() { const fd = await rpc(() => read.getFeeData()); return { type: 0, gasPrice: fd.gasPrice } } // KUB: legacy tx, gasPrice from chain

window.addEventListener('eip6963:announceProvider', e => { const d = e.detail; if (d && d.info && d.provider) { wallets.set(d.info.uuid, d); renderWallets() } });
function renderWallets() {
 const box = $('kWallets'); if (!box) return; box.textContent = '';
 const list = [...wallets.values()].sort((a, b) => (b.info.rdns === 'com.kubwallet') - (a.info.rdns === 'com.kubwallet'));
 for (const w of list) { const b = document.createElement('button'); b.className = 'wbtn'; const img = document.createElement('img'); if (/^data:image\//.test(w.info.icon || '')) img.src = w.info.icon; img.alt = ''; b.append(img, document.createTextNode(' ' + w.info.name)); b.onclick = () => connect(w.provider); box.append(b) }
 if (!list.length && window.ethereum) { const b = document.createElement('button'); b.className = 'wbtn'; b.textContent = '🔗 เชื่อมกระเป๋า'; b.onclick = () => connect(window.ethereum); box.append(b) }
 if (!list.length && !window.ethereum) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'ไม่พบกระเป๋า: เปิดหน้านี้ในแอป KUB Wallet หรือ MetaMask (เบราว์เซอร์ในแอป)'; box.append(p) }
}

async function connect(p) {
 try {
  eip = p; setStatus('กำลังเชื่อมกระเป๋า…');
  await p.request({ method: 'eth_requestAccounts' });
  const hex = '0x' + CFG.chainId.toString(16);
  try { await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hex }] }) }
  catch (e) {
   if (e.code === 4902 || /Unrecognized|not added/i.test(e.message || '')) await p.request({ method: 'wallet_addEthereumChain', params: [{ chainId: hex, chainName: CFG.chainName, nativeCurrency: { name: 'KUB', symbol: 'KUB', decimals: 18 }, rpcUrls: CFG.rpc, blockExplorerUrls: CFG.explorer ? [CFG.explorer] : [] }] });
   else throw e;
  }
  browser = new ethers.BrowserProvider(p, 'any'); browser.pollingInterval = 1500; signer = await browser.getSigner(); me = await signer.getAddress();
  p.on && p.on('accountsChanged', () => location.reload()); p.on && p.on('chainChanged', () => location.reload());
  $('kConnect').hidden = true; $('kMe').hidden = false; $('kAddr').textContent = short(me);
  setStatus('เชื่อมแล้ว ✓', 'ok'); await refresh();
 } catch (e) { setStatus(errMsg(e), 'err') }
}

/* ---------- reads ---------- */
let refreshing = false;
async function refresh() {
 if (!CFG || refreshing) return; refreshing = true;
 try {
  const [pot, lb, legend] = await Promise.all([rpc(() => game.pot()), rpc(() => game.leaderboard()), rpc(() => game.legendPaid())]);
  $('kPot').textContent = usd(pot) + ' USDT' + (legend ? ' (หัวใจแห่งหมู่เกาะถูกค้นพบแล้ว)' : '');
  const ol = $('kBoard'); ol.textContent = '';
  if (!lb.who.length) { const li = document.createElement('li'); li.textContent = 'ยังไม่มีใคร ลองเป็นคนแรก!'; ol.append(li) }
  lb.who.forEach((w, i) => { const li = document.createElement('li'); li.textContent = `${short(w)}${me && w.toLowerCase() === me.toLowerCase() ? ' (คุณ)' : ''} · ${lb.scores[i]} แต้ม · สมบัติ ${lb.counts[i]}`; ol.append(li) });
  if (me) {
   const [ex, kub, bal, mask] = await Promise.all([rpc(() => game.explorer(me)), rpc(() => read.getBalance(me)), rpc(() => usdtR.balanceOf(me)), rpc(() => game.foundMask(me))]);
   state.ticket = ex.ticket; state.solana = ex.solana;
   $('kBal').textContent = `${Number(ethers.formatEther(kub)).toFixed(4)} KUB · ${usd(bal)} USDT`;
   $('kStats').textContent = `🏆 ${ex.score} แต้ม · สมบัติบนเชน ${ex.found} · ค้นพบคนแรก ${ex.firsts} · Relic ${ex.relicCount}`;
   $('kTicket').textContent = ex.ticket ? '🎫 มีตั๋วเรือแล้ว: ฝ่าพายุไปเกาะต้องสาปได้ (ต้องมีแพด้วย)' : '🎫 ยังไม่มีตั๋วเรือข้ามพายุ';
   $('kBuyTicket').hidden = ex.ticket;
   $('kSol').textContent = ex.solana ? '◎ เชื่อม Solana แล้ว: ' + short(ex.solana) : '◎ ยังไม่ได้เชื่อม Solana';
   $('kLinkSol').textContent = ex.solana ? 'เปลี่ยนกระเป๋า Phantom' : '◎ เชื่อม Phantom (ปลดล็อกเกาะโซลานา)';
   const onChain = mask.map(Number);
   const already = window.ISLES.pending().filter(i => onChain.includes(i)); if (already.length) window.ISLES.markClaimed(already);
   window.ISLES.setChain({ ticket: ex.ticket, solana: !!ex.solana, connected: true });
   await relics();
  }
  renderPending();
 } catch (e) { console.warn(e); setStatus('อ่านข้อมูลจากเชนไม่ได้ชั่วคราว (RPC) จะลองใหม่', 'err') }
 finally { refreshing = false }
}
async function relics() {
 const r = await rpc(() => game.relicsOf(me)); const box = $('kRelics');
 if (box.dataset.n === String(r.ids.length)) return; box.dataset.n = r.ids.length; box.textContent = '';
 if (!r.ids.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'ยังไม่มี Relic: ขุดสมบัติในเกมแล้วกดบันทึกขึ้นเชน'; box.append(p); return }
 for (const id of [...r.ids].slice(-12).reverse()) {
  try {
   const uri = await rpc(() => game.tokenURI(id)); if (!uri.startsWith('data:application/json;base64,')) continue;
   const j = JSON.parse(atob(uri.split(',')[1])); const card = document.createElement('div'); card.className = 'relic';
   const img = document.createElement('img'); if (typeof j.image === 'string' && j.image.startsWith('data:image/svg+xml;base64,')) img.src = j.image; img.alt = String(j.name || '');
   const cap = document.createElement('span'); cap.textContent = String(j.name || '#' + id); card.append(img, cap); box.append(card);
  } catch (e) { }
 }
}

/* ---------- writes ---------- */
async function ensureUsdt(amount) {
 const t = new ethers.Contract(CFG.usdt, ERC20, signer);
 const [bal, al] = await Promise.all([rpc(() => usdtR.balanceOf(me)), rpc(() => usdtR.allowance(me, CFG.game))]);
 if (bal < amount) throw new Error(`USDT ไม่พอ: ต้องใช้ ${usd(amount)} USDT`);
 if (al < amount) { setStatus('ขั้นที่ 1/2: อนุญาตให้เกมใช้ USDT…'); const tx = await t.approve(CFG.game, amount * 10n, await legacy()); await tx.wait() }
}
async function send(label, fn) {
 const g = new ethers.Contract(CFG.game, ABI, signer);
 setStatus(label + '… ยืนยันในกระเป๋า'); const tx = await fn(g, await legacy());
 setStatus(label + '… รอยืนยันบนเชน'); const rc = await tx.wait(); setStatus(label + ' สำเร็จ ✓', 'ok'); link($('kLast'), rc.hash);
 setTimeout(refresh, 1500); return rc;
}
function code(id) { const k = Uint8Array.from(atob(CFG.k), c => c.charCodeAt(0)), b = Uint8Array.from(atob(CFG.c[id]), c => c.charCodeAt(0)); return new TextDecoder().decode(b.map((x, i) => x ^ k[i % k.length])) }
async function claimAll() {
 if (!signer) return setStatus('เชื่อมกระเป๋าก่อน', 'err');
 let ids = window.ISLES.pending(); if (!ids.length) return setStatus('ยังไม่มีสมบัติรอบันทึก');
 const S = window.ISLES.spots;
 const blockedSol = ids.filter(i => S[i].sol && !state.solana), blockedT = ids.filter(i => S[i].ticket && !state.ticket);
 ids = ids.filter(i => !blockedSol.includes(i) && !blockedT.includes(i));
 if (blockedSol.length) window.ISLES.toast('ปริซึมโซลานา: เชื่อม Phantom ก่อนจึงบันทึกได้', '#c77dff');
 if (!ids.length) return setStatus('สมบัติที่เหลือต้องเชื่อม Solana หรือมีตั๋วก่อน', 'err');
 try { const rc = await send(`บันทึกสมบัติ ${ids.length} ชิ้นขึ้นเชน`, (g, o) => g.claim(ids, ids.map(code), o)); window.ISLES.markClaimed(ids); window.ISLES.toast('📜 บันทึกขึ้น KUB Chain แล้ว! ได้รับ Relic NFT', '#ffd60a'); return rc }
 catch (e) { setStatus(errMsg(e), 'err') }
}
async function buyTicket() {
 if (!signer) return setStatus('เชื่อมกระเป๋าก่อน', 'err');
 try { const p = await rpc(() => game.ticketPrice()); await ensureUsdt(p); await send('ซื้อตั๋วเรือ', (g, o) => g.buyTicket(o)); window.ISLES.setChain({ ticket: true }); window.ISLES.toast('🎫 ได้ตั๋วเรือแล้ว! ฝ่าพายุไปเกาะต้องสาปได้', '#ffd60a') }
 catch (e) { setStatus(errMsg(e), 'err') }
}
async function revive() {
 if (!signer) throw new Error('ยังไม่ได้เชื่อมกระเป๋า');
 try { const p = await rpc(() => game.revivePrice()); await ensureUsdt(p); return await send('ชุบชีวิต', (g, o) => g.revive(o)) }
 catch (e) { const m = errMsg(e); setStatus(m, 'err'); const x = new Error(m); x.short = m; throw x }
}
async function linkSolana() {
 if (!signer) return setStatus('เชื่อมกระเป๋า KUB ก่อน', 'err');
 const ph = (window.phantom && window.phantom.solana) || (window.solana && window.solana.isPhantom ? window.solana : null);
 if (!ph) { setStatus('ไม่พบ Phantom: ติดตั้ง Phantom หรือเปิดหน้านี้ในแอป Phantom', 'err'); window.open('https://phantom.app/', '_blank', 'noopener'); return }
 try {
  setStatus('เชื่อม Phantom…'); const r = await ph.connect(); const pk = r.publicKey || ph.publicKey; const sol = pk.toBase58();
  const msg = new TextEncoder().encode(`Secret Isles: link KUB ${me} to Solana ${sol}`);
  setStatus('เซ็นข้อความใน Phantom (ฟรี ไม่เสียค่าแก๊ส)…'); const sig = await ph.signMessage(msg, 'utf8'); const s = sig.signature || sig;
  if (window.nacl && !nacl.sign.detached.verify(msg, s, pk.toBytes())) throw new Error('ลายเซ็น Solana ไม่ถูกต้อง');
  await send('บันทึกการเชื่อม Solana บน KUB', (g, o) => g.linkSolana(sol, ethers.hexlify(s), o));
  window.ISLES.setChain({ solana: true }); window.ISLES.toast('◎ เชื่อม Solana แล้ว! ได้ Relic เข็มทิศข้ามเชน', '#14f195');
 } catch (e) { setStatus(errMsg(e), 'err') }
}

/* ---------- pending list ---------- */
function renderPending() {
 const box = $('kPending'); if (!box || !window.ISLES) return; const ids = window.ISLES.pending(); box.textContent = '';
 const S = window.ISLES.spots, RAR = window.ISLES.rar, RC = window.ISLES.rarc;
 if (!ids.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'ยังไม่มีสมบัติรอบันทึก ไปขุดกากบาทในเกมก่อน!'; box.append(p) }
 for (const i of ids) { const d = document.createElement('div'); d.className = 'pend'; d.style.borderColor = RC[S[i].rar]; d.textContent = `${S[i].kind === 1 ? '📜' : '🏆'} ${S[i].th} · ${RAR[S[i].rar]}${S[i].sol ? ' · ต้องเชื่อม Solana' : ''}${S[i].ticket ? ' · ต้องมีตั๋ว' : ''}`; box.append(d) }
 $('kClaim').disabled = !ids.length; $('kClaim').textContent = ids.length ? `📜 บันทึกขึ้นเชน (${ids.length}) → รับ Relic NFT` : '📜 บันทึกขึ้นเชน';
}

/* ---------- init ---------- */
window.ISLES_WEB3 = { ready: () => !!signer, revive, hasTicket: () => state.ticket };
function init() {
 if (!CFG) { $('kNet').textContent = 'ยังไม่ได้ deploy'; setStatus('ยังไม่ได้ deploy สัญญา: รัน npm run deploy:mainnet แล้วไฟล์ config.js จะถูกสร้างให้ (ระหว่างนี้เล่นเกมได้ปกติ)'); $('kConnect').hidden = true; renderPending(); window.addEventListener('isles:pending', renderPending); return }
 $('kNet').textContent = `${CFG.chainName} · chain ${CFG.chainId}`;
 const ca = $('kContract'); if (CFG.explorer) { const a = document.createElement('a'); a.href = `${CFG.explorer}/address/${CFG.game}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'สัญญาเกม ' + short(CFG.game) + ' ↗'; ca.append(a) } else ca.textContent = 'สัญญาเกม ' + short(CFG.game);
 makeRead();
 window.dispatchEvent(new Event('eip6963:requestProvider')); setTimeout(renderWallets, 400);
 $('kClaim').onclick = claimAll; $('kBuyTicket').onclick = buyTicket; $('kLinkSol').onclick = linkSolana; $('kRefresh').onclick = refresh;
 window.addEventListener('isles:pending', renderPending);
 refresh(); setInterval(() => { if (!document.hidden) refresh() }, 15000); // RPC rate limit: poll every 15 s
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
