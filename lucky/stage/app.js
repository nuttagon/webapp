{
const $ = (id) => document.getElementById(id), KEY = 'wn-lucky-stage-1';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.querySelectorAll('svg[data-wn]').forEach((s) => { s.setAttribute('viewBox', '0 0 1420 1040'); s.innerHTML = `<path fill-rule="evenodd" d="${window.WN_PATH}"/>`; });

/* ---------- สุ่มแบบเท่ากันทุกคน (crypto) ---------- */
const rnd = (n) => { const a = new Uint32Array(1), lim = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
const seeded = (s) => (n) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return Math.floor(s / 2 ** 32 * n); };
const shuffle = (a, r = rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad = (n) => String(n).padStart(3, '0');

/* ---------- ออกเลข: ไม่ซ้ำ และจัดเป็นกลุ่มที่สองหลักแรกเหมือนกันราว 8 คน
   เพื่อให้ตอนเหลือลูกสุดท้ายยังมีคนลุ้นหลายคน (โอกาสถูกของทุกคนยังเท่ากัน) ---------- */
const PER = 8;
function giveNumbers(list, r = rnd) {
  const used = new Set(list.filter((g) => g.no).map((g) => g.no)), need = list.filter((g) => !g.no);
  const byPre = {}; used.forEach((n) => { (byPre[n.slice(0, 2)] ||= []).push(n); });
  const fresh = shuffle([...Array(100).keys()].map((n) => String(n).padStart(2, '0')).filter((p) => !byPre[p]), r);
  const open = Object.keys(byPre).filter((p) => byPre[p].length < PER);
  const seats = open.reduce((s, p) => s + PER - byPre[p].length, 0);
  for (let k = Math.ceil(Math.max(0, need.length - seats) / PER); k > 0 && fresh.length; k--) open.push(fresh.pop());
  let slots = open.flatMap((p) => shuffle([...'0123456789'].map((d) => p + d).filter((n) => !used.has(n)), r).slice(0, PER - (byPre[p] || []).length));
  if (slots.length < need.length) slots = slots.concat([...Array(1000).keys()].map(pad).filter((n) => !used.has(n) && !slots.includes(n)));
  shuffle(slots, r); need.forEach((g, i) => { g.no = slots[i]; });
  return list;
}

/* ---------- รายชื่อสมมุติ ---------- */
const NICK = 'ต้น ฟ้า บอย มิ้นท์ แบงค์ พลอย โอ๊ต ใบเตย กอล์ฟ นุ่น อาร์ม แป้ง บาส ฝน เต้ แพรว นัท จูน บอล ขวัญ เบนซ์ มะลิ ก้อง ออม ตั้ม เมย์ โจ้ หญิง ไอซ์ พิม เอก ส้ม'.split(' ');
function demoList() {
  const r = seeded(1601), out = []; for (let i = 0; i < 96; i++) out.push({ name: NICK[Math.floor(r(NICK.length * 97) / 97)], come: true });
  giveNumbers(out, r); return out;      // คนสมมุติที่ลงชื่อหน้างานแล้ว ชื่อเล่นซ้ำกันได้เหมือนงานจริง
}

/* ---------- ข้อมูลที่จำไว้ในเครื่องนี้ ---------- */
const norm = (s) => String(s).toLowerCase().replace(/^(คุณ|นางสาว|นาย|นาง|น\.ส\.|ภก\.|ภญ\.)\s*/, '').replace(/\s+/g, ' ').trim();
let S = { list: null, extra: [], results: [], prizes: ['รางวัลที่ 3', 'รางวัลที่ 2', 'รางวัลที่ 1'], wishes: [], deals: 0, look: 'drape', sfx: 'glo', read: false, ratio: 'auto' };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const LIVE = window.WNLIVE || null, demo = LIVE ? [] : demoList();
const all = () => (S.list || demo).concat(S.extra);      // นับตามเลข ไม่ใช่ชื่อ เพราะชื่อเล่นซ้ำกันได้
const enrol = (name, rid = '') => { const had = rid && S.extra.find((x) => x.rid === rid); if (had) return had; const g = { name, come: true, rid }; giveNumbers(all().filter((x) => x.no).concat(g)); S.extra.push(g); save(); return g; };

/* ---------- สลับหน้า ---------- */
let view = '', guest = null;
function show(v) {
  view = v; for (const k of ['guest', 'stage']) { const e = $('v-' + k), t = $('tab-' + k); if (e) e.hidden = k !== v; if (t) t.setAttribute('aria-selected', k === v); }
  if (v === 'stage') { fit(); paint(); regUI(); wake(); } else if (guest) guest.refresh(); scrollTo(0, 0);
}
document.querySelectorAll('.top button').forEach((b) => b.addEventListener('click', () => { history.replaceState(null, '', '#' + b.dataset.view); show(b.dataset.view); }));
if ($('v-guest')) addEventListener('hashchange', () => show(location.hash === '#stage' ? 'stage' : 'guest'));

/* หน้าแขกอยู่ใน guest.js */

/* ================= จอเวที ================= */
const R = 154, BR = 28, MOUTH = 202, TRAY = 362,       // ระยะวัดจากกลางวงล้อ
  at3 = (d, y, k) => ({ x: [960 - d, 960, 960 + d], y, k }), LAY = { drape: at3(418, 416, 1), wide: at3(466, 424, 1.1), plain: at3(472, 418, 1.13) }, plain = () => S.look === 'plain', lay = () => LAY[plain() ? 'plain' : vw < 1600 ? 'drape' : 'wide'], DIG = ['หลักร้อย', 'หลักสิบ', 'หลักหน่วย'];
const cv = $('cv'), cx = cv.getContext('2d'), fx = $('fx'), fxc = fx.getContext('2d');
const img = {}; for (const n of ['ball', 'glass', 'heart', 'machine']) { img[n] = new Image(); img[n].src = n + (n === 'heart' || n === 'machine' ? '.webp' : '.png'); img[n].onload = () => wake(); }
let globes = [0, 1, 2].map(() => ({ w: 0, tw: 0, ang: Math.random() * 6, balls: [...Array(10).keys()].map((d) => ({ d, x: (Math.random() - .5) * 180, y: Math.random() * 90, vx: 0, vy: 0, a: Math.random() * 6 })), out: null }));
let phase = 'idle', winner = null, shown = 0, scale = 1, offX = 0, offY = 0, vw = 1920, vh = 1080;

function fit() {
  const st = $('stage'), fs = document.fullscreenElement === st, W = fs ? innerWidth : st.parentElement.clientWidth, Hmax = fs ? innerHeight : Math.max(230, innerHeight * (W < 700 ? .62 : .74)); 
  const ra = S.ratio !== 'auto' ? +S.ratio : fs ? Math.min(2.4, Math.max(1.2, W / Hmax)) : W < 700 ? 4 / 3 : 16 / 9; vw = Math.max(1440, 1080 * ra); vh = Math.max(1080, vw / ra);      // จอที่สูงกว่า 4:3 (เช่น 3 × 2.5 ม.) เพิ่มพื้นที่บนล่าง
  scale = Math.min(W / vw, Hmax / vh); offX = (1920 - vw) / 2; offY = (vh - 1080) / 2; for (const [k, on] of [['led', true], ['plain', plain()], ['drape', !plain()], ['wide', vw >= 1600]]) $('view').classList.toggle(k, on);
  const v = $('view'); v.style.width = vw * scale + 'px'; v.style.height = vh * scale + 'px'; v.style.margin = '0 auto';
  document.querySelectorAll('.layer').forEach((l) => { l.style.transform = `translate(${-offX * scale}px,${offY * scale}px) scale(${scale})`; }); $('inner').style.width = vw + 'px'; $('inner').style.height = vh + 'px'; $('inner').style.transform = `scale(${scale})`;
  const k = Math.min(2, devicePixelRatio || 1); for (const c of [cv, fx]) { c.width = Math.round(vw * scale * k); c.height = Math.round(vh * scale * k); c.getContext('2d').setTransform(scale * k, 0, 0, scale * k, -offX * scale * k, offY * scale * k); }
  if (!$('tst').hidden) testCard(); wake();
}
addEventListener('resize', () => view === 'stage' && fit()); document.addEventListener('fullscreenchange', fit);

/* ---- เสียง ---- */
let ac = null, sound = true, lastTick = 0;
const audio = () => { if (!sound) return null; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); Z.bind(ac); Z.ready(); } catch (e) { return null; } return ac; };
let noiseBuf = null; const noise = () => { if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = noiseBuf; return s; };
function hit(vol, f = 2100, len = .035, t = 0) { if (!sound || !ac) return; const n = noise(), b = ac.createBiquadFilter(), g = ac.createGain(), T = ac.currentTime + t; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 4; g.gain.setValueAtTime(vol, T); g.gain.exponentialRampToValueAtTime(.0008, T + len); n.connect(b).connect(g).connect(ac.destination); n.start(T, Math.random() * .8, len + .02); }
function tone(f, t, len, vol, type = 'sine') { if (!sound || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + .012); g.gain.exponentialRampToValueAtTime(.0008, T + len); o.connect(g).connect(ac.destination); o.start(T); o.stop(T + len + .05); }
const roll = (sec) => { for (let t = 0; t < sec; t += .052) hit(.05 + .2 * (t / sec) ** 2, 210 + Math.random() * 40, .09, t); };
const ding = (i) => [523, 659, 784].slice(0, i + 1).forEach((f, k) => { tone(f, k * .07, 1.1, .16); tone(f * 2, k * .07, .7, .05); });
const fanfare = () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, k) => { tone(f, k * .13, k === 6 ? 1.9 : .42, .13, 'triangle'); tone(f / 2, k * .13, .4, .07); }); for (let i = 0; i < 26; i++) hit(.10, 5200 + Math.random() * 2500, .12, .7 + i * .045); };

