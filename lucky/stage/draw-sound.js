/* เสียงวันหวยออก: สังเคราะห์ใหม่ทั้งหมดจากค่าที่วัด ไม่มีไฟล์เสียงจากรายการถ่ายทอดสด
   ออด = ไฟบ้าน 50 Hz ให้โทน ~100 Hz กับฮาร์มอนิก · วงล้อ = ลูกยางกระทบผนังใส เสียงทึบราว 600–1600 Hz */
window.WNSOUND = () => {
  let ac = null, out = null, bed = null, spinG = null, spinS = null, lvl = 0, on = true; const live = new Set();
  const DB = { start: (h) => ({ 1: -63, 2: -63, 3: -59, 4: -55, 5: -55, 6: -59, 7: -60, 8: -60, 9: -60, 10: -58, 11: -53, 12: -47, 13: -54, 14: -51, 15: -51 }[h] ?? (h < 26 ? -56.5 : h < 51 ? -65 : -67.5)),
    stop: (h) => ({ 1: -68, 2: -68, 3: -65, 4: -62, 5: -66, 6: -61, 7: -66, 8: -66, 9: -64, 10: -64, 11: -66, 12: -66, 13: -63, 14: -63, 25: -61, 28: -63, 31: -63 }[h] ?? (h < 26 ? -66 : h < 51 ? -66 : -68.5)) }, wave = {};
  function bind(ctx) {
    if (ac === ctx || !ctx) return; ac = ctx; out = ac.createGain(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = .004; c.release.value = .16; out.connect(c).connect(ac.destination); out.gain.value = on ? 1 : 0; bed = ac.createGain(); bed.gain.value = .8; bed.connect(out);
    for (const k of ['start', 'stop']) { const N = 101, re = new Float32Array(N), im = new Float32Array(N); let s = 20011; for (let h = 1; h < N; h++) { s = (s * 16807) % 2147483647; const a = 10 ** ((DB[k](h) + 47) / 20), p = (s / 2147483647 - .5) * 1.5; re[h] = a * Math.sin(p); im[h] = a * Math.cos(p); } wave[k] = ac.createPeriodicWave(re, im); }
  }
  function buzz(kind, len, vol = .5, t = 0) {
    if (!ac || !on) return; const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.setPeriodicWave(wave[kind]); o.frequency.value = 99.8; o.detune.setValueAtTime(-35, T); o.detune.linearRampToValueAtTime(0, T + .05);
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + .012); g.gain.setValueAtTime(vol, T + len); g.gain.exponentialRampToValueAtTime(.0005, T + len + .07); o.connect(g).connect(out); o.start(T); o.stop(T + len + .1); live.add(o); o.onended = () => live.delete(o);
  }
  // ลูกยางหลายลูกกลิ้งกระทบกัน วนได้ไม่มีรอยต่อ
  function rollBuffer() {
    const sr = ac.sampleRate, n = Math.round(sr * 6), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0); let s = 7331; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, G = () => (R() + R() + R() + R() - 2) * 1.2;
    const grain = (at, f, tau, a) => { const L = Math.min(n, Math.round(tau * 6.5 * sr)), w = 2 * Math.PI * f / sr, k = Math.exp(-1 / (tau * sr)), p = R() * 6.28; let e = a; for (let i = 0; i < L; i++) { const at2 = i < 40 ? i / 40 : 1; d[(at + i) % n] += e * at2 * Math.sin(w * i + p); e *= k; } };
    for (let i = 0; i < 6 * 120; i++) { const at = Math.floor(R() * n), a = .05 + .30 * R() ** 3, f = 850 * 2 ** (G() * .5); grain(at, f, .006 + .008 * R(), a); grain(at, f * (1.7 + R() * .5), .004 + .004 * R(), a * 1.25); if (R() < .5) grain(at, 190 + 230 * R(), .016, a * .5); let pv = 0; for (let j = 0, L = Math.round(sr * .006); j < L; j++) { const x = R() - .5, hp = x - pv * .55; pv = x; d[(at + j) % n] += hp * a * .62 * Math.exp(-j / (sr * .0016)) * Math.min(1, j / 12); } }
    let y1 = 0, y2 = 0, lp = 0; const X = Math.round(sr * .25), q = new Float32Array(n + X); for (let i = 0; i < n + X; i++) { const x = R() - .5; lp += .11 * (x - lp); y1 += .05 * (lp - y1); y2 = lp - y1 * .55; q[i] = y2 * .20 + x * .012; } for (let i = 0; i < n; i++) { const m = i < X ? i / X : 1; d[i] += q[i] * m + (i < X ? q[n + i] * (1 - m) : 0); }
    let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= .8 / pk; return b;
  }
  function spin(v) {                      // v = ความเร็ววงล้อ 0..1.35
    v = on && ac ? Math.max(0, v) : 0; if (Math.abs(v - lvl) < .015 && (v > 0) === (lvl > 0)) return; lvl = v; if (!ac) return;
    if (v > .03 && !spinS) { spinG = ac.createGain(); spinG.gain.value = 0; spinG.connect(bed); spinS = ac.createBufferSource(); spinS.buffer = (spin.b ||= rollBuffer()); spinS.loop = true; spinS.connect(spinG); spinS.start(0, Math.random() * 5); }
    if (!spinS) return; const T = ac.currentTime; spinG.gain.setTargetAtTime(v > .03 ? Math.min(.95, .62 * v ** 1.2) : 0, T, .09); spinS.playbackRate.setTargetAtTime(.84 + .17 * v, T, .12);
    if (v <= .03) { const a = spinS; spinS = null; a.stop(T + .6); }
  }
  const thock = (vol, t = 0) => { if (!ac || !on) return; const T = ac.currentTime + t; [[640, .05, 1], [1080, .025, .55], [240, .06, .6]].forEach(([f, len, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.12, T); o.frequency.exponentialRampToValueAtTime(f, T + .02); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol * a, T + .002); g.gain.exponentialRampToValueAtTime(.0006, T + len * 2.4); o.connect(g).connect(out); o.start(T); o.stop(T + len * 2.6); }); };
  /* พิธีกร: คลิปเสียงใน voice.js ใช้ได้ทุกเครื่อง · ชื่อที่ไม่มีคลิปใช้เสียงพูดไทยในเครื่องแทน (ถ้ามี) */
  const V = window.WNVOICE || null, buf = {}, SS = window.speechSynthesis; let th = null, tok = 0, srcs = [];
  const norm = (s) => String(s).toLowerCase().replace(/^(คุณ|นางสาว|นาย|นาง|น\.ส\.|ภก\.|ภญ\.)\s*/, '').replace(/\s+/g, ' ').trim();
  const load = (set) => (buf[set] ||= new Promise((ok) => { try { const b = atob(V[set].b), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); ac.decodeAudioData(u.buffer, ok, () => ok(null)); } catch (e) { ok(null); } }));
  const sets = V ? Object.keys(V).filter((k) => k !== 'core') : [], clipOf = (x) => { if (!V) return null; if (!x.n) return V.core.i[x.k] ? { set: 'core', at: V.core.i[x.k] } : null; for (const n of [norm(x.n), norm(x.n).replace(/^(พี่|น้อง)\s*/, '')]) for (const k of sets) if (V[k].i[n]) return { set: k, at: V[k].i[n] }; return null; };
  const find = () => { try { const v = SS.getVoices().filter((x) => /^th/i.test(x.lang)); th = v.find((x) => x.localService && /kanya/i.test(x.name)) || v.find((x) => x.localService) || v[0] || null; } catch (e) { th = null; } return th; };
  if (SS) { find(); SS.addEventListener && SS.addEventListener('voiceschanged', () => { find(); api.onvoice && api.onvoice(); }); }
  const hush = () => { tok++; if (bed) duck(false); srcs.forEach((o) => { try { o.stop(); } catch (e) { /* จบแล้ว */ } }); srcs = []; try { SS && SS.cancel(); } catch (e) { /* ไม่มีเสียงพูด */ } };
  const device = (text, me) => new Promise((ok) => { if (!SS || !find()) return ok(false); let fin = false; const end = (v) => { if (!fin) { fin = true; clearTimeout(a); clearTimeout(b); clearInterval(c); ok(v); } }, a = setTimeout(() => end(true), 9000), b = setTimeout(() => { if (!SS.speaking && !SS.pending) end(false); }, 2500), c = setInterval(() => me !== tok && end(true), 80), u = new SpeechSynthesisUtterance(text); u.voice = th; u.lang = 'th-TH'; u.onend = () => end(true); u.onerror = () => end(false); SS.speak(u); });
  // seq = [{k:'d7'} | {n:'ชื่อแขก'}, t: ข้อความสำรอง, g: เว้นหลังพูด (วินาที)] · คืน true เมื่อได้พูดอย่างน้อย 1 คำ
  const duck = (v) => { if (bed) bed.gain.setTargetAtTime(v ? .2 : .8, ac.currentTime, v ? .05 : .18); };      // มีคนพูด วงล้อเบาลง
  async function say(seq) { const me = tok + 1; const v = await sayNow(seq); if (me === tok) duck(false); return v; }
  async function sayNow(seq) {
    hush(); duck(true); const me = tok; if (!on || !ac) return false; let any = false;
    for (let i = 0; i < seq.length && me === tok;) {
      const run = []; while (i < seq.length && clipOf(seq[i])) run.push(seq[i++]);
      if (run.length) {
        const B = {}; for (const x of run) { const c = clipOf(x); B[c.set] = await load(c.set); } if (me !== tok) return any; let T = ac.currentTime + .03;
        for (const x of run) { const c = clipOf(x), b = B[c.set]; if (!b) continue; const o = ac.createBufferSource(), g = ac.createGain(); o.buffer = b; g.gain.value = 1.25; o.connect(g).connect(out); o.start(T, Math.max(0, c.at[0] - .03), c.at[1] + .1); srcs.push(o); T += c.at[1] + (x.g ?? .1); any = true; }
        await new Promise((ok) => { const t0 = setInterval(() => { if (me !== tok || ac.currentTime >= T) { clearInterval(t0); ok(); } }, 40); setTimeout(() => { clearInterval(t0); ok(); }, (T - ac.currentTime + 2) * 1000); });
      } else { const x = seq[i++]; if (x.t && await device(x.t, me)) any = true; }
    }
    return any;
  }
  const digits = (n, last = .1) => [...String(n)].map((c, i, a) => ({ k: 'd' + c, t: ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'][+c], g: i === a.length - 1 ? last : .07 }));
  const ready = () => { if (V && ac) load('core'); };
  const api = { bind, buzz, spin, thock, say, hush, digits, ready, can: () => !!V || !!find(), prep: (n) => { const c = ac && clipOf({ n }); if (c) load(c.set); }, hasName: (n) => !!clipOf({ n }), device: () => (find() ? th.name : ''), set: (v) => { on = v; if (out) out.gain.setTargetAtTime(v ? 1 : 0, ac.currentTime, .02); if (!v) { hush(); spin(0); } } };
  return api;
};
