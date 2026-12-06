"""Arrival standee 110 x 180 cm: Bob leading Eve by the hand (street-crossing photo), Bob carrying a leaning flag
pole with a waving swallowtail flag that reads "YOU'VE ARRIVED! / Let's celebrate!", standing on the suite's cream
plinth (venue name and date). Writes HTML (art, cut line) into OUT; render with render_walk.js.

    python3 print/signs/src/walk_standee.py COUPLE_RGBA.png OUTDIR
COUPLE_RGBA.png is the cut-out couple (transparent background), cropped at the shins.
"""
import sys, os, json, math, base64
import numpy as np, cv2, potrace

SRC, OUT = sys.argv[1:3]
os.makedirs(OUT, exist_ok=True)
W, H = 1100, 1800                                   # mm
INK, CREAM, MUTED, HAIR, FOLD = '#2B2925', '#F8F1E4', '#6E665C', '#8A817A', '#6E5A44'
PX = 2

rgba = cv2.imread(SRC, -1)
a = rgba[..., 3].astype(np.float32) / 255
ph, pw = a.shape
ok, png = cv2.imencode('.png', rgba, [cv2.IMWRITE_PNG_COMPRESSION, 9])
PHOTO = 'data:image/png;base64,' + base64.b64encode(png.tobytes()).decode()
# Bob's free fist: the leftmost point of the silhouette in the band of his hands
band = a[int(ph * .45):int(ph * .75)] > .5
yy, xx = np.where(band); i = np.argmin(xx)
FIST = ((xx[i] + 10) / pw, (yy[i] + int(ph * .45) + 14) / ph)

IW = 880; IH = IW * ph / pw
IX = W - IW - 60; IY = 600
PLY = IY + IH - 40                                  # plinth covers the cut at the shins
LEAN, POLE_TOP = 125, 190
bx, by = IX + FIST[0] * IW, IY + FIST[1] * IH       # bottom of the pole (in Bob's hand)
fx, fy = bx - LEAN, POLE_TOP                        # top of the pole
ANG = -math.degrees(math.atan2(LEAN, by + 40 - (POLE_TOP - 18)))

# ---------- the flag ----------
L, FH, NOTCH = 720, 300, 85
y0 = fy + 4
wave = lambda t: 52 * math.sin(math.pi * 2.0 * t + .35) * (.25 + .75 * t) + 12 * math.sin(math.pi * 5 * t) * t
hgt = lambda t: FH * (1 - .18 * t) * (1 - .05 * math.cos(math.pi * 2.0 * t + .35))
X = lambda t: fx + L * t
N = 56; ts = [k / N for k in range(N + 1)]
top = [(X(t), y0 + wave(t) + (FH - hgt(t)) / 2) for t in ts]
bot = [(X(t), y0 + wave(t) + (FH + hgt(t)) / 2) for t in ts]
pts = top + [(X(1) - NOTCH, y0 + wave(1) + FH / 2 + 6)] + bot[::-1]
FLAG = 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
folds = ''
for k in range(N):
    sl = wave(ts[k + 1]) - wave(ts[k])
    if sl > 0 and ts[k] < .93:
        q = [top[k], top[k + 1], bot[k + 1], bot[k]]
        folds += (f'<path d="M{q[0][0]:.1f} {q[0][1]:.1f}L{q[1][0]:.1f} {q[1][1]:.1f}L{q[2][0]:.1f} {q[2][1]:.1f}'
                  f'L{q[3][0]:.1f} {q[3][1]:.1f}Z" fill="{FOLD}" fill-opacity="{min(.15, sl * .035):.3f}"/>')
def line(dy, t0, t1):
    pp = [(X(t), y0 + wave(t) + FH / 2 + dy * (1 - .18 * t)) for t in [t0 + (t1 - t0) * j / 40 for j in range(41)]]
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pp)
L1, L2 = line(-30, .04, .86), line(66, .06, .84)
FLAG_SVG = f'''<g transform="rotate({ANG:.2f} {fx:.1f} {fy - 18:.1f})">
  <path d="{FLAG}" fill="{CREAM}"/>{folds}
  <path d="{FLAG}" fill="none" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
  <path id="t1" d="{L1}" fill="none"/><path id="t2" d="{L2}" fill="none"/>
  <text font-family="Quattrocento" font-weight="700" font-size="50" letter-spacing="5" fill="{INK}"><textPath href="#t1" startOffset="50%" text-anchor="middle">YOU’VE ARRIVED!</textPath></text>
  <text font-family="Pinyon Script" font-size="104" fill="{INK}"><textPath href="#t2" startOffset="50%" text-anchor="middle">Let’s celebrate!</textPath></text>
</g>
<line x1="{fx:.1f}" y1="{fy - 18:.1f}" x2="{bx:.1f}" y2="{by + 40:.1f}" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>
<circle cx="{fx:.1f}" cy="{fy - 26:.1f}" r="14" fill="{INK}"/>'''

