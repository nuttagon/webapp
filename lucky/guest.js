/* หน้าแขก: พิมพ์ชื่อช่องเดียว → ขูด → ได้เลข · ใช้ทั้งในตัวอย่างและบนเว็บจริง (ต่างกันที่ A = ตัวเชื่อมข้อมูล)
   A.state() → {phase, round} · A.join(name, rid) → {no, name, round} · A.wish({no, rid, text, priv}) · A.mine / A.keep(list) จำเลขไว้ในเครื่อง */
window.WNGUEST = (A) => {
const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('#v-guest [data-wn]').forEach((s) => { if (!s.firstChild) { s.setAttribute('viewBox', '0 0 1420 1040'); s.innerHTML = `<path fill-rule="evenodd" d="${window.WN_PATH}"/>`; } });
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');
let pending = null, phase = 'open';
const MSG = { before: ['ยังไม่เปิดรับชื่อ', 'พอถึงงานแล้วสแกน QR ที่โต๊ะลงทะเบียนอีกครั้งนะ'], closed: ['ปิดรับชื่อแล้ว', 'กำลังจะจับรางวัล มาลุ้นกันหน้าเวทีได้เลย'], qr: ['สแกน QR ที่หน้างานก่อนนะ', 'เปิดกล้องมือถือส่องป้าย QR ที่โต๊ะลงทะเบียน แล้วเข้าจากตรงนั้น'], full: ['เลขหมดแล้ว', 'แจ้งเจ้าหน้าที่ที่โต๊ะลงทะเบียนได้เลย'] };
function home() {
  opened = true; $('g-card').hidden = true; const gate = MSG[phase]; $('g-find').hidden = !!gate; $('g-gate').hidden = !gate; if (gate) { $('gate-t').textContent = gate[0]; $('gate-p').textContent = gate[1]; $('gate-b').hidden = phase !== 'before'; }
  const box = $('g-mine'); box.hidden = !A.mine.length; $('mine-l').replaceChildren(...A.mine.map((g) => { const b = document.createElement('button'), i = document.createElement('i'), n = document.createElement('span'); b.type = 'button'; i.textContent = g.no; n.textContent = g.name; b.append(i, n); b.onclick = () => card(g, true); return b; }));
  $('g-find').querySelector('h1').textContent = A.mine.length ? 'ลงชื่อให้คนข้างๆ' : 'ลุ้นรางวัลคืนนี้'; $('find-p').textContent = A.mine.length ? 'สำหรับคนที่มางานแต่ไม่มีมือถือ' : 'มาถึงงานแล้ว พิมพ์ชื่อรับเลขไปลุ้น 3 รางวัลบนเวที';
}
async function refresh() { try { const s = await A.state(); phase = s.phase; } catch (e) { /* เน็ตสะดุด: ให้ลองส่งชื่อได้ */ } if ($('g-card').hidden) home(); }
$('gate-b').onclick = refresh;
$('nm').addEventListener('input', () => { $('nmsg').textContent = ''; });
$('p-new').addEventListener('submit', async (e) => {
  e.preventDefault(); const name = $('nm').value.replace(/\s+/g, ' ').trim(), b = $('nm-b'); if (!name) { $('nmsg').textContent = 'พิมพ์ชื่อก่อนนะ จะได้เรียกถูกคน'; return $('nm').focus(); }
  if (b.disabled) return; if (!pending || pending.name !== name) pending = { name, rid: rid() };        // ส่งซ้ำด้วย rid เดิม = ได้เลขเดิม ไม่เปลืองเลข
  b.disabled = true; b.textContent = 'กำลังออกเลขให้…';
  try {
    const r = await A.join(name, pending.rid), g = { no: r.no, name: r.name, rid: pending.rid }; if (r.round) g.round = r.round; A.keep(A.mine.concat(g)); pending = null; $('nmsg').textContent = ''; $('nm').value = ''; $('nm').blur(); card(g);
  } catch (err) {
    const c = err && err.code; if (MSG[c]) { phase = c; home(); } else $('nmsg').textContent = c === 'limit' ? 'มือถือเครื่องนี้ลงชื่อครบ 4 คนแล้ว คนต่อไปลงที่โต๊ะลงทะเบียนได้' : 'สัญญาณไม่ค่อยดี กดอีกครั้งได้เลย ไม่ได้เลขซ้ำ';
  }
  b.disabled = false; b.textContent = 'รับเลขลุ้นรางวัล';
});
$('w-form').addEventListener('submit', async (e) => {
  e.preventDefault(); const text = $('wish2').value.trim(), b = $('w-form').querySelector('.ok'), g = me; if (!text) return $('wish2').focus(); b.disabled = true;
  try { await A.wish({ no: g.no, rid: g.rid, text, priv: $('priv2').checked }); g.wished = true; A.keep(A.mine); $('w-form').reset(); $('w-form').hidden = true; $('w-done').textContent = 'ส่งถึงอีฟกับบ๊อบแล้ว ขอบคุณมากนะ'; } catch (err) { $('w-done').textContent = 'ส่งไม่ไป ลองกดอีกครั้งนะ'; }
  b.disabled = false;
});
const foil = $('foil'), fc = foil.getContext('2d', { willReadFrequently: true }); let opened = true, last = null, moves = 0, me = null, shot = null;
function card(g, seen = false) {
  me = g; shot = null; $('w-form').hidden = true; $('w-done').textContent = '';
  $('g-find').hidden = $('g-gate').hidden = $('g-mine').hidden = true; $('g-card').hidden = false; $('ticket').classList.remove('open'); opened = false; last = null; moves = 0;
  $('g-no').textContent = g.no; $('g-who').textContent = g.name; if (seen || g.seen) return open();
  $('g-title').textContent = 'ขูดดูเลขของคุณ'; $('g-lead').textContent = 'ใช้นิ้วถูแผ่นสีชมพูให้ทั่ว'; $('g-skip').hidden = false; $('g-save').hidden = true; foil.style.visibility = 'visible'; drawFoil();
  $('g-title').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
}
function drawFoil() {
  const w = foil.clientWidth, k = Math.min(2, devicePixelRatio || 1), h = foil.clientHeight; foil.width = w * k; foil.height = h * k; fc.setTransform(k, 0, 0, k, 0, 0); fc.globalCompositeOperation = 'source-over';
  const g = fc.createLinearGradient(0, 0, w, h); [['#d99dab', 0], ['#f7dfe3', .22], ['#e2aeba', .42], ['#fbeef0', .58], ['#d796a5', .8], ['#efcad1', 1]].forEach(([c, s]) => g.addColorStop(s, c)); fc.fillStyle = g; fc.fillRect(0, 0, w, h);
  const p = new Path2D(window.WN_PATH), s = w / 5;
  fc.fillStyle = 'rgba(147,56,76,.17)';
  for (let y = -1; y < 7; y++) for (let x = -1; x < 6; x++) { fc.save(); fc.translate(x * s + (y & 1 ? s / 2 : 0) + s * .2, y * s * .82 + s * .16); fc.scale(s * .6 / 1420, s * .6 / 1420); fc.fill(p, 'evenodd'); fc.restore(); }
  fc.fillStyle = '#fbf0ee'; fc.beginPath(); fc.roundRect(w / 2 - 82, h / 2 - 27, 164, 54, 27); fc.fill();
  fc.fillStyle = '#93384c'; fc.font = '500 20px Trirong, serif'; fc.textAlign = 'center'; fc.textBaseline = 'middle'; fc.fillText('ขูดตรงนี้', w / 2, h / 2 + 1);
}
const at = (e) => { const r = foil.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function rub(e) {
  if (opened || !last) return; const q = at(e); fc.globalCompositeOperation = 'destination-out'; fc.lineCap = fc.lineJoin = 'round'; fc.lineWidth = foil.clientWidth * .15;
  fc.beginPath(); fc.moveTo(...last); fc.lineTo(q[0] + .01, q[1]); fc.stroke(); last = q; if (++moves % 10 === 0) check();
}
function check() {      // ดูเฉพาะแถบกลางที่มีตัวเลข
  const W = foil.width, H = foil.height, y = Math.round(H * .36), h = Math.round(H * .3), d = fc.getImageData(0, y, W, h).data; let n = 0, c = 0;
  for (let i = 3; i < d.length; i += 4 * 97) { n++; if (d[i] < 60) c++; } if (c / n > .62) open();
}
function open() {
  if (opened) return; opened = true; $('ticket').classList.add('open'); setTimeout(() => { if (opened) foil.style.visibility = 'hidden'; }, 750);
  $('g-title').textContent = 'นี่คือเลขของคุณ'; $('g-lead').textContent = 'บันทึกรูปไว้ แล้วรอลุ้นหน้าเวที\nต้องอยู่ในงานตอนประกาศนะ'; $('g-skip').hidden = true; $('g-save').hidden = false; $('w-form').hidden = !!me.wished; if (me.wished) $('w-done').textContent = 'ข้อความของคุณส่งถึงอีฟกับบ๊อบแล้ว ขอบคุณมากนะ';
  const g = me; if (!g.seen) { g.seen = true; A.keep(A.mine); } picture(g).then((b) => { if (me === g) shot = b; }).catch(() => {});      // เตรียมรูปไว้ก่อน กดบันทึกแล้วจะได้ทันที
}
foil.addEventListener('pointerdown', (e) => { last = at(e); foil.setPointerCapture(e.pointerId); rub(e); });
foil.addEventListener('pointermove', rub); for (const t of ['pointerup', 'pointercancel']) foil.addEventListener(t, () => { if (last && !opened) check(); last = null; });
$('g-skip').onclick = open;

/* ---- รูปหลักฐาน 1080 × 1350 ---- */
const photo = fetch(A.photo || 'couple.jpg').then((r) => r.blob()).then((b) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(b); })).catch(() => null);
async function picture(g) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), im = await photo, P = new Path2D(window.WN_PATH), W = 1080, HH = 1350, T = 610; c.width = W; c.height = HH;
  if (document.fonts) await Promise.all([['600 40px "Bodoni Moda"', '0'], ['500 40px Trirong', 'ข'], ['400 40px Prompt', 'ข'], ['400 40px "Pinyon Script"', 'W']].map(([f, t]) => document.fonts.load(f, t).catch(() => 0)));
  const mark = (cx, y, w, col) => { x.save(); x.translate(cx - w / 2, y); x.scale(w / 1420, w / 1420); x.fillStyle = col; x.fill(P, 'evenodd'); x.restore(); };
  const text = (t, y, font, col, max = 900) => { x.font = font; x.fillStyle = col; let k = 1; const w = x.measureText(t).width; if (w > max) k = max / w; x.save(); x.translate(W / 2, y); x.scale(k, k); x.fillText(t, 0, 0); x.restore(); };
  x.textAlign = 'center'; x.fillStyle = '#23230c'; x.fillRect(0, 0, W, HH);
  if (im) { const k = W / im.width; x.drawImage(im, 0, -330 * k * im.width / 1114, W, im.height * k); }
  const sh = x.createLinearGradient(0, 330, 0, T + 20); sh.addColorStop(0, 'rgba(35,35,12,0)'); sh.addColorStop(1, 'rgba(35,35,12,.85)'); x.fillStyle = sh; x.fillRect(0, 0, W, T + 40);
  mark(W / 2, 44, 128, '#f8f2e8'); text('Wanida & Nattakorn', T - 62, '400 92px "Pinyon Script", cursive', '#f8f2e8');
  const pg = x.createLinearGradient(0, T, W, HH); pg.addColorStop(0, '#fffaf4'); pg.addColorStop(.6, '#f7e6e4'); pg.addColorStop(1, '#efd0d5'); x.fillStyle = pg; x.beginPath(); x.moveTo(0, HH); x.lineTo(0, T);
  for (let i = 0; i < 30; i++) x.arc(i * 36 + 18, T, 13, Math.PI, 0, true); x.lineTo(W, T); x.lineTo(W, HH); x.fill();
  text('เลขนำโชคของ', T + 104, '400 38px Prompt, sans-serif', '#6a5a45'); text(g.name, T + 172, '500 60px Trirong, serif', '#2b2a10');
  x.save(); if ('letterSpacing' in x) x.letterSpacing = '18px'; text(g.no, T + 474, '600 318px "Bodoni Moda", serif', '#93384c'); x.restore();
  text('16 · 01 · 2027  #EternallyWN', T + 562, '500 36px Prompt, sans-serif', '#2b2a10');
  text('แสดงรูปนี้ตอนรับรางวัลบนเวที', T + 624, '400 32px Prompt, sans-serif', '#6a5a45');
  text('บันทึกเมื่อ ' + new Date().toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) + ' น.', T + 676, '400 28px Prompt, sans-serif', '#6a5a45');
  return new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('blob')), 'image/jpeg', .92));
}
const claudeSave = self.claude && self.claude.use ? self.claude.use('downloads').catch(() => null) : null; let saver = null; if (claudeSave) claudeSave.then((d) => { saver = d; });
$('g-save').onclick = async () => {
  const g = me; $('g-save').disabled = true;
  try {
    const b = shot || (shot = await picture(g)), name = `WN-lucky-${g.no}.jpg`, file = new File([b], name, { type: 'image/jpeg' });
    const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
    $('shot').src = url; $('shot').alt = `เลขนำโชค ${g.no} ของ ${g.name}`; $('shotmsg').textContent = 'ถ้ายังไม่เห็นในคลังรูป กดค้างที่รูปนี้แล้วเลือกบันทึก'; $('sheet').hidden = false; $('shut').focus();
    if (saver) await saver.save({ filename: name, data: b });
    else if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });      // iPhone / Android: เลือก บันทึกรูปภาพ
    else { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }
  } catch (e) { if ($('sheet').hidden) { $('g-lead').textContent = 'ทำรูปไม่สำเร็จ แคปหน้าจอนี้เก็บไว้แทนได้'; } }      // กดยกเลิกหน้าต่างบันทึก: รูปยังอยู่บนจอให้กดค้าง
  $('g-save').disabled = false;
};
$('shut').onclick = () => { $('sheet').hidden = true; $('g-save').focus(); }; addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('sheet').hidden) $('shut').click(); });
$('g-back').onclick = () => { home(); scrollTo(0, 0); refresh(); };
if (document.fonts) { document.fonts.load('500 20px Trirong', 'ข').catch(() => 0); document.fonts.ready.then(() => { if (!opened && !moves) drawFoil(); }); }
const mineNow = A.mine; if (mineNow.length === 1) card(mineNow[0], !!mineNow[0].seen); else home(); refresh();
return { refresh, redraw: () => { if (!opened && !moves) drawFoil(); } };
};
