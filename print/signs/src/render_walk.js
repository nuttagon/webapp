// node print/signs/src/render_walk.js OUTDIR -> print PDF (no cut line), CUTLINE PDF, preview PNG (with cut line)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2]; const { W, H } = JSON.parse(fs.readFileSync(path.join(OUT, 'arrive_size.json')));
const name = `WN_standee-arrived_${W / 10}x${H / 10}cm`;
(async () => {
  const b = await chromium.launch();
  for (const [src, dst] of [['arrive', `${name}.pdf`], ['arrive_CUTLINE', `${name}_CUTLINE.pdf`]]) {
    const p = await b.newPage();
    await p.goto('file://' + path.join(OUT, src + '.html'), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: path.join(OUT, dst), width: W + 'mm', height: H + 'mm', printBackground: true, pageRanges: '1' });
    await p.close(); console.log(dst);
  }
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.goto('file://' + path.join(OUT, 'arrive_preview.html'), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([w, h]) => { const s = document.getElementById('c'); s.setAttribute('width', w); s.setAttribute('height', h); document.body.style.background = '#6F6A60'; }, [W, H]);
  await p.screenshot({ path: path.join(OUT, 'preview_standee-arrived.png'), clip: { x: 0, y: 0, width: W, height: H } });
  await b.close();
})();