PLINTH = f'''
  <rect x="50" y="{PLY:.1f}" width="{W - 100}" height="{H - PLY - 50:.1f}" rx="3" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>
  <rect x="68" y="{PLY + 18:.1f}" width="{W - 136}" height="{H - PLY - 86:.1f}" rx="2" fill="none" stroke="{HAIR}" stroke-width="1.6"/>
  <text x="{W / 2}" y="{PLY + 74:.1f}" text-anchor="middle" font-family="Quattrocento" font-size="27" letter-spacing="9" fill="{MUTED}">WELCOME TO THE WEDDING OF</text>
  <text x="{W / 2}" y="{PLY + 180:.1f}" text-anchor="middle" font-family="Pinyon Script" font-size="128" fill="{INK}">Eve &amp; Bob</text>
  <text x="{W / 2}" y="{PLY + 246:.1f}" text-anchor="middle" font-family="Noto Serif Thai" font-weight="300" font-size="46" fill="{INK}">บ้านเคียงสะหวัน · 16 · 01 · 2027</text>
  <text x="{W / 2}" y="{PLY + 290:.1f}" text-anchor="middle" font-family="Quattrocento" font-size="22" letter-spacing="7" fill="{MUTED}">#ETERNALLYWN</text>'''

# ---------- cut line: union of everything, 25 mm cream border, enclosed pockets > 30 mm cut out with a 12 mm rim ----------
mask = np.zeros((H * PX, W * PX), np.uint8)
fa = cv2.resize(a, (int(IW * PX), int(IH * PX)), interpolation=cv2.INTER_AREA)
oy, ox = int(IY * PX), int(IX * PX); hh, ww = fa.shape
mask[oy:oy + hh, ox:ox + ww] = np.maximum(mask[oy:oy + hh, ox:ox + ww], (fa > .35).astype(np.uint8) * 255)
R = cv2.getRotationMatrix2D((fx, fy - 18), -ANG, 1.0)
fp = np.hstack([np.array(pts), np.ones((len(pts), 1))]) @ R.T
cv2.fillPoly(mask, [np.int32(fp * PX)], 255)
cv2.line(mask, (int(fx * PX), int((fy - 26) * PX)), (int(bx * PX), int((by + 40) * PX)), 255, 16 * PX)
cv2.rectangle(mask, (50 * PX, int(PLY * PX)), ((W - 50) * PX, (H - 50) * PX), 255, -1)
art = mask.copy()
g = 25 * PX
mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * g + 1, 2 * g + 1)))
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (81, 81)))
def fill(m):
    p = cv2.copyMakeBorder(m, 4, 4, 4, 4, cv2.BORDER_CONSTANT, value=0)
    f = p.copy(); fm = np.zeros((p.shape[0] + 2, p.shape[1] + 2), np.uint8); cv2.floodFill(f, fm, (0, 0), 255)
    return (p | cv2.bitwise_not(f))[4:-4, 4:-4], cv2.bitwise_not(f)[4:-4, 4:-4]
mask, _ = fill(mask)
_, holes = fill(art)
holes = cv2.erode(holes, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (49, 49)))
n, lb, st, _ = cv2.connectedComponentsWithStats(holes)
holes = np.isin(lb, [k for k in range(1, n) if st[k][2] > 60 and st[k][3] > 60]).astype(np.uint8) * 255
mask[holes > 0] = 0
mask = (cv2.GaussianBlur(mask, (0, 0), 6) > 127).astype(np.uint8)
mask = cv2.resize(mask, (W, H), interpolation=cv2.INTER_AREA)
pl = potrace.Bitmap(mask == 0).trace(turdsize=50, alphamax=1.2, opticurve=True, opttolerance=.5)
cut = []
for c in pl:
    s = c.start_point; cut.append(f'M{s.x:.1f} {s.y:.1f}')
    for seg in c.segments:
        if seg.is_corner: cut.append(f'L{seg.c.x:.1f} {seg.c.y:.1f}L{seg.end_point.x:.1f} {seg.end_point.y:.1f}')
        else: cut.append(f'C{seg.c1.x:.1f} {seg.c1.y:.1f} {seg.c2.x:.1f} {seg.c2.y:.1f} {seg.end_point.x:.1f} {seg.end_point.y:.1f}')
    cut.append('Z')
CUT = ''.join(cut)

HEAD = ('<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
        'family=Pinyon+Script&family=Quattrocento:wght@400;700&family=Noto+Serif+Thai:wght@300&display=block">'
        '<style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>')
svg = lambda body: f'<svg id="c" xmlns="http://www.w3.org/2000/svg" width="{W}mm" height="{H}mm" viewBox="0 0 {W} {H}">{body}</svg>'
art_svg = (f'<path d="{CUT}" fill="{CREAM}" fill-rule="evenodd"/>' + FLAG_SVG
           + f'<image href="{PHOTO}" x="{IX:.1f}" y="{IY:.1f}" width="{IW:.1f}" height="{IH:.1f}" preserveAspectRatio="none"/>' + PLINTH)
open(os.path.join(OUT, 'arrive.html'), 'w').write(HEAD + svg(art_svg) + '</body></html>')
open(os.path.join(OUT, 'arrive_preview.html'), 'w').write(HEAD + svg(art_svg + f'<path d="{CUT}" fill="none" stroke="#EC008C" stroke-width="1.2"/>') + '</body></html>')
open(os.path.join(OUT, 'arrive_CUTLINE.html'), 'w').write(HEAD + svg(f'<path d="{CUT}" fill="none" stroke="#EC008C" stroke-width="1.2"/>') + '</body></html>')
json.dump({'W': W, 'H': H}, open(os.path.join(OUT, 'arrive_size.json'), 'w'))
print('fist share', [round(v, 3) for v in FIST], 'pole angle', round(ANG, 1), 'plinth top', round(PLY))
