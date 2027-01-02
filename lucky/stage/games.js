/* เกมสายรัดข้อมือ: แต่ละเกมคือฟังก์ชันที่บอกว่า "ตอนนี้จอแสดงอะไร และกดปุ่มแล้วเกิดอะไร"
   app.js เป็นคนวาดจอ เล่นเสียง และจำค่า */
window.WNGAMES = (A) => {
  const { S, reg, qrSvg, closeReg, goTo, save, run, ding, roll, hit, tone, fanfare, boom, win, paint } = A;
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const pic = (src, cls) => { const i = el('img', cls); i.src = src; i.alt = ''; return i; };
  const BAND = {
    single: { en: 'SINGLE', th: 'โสดแบบมีระดับ', color: 'เขียว' },
    hold: { en: 'HOLD', th: 'ติดจอง รอโอน', color: 'เหลือง' },
    taken: { en: 'TAKEN', th: 'Reserved ตลอดชีพ', color: 'ชมพู' },
  };
  const band = (k) => pic(`band-${k}.webp`, 'bandpic');
  const card = (k, ...more) => el('div', 'bcard', band(k), el('b', '', BAND[k].th), ...more);
  const frame = (...kids) => el('div', 'fr', pic('frame.webp'), el('div', 'frin', ...kids));
  const YEARS = [1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
  let st = { step: 0, n: 0, won: false, busy: false };
  const reset = () => { st = { step: 0, n: 0, won: false, busy: false }; };
  const to = (o) => { Object.assign(st, o); paint(); };
  const wname = (none) => A.name() || none;
  const again = { next: 'กลับหน้าเริ่มเกม', act: () => { win(null); reset(); paint(); } };
  const announce = (w, heart) => { win(w); fanfare(); boom(heart); to({ won: true }); };
  const bump = () => { hit(.3, 190, .16); tone(196, 0, .35, .16, 'triangle'); };

  const games = {
    rest: () => ({ title: '', scene: () => [el('div', 'rest', el('div', 'fr', el('div', 'face'), pic('frame.webp')), el('div', 'nm', 'Wanida & Nattakorn'), el('div', 'dt', '16 · 01 · 2027   #EternallyWN'))], say: 'จอพักระหว่างเกม เลือกเกมถัดไปจากแถบด้านบน' }),

    join: () => ({
      title: 'ลุ้น 3 รางวัลคืนนี้', key: 'join' + reg.url + reg.open, line: reg.open ? ['มีคนลุ้นแล้ว ', [String(reg.n())], ' คน'] : reg.n() ? ['ปิดรับชื่อแล้ว ', [String(reg.n())], ' คนเตรียมลุ้น'] : ['เดี๋ยวเปิดให้สแกนรับเลขนะ'],
      scene: () => [el('div', 'join' + (reg.open ? '' : ' off'), el('div', 'qr', qrSvg(reg.url)), el('div', 'jt', el('b', '', 'สแกนรับเลข'), el('span', '', 'พิมพ์แค่ชื่อ'), el('span', '', 'ขูดดูเลขของคุณ'), el('span', '', 'รอลุ้นหน้าเวที')))],
      say: !A.live ? 'QR ในตัวอย่างนี้ยังสแกนใช้จริงไม่ได้ ต้องขึ้นเว็บก่อน' : reg.open ? 'เปิดค้างไว้ตอนแขกทยอยมาถึง ยอดเพิ่มเองทุก 5 วินาที' : 'กดเปิดรับชื่อในส่วนรับชื่อหน้างานด้านล่างก่อน', next: reg.open ? 'ปิดรับชื่อ แล้วไปจับรางวัล' : 'ไปจับรางวัล', act: async () => { st.busy = true; paint(); await closeReg(); st.busy = false; goTo('lotto'); } }),

    hearts: () => {
      if (st.won) return { title: '', say: 'เชิญผู้ชนะขึ้นเวที', ...again };
      if (st.step === 0) return {
        title: 'หัวใจติดสาย', line: ['ถูกใจใคร แปะหัวใจบนสายของคนนั้น'],
        scene: () => [['single', 3], ['hold', 3], ['taken', 1]].map(([k, n]) => card(k, el('div', 'hrow', ...Array.from({ length: n }, () => pic('heart.webp'))), el('small', '', k === 'taken' ? 'หัวใจแม่สื่อ' : `ได้ ${n} ดวง`))),
        say: 'เปิดค้างไว้ช่วงแขกลงทะเบียนและกินข้าว พอใกล้ปิดงานค่อยกดนับหัวใจ', next: 'เริ่มนับหัวใจ', act: () => to({ step: 1 }) };
      if (st.step === 1) return {
        title: 'โสดมีระดับแห่งค่ำคืน', line: ['สายเขียวกับสายเหลือง นับหัวใจแล้วยืนขึ้น'], scene: () => [card('single'), card('hold')],
        say: 'รอให้ทุกคนยืนและนับเสร็จก่อน', next: 'เริ่มคัดออก', act: () => { bump(); to({ step: 2, n: 1 }); } };
      return {
        title: 'โสดมีระดับแห่งค่ำคืน', line: st.n === 1 ? ['ยังไม่มีหัวใจ นั่งลงก่อนนะ'] : ['มีไม่ถึง ', [String(st.n)], ' ดวง นั่งลงก่อนนะ'],
        scene: () => [el('div', 'bigheart', pic('heart.webp'), el('span', '', String(st.n)))],
        say: 'กดเพิ่มทีละดวงจนเหลือคนเดียว แล้วกดประกาศผล', next: `เพิ่มเป็น ${st.n + 1} ดวง`, act: () => { bump(); to({ n: st.n + 1 }); },
        less: ['ถอยกลับ 1 ดวง', () => (st.n > 1 ? to({ n: st.n - 1 }) : to({ step: 1 }))], name: 'ชื่อผู้ชนะ (ไม่ใส่ก็ได้)',
        fin: ['เหลือคนเดียวแล้ว ประกาศผล', () => announce({ k: 'โสดมีระดับแห่งค่ำคืน', n: st.n, u: 'ดวง', w: wname('คนนี้เลย'), t: 'หัวใจบนสายเยอะที่สุดในงาน' }, true)] };
    },

    deals: () => {
      if (st.won) return { title: '', say: `ยอดปิดงาน ${S.deals} คู่`, next: 'กลับไปนับต่อ', act: () => { win(null); reset(); paint(); } };
      return {
        title: 'คืนนี้ปิดดีลไปแล้ว', line: ['คนโสดจับคู่มาด้วยกัน แลกสายเหลืองได้เลย'], key: 'deals',
        scene: () => [el('div', 'deal', el('div', 'dl', band('single')), frame(el('span', 'num', String(S.deals)), el('span', 'unit', 'คู่')), el('div', 'dr', band('single')), el('div', 'dh', band('hold')))],
        live: (box) => { const n = box.querySelector('.num'); if (n) n.textContent = S.deals; },
        say: 'มีคู่มาแลกสายเหลืองที่โต๊ะลงทะเบียน กดเพิ่ม 1 ครั้ง ยอดจำไว้ให้แม้ปิดหน้านี้', next: 'ปิดดีลเพิ่ม 1 คู่',
        act: async () => {
          st.busy = true; paint(); const box = A.box(), d = box.querySelector('.deal'); d.classList.add('go'); roll(.6); await run(.75, () => {});
          S.deals++; save(); st.busy = false; ding(2); boom(true, 46); paint(); await run(1.7, () => {}); d.classList.remove('go');
        },
        less: ['กดเกิน ลบ 1 คู่', () => { if (S.deals) { S.deals--; save(); paint(); } }],
        fin: ['ประกาศยอดปิดงาน', () => announce({ k: 'คืนนี้ปิดดีลไป', n: S.deals, u: 'คู่', w: S.deals ? 'ขอให้ได้โอนกันทุกคู่' : 'ยังไม่มีใครยอมโอน', t: 'ติดจอง รอโอน' }, true)] };
    },

    longest: () => {
      if (st.won) return { title: '', say: 'เชิญคู่ชนะขึ้นเวที ให้พรบ่าวสาว', ...again };
      if (st.step === 0) return {
        title: 'Reserved ตลอดชีพ', line: ['คู่ที่ใส่สายชมพู ยืนขึ้นพร้อมกันเลย'], scene: () => [el('div', 'solo', band('taken'))],
        say: 'รอให้ทุกคู่ยืนก่อน', next: 'เริ่มนับปี', act: () => { bump(); to({ step: 1, n: 0 }); } };
      const y = YEARS[st.n], more = YEARS[st.n + 1];
      return {
        title: 'Reserved ตลอดชีพ', line: ['คบกันไม่ถึง ', [String(y)], ' ปี นั่งลง'],
        scene: () => [el('div', 'belt', frame(el('span', 'num', String(y)), el('span', 'unit', 'ปี')), band('taken'))],
        say: 'กดเพิ่มปีไปเรื่อยๆ จนเหลือคู่เดียว แล้วกดประกาศผล', next: more ? `ไปที่ ${more} ปี` : 'ครบแล้ว กดประกาศผล', act: more ? () => { bump(); to({ n: st.n + 1 }); } : null,
        less: ['ถอยกลับ', () => (st.n ? to({ n: st.n - 1 }) : to({ step: 0 }))], name: 'ชื่อคู่ชนะ (ไม่ใส่ก็ได้)', num: 'คบกันกี่ปี',
        fin: ['เหลือคู่เดียวแล้ว ประกาศผล', () => announce({ k: 'คู่ที่รักกันนานที่สุดในงาน', n: A.num() || y, u: 'ปี', w: wname('คู่นี้เลย'), t: 'ขอหนึ่งพรให้บ่าวสาวหน่อย' }, true)] };
    },

    bouquet: () => {
      if (st.won) return { title: '', say: 'ส่งสายชมพูให้คนรับช่อใส่เพิ่ม', ...again };
      if (st.step === 0) return {
        title: 'โยนช่อดอกไม้', line: ['สายเขียวกับสายเหลือง ออกมาหน้าเวทีเลย'], scene: () => [card('single'), card('hold')],
        say: 'รอเจ้าสาวหันหลังพร้อมโยน แล้วกดนับถอยหลัง', next: 'นับถอยหลัง', act: async () => {
          for (const n of [3, 2, 1]) { to({ step: 1, n, busy: true }); hit(.4, 170, .2); tone(330, 0, .3, .2, 'triangle'); await run(1, () => {}); if (st.n !== n) return; }
          to({ step: 2, n: 0, busy: false }); tone(660, 0, .9, .22, 'triangle'); tone(990, 0, .9, .1); roll(1.2);
        } };
      const go = st.step === 2;
      return {
        title: 'โยนช่อดอกไม้', line: go ? ['ใครรับได้ ชูมือขึ้น'] : ['เตรียมตัว'], scene: () => [frame(el('span', go ? 'word' : 'num', go ? 'โยน!' : String(st.n)))],
        say: go ? 'ใครรับได้ กดประกาศผล' : 'กำลังนับถอยหลัง', name: 'ชื่อคนรับช่อ (ไม่ใส่ก็ได้)', next: 'มีคนรับแล้ว ประกาศผล',
        act: go ? () => announce({ k: 'จองคิวแต่งคนต่อไป', img: 'band-taken.webp', w: wname('คนนี้เลย'), t: 'รับสาย Reserved ตลอดชีพ ไปใส่เพิ่ม' }, true) : null,
        less: go ? ['โยนใหม่', () => to({ step: 0, n: 0 })] : null };
    },
  };

  /* หวยรอบคนโสด: จอขอดูสาย และคำตัดสินตามสี */
  const checkBand = (w, choose) => ({
    title: 'ขอดูสายข้อมือหน่อย', line: [w.name],
    scene: () => ['single', 'hold', 'taken'].map((k) => { const b = el('button', 'bcard pick', band(k), el('b', '', 'สาย' + BAND[k].color)); b.type = 'button'; b.onclick = (e) => { e.stopPropagation(); choose(k); }; return b; }),
  });
  const verdict = (k, w) => k === 'taken'
    ? { k: 'มีเจ้าของแล้ว รับไม่ได้', img: 'band-taken.webp', w: `ยกให้คนโสด${w.table ? 'โต๊ะ ' + w.table : 'ในโต๊ะ'}`, t: 'เลือกมา 1 คน แล้วบอกหน่อยว่าทำไมต้องคนนี้' }
    : k === 'hold' ? { k: 'ยังไม่ปิดดีล ถือว่ายังโสด', img: 'band-hold.webp', w: w.name, t: 'รับรางวัลได้เลย' }
      : { k: 'โสดจริง โสดแบบมีระดับ', img: 'band-single.webp', w: w.name, t: 'รับรางวัลได้เลย' };

  return { games, state: () => st, reset, checkBand, verdict, BAND };
};