/* ---- เสียงวันหวยออก (draw-sound.js) ---- */
const Z = window.WNSOUND(), glo = () => S.sfx !== 'old', talk = () => glo() && S.read === true && !!window.WNVOICE; let skip = null;
const pno = (p) => { const m = /^รางวัลที่\s*([1-5])$/.exec(String(p).trim()); return game === 'single' ? 's' : m ? m[1] : ''; };     // เลือกคลิปตามชื่อรางวัล
const speak = (parts) => (talk() && sound ? Promise.race([Z.say(parts), new Promise((ok) => { skip = () => { Z.hush(); ok(true); }; })]).then((v) => { skip = null; return v; }) : Promise.resolve(false));

/* ---- ลูกบอลในวงล้อ ---- */
function step(dt) {
  let moving = false;
  for (const g of globes) {
    g.w += (g.tw - g.w) * Math.min(1, dt * 2.6); g.ang += g.w * 2.4 * dt; if (g.w > .02) moving = true;
    const B = g.balls.filter((b) => b !== g.out);
    for (const b of B) {
      b.vy += 2300 * dt; const d = Math.hypot(b.x, b.y) || 1;
      if (g.w > .05) { const om = 7.2 * g.w, k = 5.5 * g.w * (d / R) ** 2; b.vx += (-b.y * om - b.vx) * k * dt; b.vy += (b.x * om - b.vy) * k * dt; if (b.y > R * .45 && Math.random() < g.w * dt * 5) { b.vy -= 750 + Math.random() * 650; b.vx += (Math.random() - .5) * 700; } }
      b.vx *= 1 - .35 * dt; b.vy *= 1 - .35 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx * dt / BR * .8;
      const D = Math.hypot(b.x, b.y), L = R - BR;
      if (D > L) { const nx = b.x / D, ny = b.y / D, vn = b.vx * nx + b.vy * ny; b.x = nx * L; b.y = ny * L; if (vn > 0) { const e = vn > 60 ? 1.55 : 1; b.vx -= e * vn * nx; b.vy -= e * vn * ny; b.vx *= .995; b.vy *= .995; tick(vn); } }
    }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const p = B[i], q = B[j], dx = q.x - p.x, dy = q.y - p.y, D = Math.hypot(dx, dy) || .01; if (D >= 2 * BR) continue;
      const nx = dx / D, ny = dy / D, o = (2 * BR - D) / 2; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
      const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (rv < 0) { const m = -(rv < -60 ? .9 : .5) * rv; p.vx -= m * nx; p.vy -= m * ny; q.vx += m * nx; q.vy += m * ny; tick(-rv); }
    }
    for (const b of B) if (Math.abs(b.vx) + Math.abs(b.vy) > 14) moving = true;
  }
  return moving;
}
const tick = (v) => { const n = performance.now(); if (v > 260 && n - lastTick > 34) { lastTick = n; if (glo()) hit(Math.min(.10, v / 9500), 720 + Math.random() * 620, .05); else hit(Math.min(.11, v / 9000), 1900 + Math.random() * 900); } };
function drawBall(x, y, r, d, a) {
  if (img.ball.complete && img.ball.naturalWidth) cx.drawImage(img.ball, x - r, y - r, 2 * r, 2 * r); else { cx.fillStyle = '#eaa9b8'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); }
  cx.save(); cx.translate(x, y); cx.rotate(a); cx.fillStyle = '#2b2a10'; cx.font = `600 ${r * 1.28}px "Bodoni Moda", Didot, serif`; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.fillText(d, 0, r * .44); { cx.strokeStyle = cx.fillStyle; cx.lineWidth = r * .035; cx.strokeText(d, 0, r * .44); } if (d === 6 || d === 9) cx.fillRect(-r * .3, r * .56, r * .6, r * .07); cx.restore();
}
function draw() {
  cx.clearRect(-400, -200, 2720, 1480); if (!machine()) return; const L = lay();
  const each = (f) => globes.forEach((g, i) => { cx.save(); cx.translate(L.x[i], L.y); cx.scale(L.k, L.k); f(g); cx.restore(); });
  each((g) => {
    if (img.machine.naturalWidth) cx.drawImage(img.machine, -220.8, -230, 441.6, 745);
    cx.save(); cx.beginPath(); cx.arc(0, 0, R + 3, 0, 7); cx.clip();
    cx.fillStyle = 'rgba(20,20,4,.34)'; cx.fillRect(-R - 4, -R - 4, 2 * R + 8, 2 * R + 8);
    cx.strokeStyle = 'rgba(248,242,232,.20)'; cx.lineWidth = 2.5; for (let i = 0; i < 4; i++) { cx.beginPath(); cx.ellipse(0, 0, Math.abs(Math.cos(g.ang + i * Math.PI / 4)) * R, R, 0, 0, 7); cx.stroke(); }
    for (const b of g.balls) if (b !== g.out) drawBall(b.x, b.y, BR, b.d, b.a);
    cx.restore(); if (img.glass.complete && img.glass.naturalWidth) cx.drawImage(img.glass, -170, -170, 340, 340);
  });
  each((g) => { if (g.fly) drawBall(g.fly.x, g.fly.y, g.fly.r, g.out.d, g.fly.a); });
}

