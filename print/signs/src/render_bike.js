// node print/signs/src/render_bike.js OUTDIR  -> real-size PDFs (art with cut line, cut line only) + previews
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2]; const { W, H } = JSON.parse(fs.readFileSync(path.join(OUT, 'bike_size.json')));
(async () => {
  const b = await chromium.launch();
  for (const d of ['L', 'R']) for (const n of [`bike_${d}`, `bike_${d}_CUTLINE`]) {
    const p = await b.newPage();
    await p.goto('file://' + path.join(OUT, n + '.html'), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.pdf({ path: path.join(OUT, `WN_standee-bike_${W / 10}x${H / 10}cm_${n.replace('bike_', '')}.pdf`), width: W + 'mm', height: H + 'mm', printBackground: true, pageRanges: '1' });
    if (!n.includes('CUTLINE')) {
      await p.setViewportSize({ width: W, height: H });
      await p.evaluate(([w, h]) => { const s = document.getElementById('c'); s.setAttribute('width', w); s.setAttribute('height', h); document.body.style.background = '#6F6A60'; }, [W, H]);
      await p.screenshot({ path: path.join(OUT, `preview_standee-bike_${d}.png`), clip: { x: 0, y: 0, width: W, height: H } });
    }
    await p.close(); console.log(n);
  }
  await b.close();
})();