/* ---- ลูปวาด หยุดเองเมื่อไม่มีอะไรขยับ ---- */
let raf = 0, prev = 0, jobs = [], conf = [];
const wake = () => { if (!raf && view === 'stage') { prev = performance.now(); raf = requestAnimationFrame(loop); } };
function loop(now) {
  raf = 0; const dt = Math.min(.034, (now - prev) / 1000); prev = now; let mv = false; if (machine()) for (let i = 0; i < 4; i++) mv = step(dt / 4) || mv;
  if (glo()) Z.spin(machine() ? Math.max(...globes.map((g) => g.w)) : 0); jobs = jobs.filter((j) => { j.t += dt; j.f(Math.min(1, j.t / j.d)); if (j.t >= j.d) { j.ok(); return false; } return true; });
  draw(); if (conf.length) party(dt); if (view === 'stage' && !document.hidden && (mv || jobs.length || conf.length)) raf = requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) Z.spin(0); else wake(); });
const run = (d, f) => new Promise((ok) => { jobs.push({ t: 0, d: calm ? Math.min(d, .25) : d, f, ok }); wake(); });
const mix = (a, b, t) => a + (b - a) * t, ease = (t) => 1 - (1 - t) ** 3;

async function drop(i, digit) {
  const g = globes[i], wait = [1.4, 1.8, 3][i]; g.tw = 1.35; if (!glo()) roll(calm ? .3 : wait); await run(wait, () => {});
  const b = g.balls.find((q) => q.d === digit); g.out = b; const f = g.fly = { x: b.x, y: b.y, r: BR, a: b.a % 6.283 }, s = { ...f };
  if (glo()) Z.buzz('stop', i === 2 ? .95 : .42, .62); await run(.38, (t) => { const e = t * t; f.x = mix(s.x, 0, ease(t)); f.y = mix(s.y, MOUTH - 26, e); });
  g.tw = 0; await run(.3, (t) => { f.y = mix(MOUTH - 26, TRAY - BR, t * t); }); glo() ? Z.thock(.5) : hit(.3, 1300, .09);
  await run(.34, (t) => { f.y = TRAY - BR - 62 * 4 * t * (1 - t); f.a += .05; }); glo() ? Z.thock(.26) : hit(.16, 1300, .07); await run(.25, () => {});
  const a0 = f.a % 6.283; if (!glo()) ding(i); else if (i < 2) speak(Z.digits(digit)).then((v) => v || ding(i)); else if (!talk() || !Z.can()) ding(i); await run(.75, (t) => { const e = ease(t); f.r = mix(BR, 150, e); f.y = mix(TRAY - BR, 0, e); f.a = mix(a0, a0 > 3.14 ? 6.283 : 0, e); }); f.a = 0; draw();
}
function party(dt) {
  fxc.clearRect(-400, -200, 2720, 1480); conf = conf.filter((p) => p.y < 1300);
  for (const p of conf) { p.vy += 260 * dt; p.vx *= .992; p.vy *= .988; p.x += p.vx * dt + Math.sin(p.k += dt * 4) * .8; p.y += p.vy * dt; p.a += p.va * dt; fxc.save(); fxc.translate(p.x, p.y); fxc.rotate(p.h ? p.a * .25 : p.a); if (p.h) fxc.drawImage(img.heart, -p.s * 2.4, -p.s * 2.4, p.s * 4.8, p.s * 4.7); else { fxc.scale(1, Math.abs(Math.cos(p.k * 1.7)) * .85 + .15); fxc.fillStyle = p.c; fxc.fillRect(-p.s, -p.s * .55, p.s * 2, p.s * 1.1); } fxc.restore(); }
  if (!conf.length) fxc.clearRect(-400, -200, 2720, 1480);
}
const boom = (hearts, count = 190) => { if (calm) return; const C = ['#e6bac4', '#f8f2e8', '#cfd0cf', '#a3a85f', '#c97d8e']; for (let i = 0; i < count; i++) { const s = i & 1 ? 1 : -1; conf.push({ x: s > 0 ? 300 : 1620, y: 1000, vx: s * (150 + Math.random() * 950), vy: -700 - Math.random() * 1050, a: Math.random() * 6, va: (Math.random() - .5) * 9, k: Math.random() * 6, s: 7 + Math.random() * 9, c: C[i % 5], h: hearts && i % 5 === 0 && img.heart.naturalWidth }); } wake(); };

/* ---- จอทดสอบ: ให้ช่างจอปรับจนเห็นกรอบครบและวงกลมไม่เบี้ยว ---- */
function testCard() {
  const w = Math.round(vw), h = Math.round(vh), m = 14, c = (x, y, sx, sy) => `<path d="M${x} ${y + sy * 130}V${y}H${x + sx * 130}" fill="none" stroke="#f8f2e8" stroke-width="26"/>`, r = (vw / vh), nm = { 1.2: '6:5', 1.33: '4:3', 1.5: '3:2', 1.6: '16:10', 1.67: '5:3', 1.78: '16:9', 2: '2:1' }[+r.toFixed(2)] || r.toFixed(2) + ':1';
  $('tst').innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><rect x="${m / 2}" y="${m / 2}" width="${w - m}" height="${h - m}" fill="none" stroke="#e6bac4" stroke-width="${m}"/>${c(50, 50, 1, 1)}${c(w - 50, 50, -1, 1)}${c(50, h - 50, 1, -1)}${c(w - 50, h - 50, -1, -1)}<path d="M${w / 2} 0V${h}M0 ${h / 2}H${w}" stroke="#7c8048" stroke-width="4"/><circle cx="${w / 2}" cy="${h / 2}" r="400" fill="#26270f" stroke="#e6bac4" stroke-width="14"/><g text-anchor="middle" fill="#f8f2e8" font-family="Prompt,sans-serif"><text x="${w / 2}" y="410" font-size="150" font-weight="500">${nm}</text><text x="${w / 2}" y="530" font-size="54">เห็นกรอบชมพูครบ 4 ด้าน</text><text x="${w / 2}" y="606" font-size="54">และวงนี้ต้องกลม</text><text x="${w / 2}" y="730" font-size="40" fill="#e6bac4">นั่งโต๊ะท้ายสุดอ่านบรรทัดนี้ออกไหม</text></g></svg>`;
}
const test = (on) => { $('tst').hidden = !on; $('test').textContent = on ? 'ปิดจอทดสอบ' : 'เปิดจอทดสอบให้ช่างปรับ'; if (on) { testCard(); if (!document.fullscreenElement) $('stage').scrollIntoView({ block: 'nearest' }); } };

/* ---- เกมที่เปิดอยู่: lotto = หวย 3 รางวัล · single = หวยรอบคนโสด · ที่เหลืออยู่ใน games.js ---- */
let game = 'lotto', sceneKey = '';
const GAMES = [['rest', 'จอพัก'], ['join', 'ลงชื่อรับเลข'], ['lotto', 'หวย 3 รางวัล'], ['single', 'หวยรอบคนโสด'], ['hearts', 'หัวใจติดสาย'], ['deals', 'ปิดดีลคืนนี้'], ['longest', 'Reserved ตลอดชีพ'], ['bouquet', 'โยนช่อดอกไม้']];
const isDraw = () => game === 'lotto' || game === 'single', machine = () => isDraw() && phase !== 'band' && phase !== 'verdict';
function win(w) {       // แผ่นประกาศผลเต็มจอ ใช้ร่วมกันทุกเกม
  $('win').classList.toggle('on', !!w); $('view').classList.toggle('won', !!w); if (!w) { conf = []; fxc.clearRect(-400, -200, 2720, 1480); return; }
  $('w-p').textContent = w.k; $('w-i').hidden = !w.img; if (w.img) $('w-i').src = w.img; $('w-n').hidden = w.n === undefined; $('w-n').textContent = w.n === undefined ? '' : w.n;
  if (w.u) { const u = document.createElement('small'); u.textContent = w.u; $('w-n').append(u); } $('w-w').textContent = w.w; $('w-t').textContent = w.t; $('win').classList.toggle('long', w.w.length > 22);
}
/* ---- รับชื่อหน้างาน: เปิด-ปิดรับ รายชื่อสด และ QR ---- */
const reg = { open: LIVE ? false : S.open !== false, url: LIVE ? '' : 'https://eternallywn.netlify.app/lucky/', err: '', at: 0, n: () => all().length };
const qrSvg = (url) => { const q = window.qrcode(0, 'M'); q.addData(url || 'https://eternallywn.netlify.app/lucky/'); q.make(); const n = q.getModuleCount(), e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; e.setAttribute('viewBox', `-2 -2 ${n + 4} ${n + 4}`); e.setAttribute('shape-rendering', 'crispEdges'); p.setAttribute('d', d); e.append(p); return e; };
let syncing = null;
const sync = () => (syncing ||= (async () => {      // ดึงรายชื่อล่าสุดเข้าเครื่องนี้ เน็ตหลุดก็ยังจับจากรายชื่อที่มีได้
  try {
    const a = await LIVE.call('GET', null, '?all=1'); reg.err = ''; reg.at = Date.now(); reg.open = a.phase === 'open'; reg.url = `${location.origin}/lucky/?t=${a.code}`; if (S.round !== a.round) { S.round = a.round; S.results = []; } S.list = a.tickets.map((g) => ({ no: g.no, name: g.name, come: true })); S.extra = []; save();
  } catch (e) { reg.err = e.code === 'forbidden' ? 'forbidden' : 'offline'; } syncing = null; if (phase === 'idle' || !isDraw()) paint(); regUI();
})());
const setOpen = async (v) => { if (LIVE) { await LIVE.call('PUT', { open: v }); await sync(); } else { S.open = v; save(); reg.open = v; paint(); regUI(); } };
const closeReg = async () => { if (!reg.open) return; try { await Promise.race([setOpen(false), new Promise((ok) => setTimeout(ok, 6000))]); } catch (e) { reg.err = 'offline'; } };
const G = window.WNGAMES({ S, live: !!LIVE, reg, qrSvg, closeReg, goTo: (g) => setGame(g), save, run, ding, roll, hit, tone, fanfare, boom, win, paint: () => paint(), box: () => $('scn'), name: () => $('wname').value.trim(), num: () => parseInt($('wnum').value, 10) || 0 });
function scene(d, key) {      // วาดฉากกลางจอใหม่เฉพาะตอนเปลี่ยนฉาก
  if (key !== sceneKey) { sceneKey = key; $('scn').replaceChildren(...(d && d.scene ? d.scene() : [])); } else if (d && d.live) d.live($('scn'));
}
function setGame(id) {
  test(false);
  if (phase === 'busy' || G.state().busy || !GAMES.some((g) => g[0] === id)) return; game = id; win(null); rack(); phase = 'idle'; G.reset(); $('wname').value = $('wnum').value = ''; sceneKey = ''; paint();
  const b = $('games').querySelector('[aria-pressed=true]'); if (b) $('games').scrollTo({ left: b.offsetLeft - ($('games').clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
}
$('games').append(...GAMES.map(([id, label]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.g = id; b.textContent = label; b.onclick = () => setGame(id); return b; }));
const opt = (d = {}) => {
  for (const [k, id] of [['name', 'o-name'], ['num', 'o-num']]) { $(id).hidden = !d[k]; if (d[k]) $(id + 'l').textContent = d[k]; }
  for (const k of ['less', 'fin']) { $(k).hidden = !d[k]; $(k).onclick = d[k] ? () => { audio(); d[k][1](); } : null; if (d[k]) $(k).textContent = d[k][0]; } $('o-band').hidden = !d.band;
};
function paintGame() {
  const d = G.games[game](), st = G.state(), nx = $('next'); $('st-title').textContent = d.title; $('st-band').hidden = !d.line; if (d.line) line(d.line); $('st-chips').replaceChildren(); $('say').textContent = d.say || ''; $('log').replaceChildren(); $('redo').hidden = true;
  nx.hidden = !d.next; nx.textContent = d.next || ''; nx.disabled = !d.act || st.busy; opt(st.busy ? {} : d); if (!st.won) scene(d, d.key || `${game}-${st.step}-${st.n}`);
}

/* ---- ลำดับการจับ ---- */
const done = () => S.results.filter((r) => !r.absent && r.kind !== 'single').length, prize = () => (game === 'single' ? 'รอบคนโสด' : S.prizes[done()]);
const pool = () => { const out = new Set(S.results.filter((r) => !r.gave).map((r) => r.no)); return all().filter((g) => g.come && g.no && !out.has(g.no)); };
const line = (parts) => { const f = document.createDocumentFragment(); parts.forEach((p) => { if (Array.isArray(p)) { const i = document.createElement('i'); i.textContent = p[0]; f.append(i); } else f.append(p); }); $('st-line').replaceChildren(f); };
function paint() { if ($('sfx').open) sndUI();
  document.querySelectorAll('#games button').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.g === game); b.disabled = phase === 'busy' || G.state().busy; });
  if (!isDraw()) return paintGame();
  $('st-band').hidden = false; $('next').hidden = false; opt(phase === 'band' ? { band: true } : {});
  const P = pool(), pre = winner ? winner.no.slice(0, shown) : '', left = P.filter((g) => g.no.startsWith(pre)), chips = $('st-chips'); chips.replaceChildren();
  $('st-title').textContent = game === 'single' ? 'หวยรอบคนโสด' : prize() ? 'จับเลขนำโชค ' + prize() : 'จับเลขนำโชค';
  const nx = $('next'); nx.disabled = phase === 'busy'; $('redo').hidden = phase !== 'win' && phase !== 'band';
  scene(phase === 'band' ? G.checkBand(winner, judge) : null, phase === 'band' ? 'band' + winner.no : 'draw');
  if (phase === 'end' || (!prize() && phase === 'idle')) { line(['ขอแสดงความยินดีกับผู้โชคดีทุกท่าน']); $('say').textContent = 'จับครบทุกรางวัลแล้ว'; nx.textContent = 'เริ่มจับใหม่ทั้งหมด'; }
  else if (!P.length) { line(['ยังไม่มีคนลงชื่อ']); $('say').textContent = 'เปิดจอลงชื่อรับเลข ให้แขกสแกนก่อน'; nx.textContent = 'หมุนวงล้อ'; nx.disabled = true; }
  else if (phase === 'band') { const c = G.checkBand(winner, judge); $('st-title').textContent = c.title; line(c.line); $('say').textContent = 'ดูสายที่ข้อมือ แล้วกดสีให้ตรง'; nx.textContent = 'เลือกสีสายก่อน'; nx.disabled = true; }
  else if (phase === 'verdict') { $('say').textContent = 'เชิญรับรางวัลบนเวที'; nx.textContent = 'จับรอบคนโสดอีกครั้ง'; }
  else if (phase === 'idle') { line(game === 'single' ? ['ลุ้นได้ทุกเลข แต่ต้องโสดถึงรับรางวัลได้'] : ['ผู้มีสิทธิ์ลุ้น ', [String(P.length)], ' เลข']); const cl = game === 'lotto' && reg.open; $('say').textContent = cl ? 'กดแล้วจะปิดรับชื่อ และเริ่มจับทันที' : 'กดทีละครั้งตามจังหวะพิธีกร บนคอมใช้ปุ่ม Space ได้'; nx.textContent = cl ? 'ปิดรับชื่อ แล้วหมุนวงล้อ' : 'หมุนวงล้อ'; }
  else if (phase !== 'win') {
    if (!shown) line(['หยิบเลขของคุณขึ้นมา…']); else if (shown === 3) line(['เลขที่ออก ', [pre]]); else line(['เลขขึ้นต้นด้วย ', [pre], '  ยังลุ้นอยู่ ', [String(left.length)], ' คน']);
    if (shown === 2 || (shown === 1 && left.length <= 5)) left.slice().sort((a, b) => a.no < b.no ? -1 : 1).slice(0, 10).forEach((g) => { const s = document.createElement('span'), i = document.createElement('i'); i.textContent = g.no; s.append(i, g.name.split(' ')[0]); chips.append(s); });
    $('say').textContent = shown ? `ขึ้นต้นด้วย ${pre} ยังลุ้นอยู่ ${left.length} คน` + (shown === 2 ? ': ' + left.map((g) => g.name.split(' ')[0]).join(', ') : '') : 'วงล้อกำลังหมุน'; nx.textContent = phase === 'busy' ? (shown ? 'กำลังออกเลข…' : 'กำลังเริ่ม…') : 'ปล่อยลูก' + DIG[shown];
  } else { $('say').innerHTML = '<b></b>'; $('say').firstChild.textContent = `${winner.no} ${winner.name}`; nx.textContent = game === 'single' ? 'ขอดูสายข้อมือ' : done() < S.prizes.length ? 'ไปรางวัลถัดไป' : 'จบการจับรางวัล'; }
  const lg = $('log'); lg.replaceChildren(...S.results.map((r) => { const li = document.createElement('li'), a = document.createElement('i'), b = document.createElement('span'), c = document.createElement('small'); a.textContent = r.no; b.textContent = r.name; c.textContent = r.absent ? 'ไม่อยู่' : r.gave ? 'ยกให้คนโสด' : r.prize; if (r.absent) li.className = 'out'; li.append(a, b, c); return li; }));
}
function rack() { if (skip) skip(); Z.hush(); globes.forEach((g) => { if (g.out) { g.out.x = (Math.random() - .5) * 60; g.out.y = -60; g.out.vx = g.out.vy = 0; } g.out = g.fly = null; g.tw = 0; }); conf = []; fxc.clearRect(-400, -200, 2720, 1480); winner = null; shown = 0; wake(); }
function judge(k) {      // รอบคนโสด: ตัดสินตามสีสาย
  if (phase !== 'band') return; audio(); const r = S.results[S.results.length - 1]; if (k === 'taken') r.gave = true; save(); phase = 'verdict'; win(G.verdict(k, winner)); if (k === 'taken') { tone(220, 0, .5, .16, 'sawtooth'); tone(175, .28, .8, .16, 'sawtooth'); } else { fanfare(); boom(true); } paint();
}
async function go() {
  if (!$('tst').hidden) return test(false); audio(); if (!isDraw()) { const d = G.games[game](); if (d.act && !G.state().busy) d.act(); return; }
  if (phase === 'band') return; if (phase === 'verdict') { win(null); rack(); phase = 'idle'; return paint(); }
  if (phase === 'busy') { if (skip) skip(); return; }
  if (phase === 'end' || (!prize() && phase === 'idle')) { S.results = []; save(); rack(); phase = 'idle'; return paint(); }
  if (phase === 'idle' && game === 'lotto' && reg.open) { phase = 'busy'; paint(); await closeReg(); phase = 'idle'; }      // จับเมื่อไร ปิดรับชื่อเมื่อนั้น
  if (phase === 'idle') { const P = pool(); if (!P.length) return paint(); const w = winner = P[rnd(P.length)]; shown = 0; Z.prep(w.name);
    if (glo()) { phase = 'busy'; paint(); await speak([{ k: 'in' + pno(prize()), t: 'ออก' + (game === 'single' ? 'รางวัลรอบคนโสด' : prize()) + ' ค่ะ', g: .15 }]); if (winner !== w || phase !== 'busy') return; Z.buzz('start', 2.2, .5); }
    phase = 'spin'; globes.forEach((g) => { g.tw = 1; }); wake(); return paint(); }
  if (phase === 'spin') {
    const w = winner; phase = 'busy'; paint(); await drop(shown, +w.no[shown]); if (winner !== w) return; shown++;
    if (shown < 3) { phase = 'spin'; return paint(); }
    paint(); await run(.7, () => {}); if (winner !== w) return; const p = prize();
    if (glo()) { await speak([{ k: 'no' + pno(p), t: p + ' เลขที่ออก', g: .28 }, ...Z.digits(w.no, .5), ...Z.digits(w.no, .55), { k: 'win', t: 'ผู้โชคดี ได้แก่', g: .35 }]); if (winner !== w) return; } phase = 'win'; win({ k: 'ผู้โชคดี ' + p, n: w.no, w: w.name, t: w.table ? 'โต๊ะ ' + w.table : 'เชิญรับรางวัลบนเวที' });
    S.results.push({ no: w.no, name: w.name, prize: p, ...(game === 'single' ? { kind: 'single' } : {}) }); save(); boom(); paint();
    if (glo() && talk() && sound) { const v = await Z.say([{ n: w.name, t: 'คุณ' + norm(w.name), g: .1 }]); if (winner !== w || phase !== 'win') return; if (v && game !== 'single') { await Z.say([{ k: 'end', g: .05 }]); if (winner !== w || phase !== 'win') return; } } return fanfare();
  }
  if (phase === 'win') { Z.hush(); win(null); if (game === 'single') { phase = 'band'; return paint(); } rack(); phase = prize() ? 'idle' : 'end'; return paint(); }
}
$('next').onclick = go;
$('redo').onclick = () => { win(null); S.results[S.results.length - 1].absent = true; save(); rack(); phase = 'idle'; paint(); };
$('snd').onclick = () => { sound = !sound; if (sound) audio(); Z.set(sound); $('snd').textContent = 'เสียง: ' + (sound ? 'เปิด' : 'ปิด'); $('snd').setAttribute('aria-pressed', sound); };
const sndUI = () => { $('sf-glo').setAttribute('aria-pressed', glo()); $('sf-old').setAttribute('aria-pressed', !glo()); $('vo').setAttribute('aria-pressed', talk()); $('vo').disabled = !glo(); $('vo').hidden = !window.WNVOICE; $('vo').textContent = 'เสียง AI อ่านเลขและชื่อ: ' + (talk() ? 'เปิด' : 'ปิด'); const P = all().filter((g) => g.come && g.no), h = P.filter((g) => Z.hasName(g.name)).length; $('vonote').textContent = !talk() ? 'พิธีกรอ่านเลขและชื่อเอง เสียงออด วงล้อ และแตรยังดังตามปกติ' : `มีเสียงอ่านชื่อ ${h} จาก ${P.length} คน` + (h < P.length ? (Z.device() ? ' ที่เหลือใช้เสียงในเครื่องชื่อ ' + Z.device() : ' ที่เหลือให้พิธีกรอ่าน') : ''); };
Z.onvoice = sndUI; const sfx = (k) => { S.sfx = k; save(); if (k === 'old') { Z.hush(); Z.spin(0); } sndUI(); }; $('sf-glo').onclick = () => sfx('glo'); $('sf-old').onclick = () => sfx('old'); $('vo').onclick = () => { S.read = !talk(); save(); Z.hush(); sndUI(); };
let trial = 0; $('try').onclick = async () => { if (!sound) $('snd').click(); audio(); const me = ++trial, nap = (s) => new Promise((ok) => setTimeout(ok, s * 1000)), ok = () => me === trial, lev = async (a, b, s) => { for (let i = 0; i <= 12 && ok(); i++) { Z.spin(a + (b - a) * i / 12); await nap(s / 12); } }; $('try').disabled = true; await Z.say([{ k: 'in1', g: .15 }]); Z.buzz('start', 2.2, .5); await lev(0, 1, .9); await nap(2.6); await lev(1, 1.35, .5); await nap(1.2); Z.buzz('stop', .95, .62); await lev(1.35, 0, .9); Z.thock(.5); Z.thock(.26, .34); await nap(.8); const g = all().find((x) => x.come && x.no && Z.hasName(x.name)); await Z.say([{ k: 'no1', g: .28 }, ...Z.digits(g ? g.no : '740', .5), ...Z.digits(g ? g.no : '740', .55), { k: 'win', g: .35 }, ...(g ? [{ n: g.name, g: .1 }] : []), { k: 'end' }]); $('try').disabled = false; };
sndUI();
if (!$('stage').requestFullscreen) $('full').hidden = true;
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $('stage').requestFullscreen()).catch(() => { $('say').textContent = 'เปิดเต็มจอในหน้าต่างนี้ไม่ได้ ลองเปิดในเบราว์เซอร์บนคอมพิวเตอร์'; });
$('stage').addEventListener('click', () => { if (document.fullscreenElement) go(); });
document.querySelectorAll('#o-band button').forEach((b) => { b.onclick = () => judge(b.dataset.b); });
addEventListener('keydown', (e) => {
  const tag = e.target.tagName, c = e.code; if (view !== 'stage' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(tag)) return; const press = (id) => { if (!$(id).hidden && !$(id).disabled) $(id).click(); };
  if ((e.key === ' ' || e.key === 'Enter') && /^(BUTTON|SUMMARY)$/.test(tag)) return;
  if (e.key === ' ' || e.key === 'Enter' || c === 'PageDown' || c === 'ArrowRight') go(); else if (c === 'ArrowLeft' || c === 'PageUp') press('less'); else if (c === 'KeyE') press('fin'); else if (c === 'KeyR') press('redo');
  else if (c === 'Digit0') test($('tst').hidden); else if (/^Digit[1-8]$/.test(c)) setGame(GAMES[c[5] - 1][0]); else if (phase === 'band' && { KeyG: 1, KeyY: 1, KeyP: 1 }[c]) judge({ KeyG: 'single', KeyY: 'hold', KeyP: 'taken' }[c]); else return; e.preventDefault();
});

/* ---- ตั้งค่า ---- */
const look = () => { $('lk-led').setAttribute('aria-pressed', plain()); $('lk-drape').setAttribute('aria-pressed', !plain()); $('ratio').value = S.ratio; };
const setLook = (v) => { S.look = v; save(); look(); fit(); };
$('lk-led').onclick = () => setLook('plain'); $('lk-drape').onclick = () => setLook('drape'); $('ratio').onchange = () => { S.ratio = $('ratio').value; save(); fit(); }; $('test').onclick = () => test($('tst').hidden); look();
$('prz').value = S.prizes.join('\n');
const reset = (msg) => { win(null); S.results = []; S.deals = 0; G.reset(); sceneKey = ''; rack(); phase = 'idle'; save(); paint(); $('setmsg').textContent = msg; };
$('prz').onchange = () => { const p = $('prz').value.split('\n').map((x) => x.trim()).filter(Boolean); if (p.length) { S.prizes = p; save(); if (phase === 'idle') paint(); } };
let arm = 0; const msg = (t) => { $('regmsg').textContent = t; };
function regUI() {
  const L = all(), bad = reg.err === 'forbidden'; if ($('o-key')) $('o-key').hidden = !bad; $('o-reg').hidden = bad;
  $('reg-s').textContent = (reg.open ? 'เปิดรับชื่ออยู่' : 'ปิดรับชื่ออยู่') + ` · ลงชื่อแล้ว ${L.length} คน` + (reg.err === 'offline' ? ' · เน็ตหลุด ใช้รายชื่อล่าสุด' + (reg.at ? 'เมื่อ ' + new Date(reg.at).toLocaleTimeString('th-TH', { timeStyle: 'short' }) + ' น.' : '') : '');
  $('reg-o').textContent = reg.open ? 'ปิดรับชื่อ' : 'เปิดรับชื่อ'; $('reg-o').className = 'btn' + (reg.open ? ' line' : '');
  if (!$('reg').open) return; $('reg-l').replaceChildren(...L.slice().reverse().map((g) => { const li = document.createElement('li'), a = document.createElement('i'), b = document.createElement('span'), x = document.createElement('button'); a.textContent = g.no; b.textContent = g.name; x.type = 'button'; x.textContent = 'ลบ'; x.setAttribute('aria-label', `ลบ ${g.no} ${g.name}`); x.onclick = async () => { x.disabled = true; try { if (LIVE) { await LIVE.call('PUT', { remove: g.no }); await sync(); } else { if (!S.list) S.list = demo.slice(); S.list = S.list.filter((y) => y.no !== g.no); S.extra = S.extra.filter((y) => y.no !== g.no); save(); paint(); regUI(); } msg(`ลบ ${g.no} ${g.name} แล้ว`); } catch (e) { x.disabled = false; msg('ลบไม่ได้ ลองใหม่อีกครั้ง'); } }; li.append(a, b, x); return li; }));
}
$('reg').addEventListener('toggle', regUI);
$('reg-o').onclick = async () => { $('reg-o').disabled = true; try { await setOpen(!reg.open); msg(reg.open ? 'เปิดแล้ว แขกสแกน QR รับเลขได้เลย' : 'ปิดแล้ว พร้อมจับรางวัล'); } catch (e) { msg('เปลี่ยนไม่ได้ เช็กเน็ตแล้วลองใหม่'); } $('reg-o').disabled = false; };
$('reg-f').addEventListener('submit', async (e) => { e.preventDefault(); const name = $('reg-n').value.trim(); if (!name) return $('reg-n').focus(); try { const g = LIVE ? await LIVE.call('POST', { name, rid: LIVE.rid() }) : enrol(name); if (LIVE) await sync(); else { paint(); regUI(); } $('reg-n').value = ''; msg(`${g.name} ได้เลข ${g.no} เขียนใส่กระดาษให้ด้วยนะ`); } catch (err) { msg('เพิ่มไม่ได้ เช็กเน็ตแล้วลองใหม่'); } });
$('reg-p').onclick = () => { $('sign-q').replaceChildren(qrSvg(reg.url)); print(); };
$('reg-x').onclick = async () => { if (Date.now() - arm > 5000) { arm = Date.now(); $('reg-x').textContent = 'กดอีกครั้งเพื่อล้างทั้งหมด'; setTimeout(() => { $('reg-x').textContent = 'ล้างรายชื่อ เริ่มใหม่'; }, 5000); return; } arm = 0; try { if (LIVE) { await LIVE.call('PUT', { reset: true }); await sync(); } else { S.list = []; S.extra = []; S.open = true; reg.open = true; } reset('ล้างผลแล้ว'); regUI(); msg('ล้างรายชื่อแล้ว เลขที่ทดลองไว้ใช้ไม่ได้อีก'); } catch (e) { msg('ล้างไม่ได้ เช็กเน็ตแล้วลองใหม่'); } };
if ($('reg-d')) $('reg-d').onclick = () => { S.list = null; S.extra = []; S.open = true; reg.open = true; reset('ล้างผลแล้ว'); regUI(); msg('ใส่ชื่อสมมุติ 96 คนกลับมาแล้ว'); };
if ($('reg-w')) $('reg-w').onclick = async () => { try { const { wishes } = await LIVE.call('GET', null, '?wishes=1'); const q = (t) => '"' + String(t).replace(/"/g, '""') + '"', csv = '\ufeffเลข,ชื่อ,ข้อความ,อ่านเฉพาะบ่าวสาว\n' + wishes.map((w) => [w.no, w.name, w.text, w.priv ? 'ใช่' : ''].map(q).join(',')).join('\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'WN-wishes.csv'; a.click(); msg(`มีคำอวยพร ${wishes.length} ข้อความ`); } catch (e) { msg('โหลดไม่ได้ เช็กเน็ตแล้วลองใหม่'); } };
if ($('o-key')) $('o-key').addEventListener('submit', (e) => { e.preventDefault(); LIVE.setKey($('key').value.trim()); $('key').value = ''; sync(); });
$('clear').onclick = () => reset('ล้างผลแล้ว');

/* ---- เปิดหน้า ---- */
if ($('v-guest') && window.WNGUEST) guest = window.WNGUEST({ mine: S.mine || [], keep(l) { this.mine = S.mine = l; save(); }, state: async () => ({ phase: reg.open ? 'open' : 'closed' }),
  join: async (name, rid) => { if (!reg.open) throw { code: 'closed' }; return enrol(name, rid); }, wish: async (w) => { S.wishes.push(w); save(); } });
const hot = self.claude && self.claude.hot, draft = ['nm', 'wish2', 'wname', 'wnum', 'reg-n'].filter($);
if (hot && hot.snapshot) hot.snapshot(() => ({ g: game, v: view, d: draft.map((i) => $(i).value) }));
const start = (d) => { if (d && d.d) draft.forEach((i, k) => { $(i).value = d.d[k] || ''; }); if (d && GAMES.some((g) => g[0] === d.g)) game = d.g; show(!$('v-guest') ? 'stage' : (d && d.v) || (location.hash === '#stage' ? 'stage' : 'guest')); regUI(); };
if (LIVE) { game = 'join'; sync(); setInterval(() => { if (!document.hidden && (phase === 'idle' || !isDraw())) sync(); }, 5000); }
if (hot && hot.ready) hot.ready(start); else start(null);
if (document.fonts) { document.fonts.load('600 40px "Bodoni Moda"', '0').catch(() => 0); document.fonts.ready.then(() => wake()); }
window.WNLUCKY = { giveNumbers, demoList, pool, setGame, state: () => ({ game, phase, shown, winner, S, st: G.state() }) };
}
