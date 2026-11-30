"""Die-cut standee 90 x 180 cm from the tandem-bike photo (NZ shoot): the couple on the bike riding on a cream
plinth (venue name + arrow), and a swallowtail ribbon tied to Eve's champagne bottle streaming back over their
heads with 'Eve & Bob · 16 · 01 · 2027'. Writes HTML (art, cut line) per direction into OUT; render_bike.js
turns them into real-size PDFs.

    python3 print/signs/src/bike_standee.py PHOTO.jpg MASK.png OUTDIR
MASK is a soft alpha of the couple + bike (white = keep), e.g. from an ISNet/rembg model.
"""
import sys, os, json, math, base64, re
import numpy as np, cv2, potrace

PHOTO, MASK, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
W, H = 900, 1800                                   # mm
INK, CREAM, MUTED, HAIR = '#2B2925', '#F8F1E4', '#6E665C', '#8A817A'
PX = 2                                             # raster px per mm for the cut line

# ---------- the photo ----------
im = cv2.imread(PHOTO); m = cv2.imread(MASK, 0).astype(np.float32) / 255
b = (m > .5).astype(np.uint8)
n, lb, st, _ = cv2.connectedComponentsWithStats(b)
keep = np.isin(lb, [k for k in range(1, n) if st[k][4] > .002 * b.size])
m[~cv2.dilate(keep.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)] = 0
ys, xs = np.where(m > .5); pad = 8
x0, x1, y0, y1 = max(0, xs.min() - pad), xs.max() + pad + 1, max(0, ys.min() - pad), ys.max() + pad + 1
im, m = im[y0:y1, x0:x1], m[y0:y1, x0:x1]
ph, pw = m.shape
# Eve's bottle neck: top of the tallest blob in the right third (where the ribbon is tied)
right = (m[:, int(pw * .66):] > .5)
ry, rx = np.where(right); i = np.argmin(ry)
neck = ((rx[i] + int(pw * .66)) / pw, (ry[i] + .042 * ph) / ph)  # the neck, just below the cork spray
big = cv2.resize(im, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
big = cv2.addWeighted(big, 1.35, cv2.GaussianBlur(big, (0, 0), 2.0), -.35, 0)
a = cv2.resize(m, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
a = cv2.GaussianBlur(np.clip((a - .3) / .4, 0, 1), (0, 0), 1.0)
ok, png = cv2.imencode('.png', np.dstack([big, (a * 255).astype(np.uint8)]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
PHOTO_URI = 'data:image/png;base64,' + base64.b64encode(png.tobytes()).decode()

# ---------- layout (mm) ----------
PLY = 1395                         # plinth top
FT = 300                           # figure top (cork spray)
FH = PLY + 14 - FT                 # wheels rest on the plinth
FW = FH * pw / ph
FX0 = (W - FW) / 2 + 40            # nudge right: the ribbon streams back over Bob's head on the left

def ribbon(direction):
    """swallowtail ribbon from the bottle neck, waving back over the heads; returns svg + polygon for the cut"""
    flip = direction == 'R'
    fx = FX0 + (1 - neck[0]) * FW if flip else FX0 + neck[0] * FW
    ay = FT + neck[1] * FH
    dirn = 1 if flip else -1
    L, hh, notch = 560, 190, 70
    sx, sy = fx + dirn * 40, ay - 120                     # where the ribbon starts (tied with a short knot)
    wave = lambda t: 42 * math.sin(math.pi * 2.0 * t + .6) * (.3 + .7 * t) - 40 * t
    X = lambda t: sx + dirn * L * t
    hgt = lambda t: hh * (1 - .22 * t) * (1 - .05 * math.cos(math.pi * 2 * t + .6))
    N = 48; ts = [k / N for k in range(N + 1)]
    top = [(X(t), sy + wave(t) - hgt(t) / 2) for t in ts]
    bot = [(X(t), sy + wave(t) + hgt(t) / 2) for t in ts]
    tail = (X(1) - dirn * notch, sy + wave(1))
    pts = top + [tail] + bot[::-1]
    d = 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'
    folds = ''
    for k in range(N):
        sl = wave(ts[k + 1]) - wave(ts[k])
        if sl > 0 and ts[k] < .93:
            q = [top[k], top[k + 1], bot[k + 1], bot[k]]
            folds += (f'<path d="M{q[0][0]:.1f} {q[0][1]:.1f}L{q[1][0]:.1f} {q[1][1]:.1f}L{q[2][0]:.1f} {q[2][1]:.1f}'
                      f'L{q[3][0]:.1f} {q[3][1]:.1f}Z" fill="#6E5A44" fill-opacity="{min(.16, sl * .045):.3f}"/>')
    def line(dy, a0, a1):
        pp = [(X(t), sy + wave(t) + dy * (1 - .22 * t)) for t in [a0 + (a1 - a0) * j / 30 for j in range(31)]]
        pp.sort(key=lambda v: v[0])
        return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pp)
    l1, l2 = line(-6, .08, .86), line(48, .12, .80)
    knot = (f'<path d="M{fx:.1f} {ay:.1f}C{fx + dirn * 4:.1f} {ay - 50:.1f} {sx - dirn * 6:.1f} {sy + 50:.1f} {sx:.1f} {sy + 24:.1f}" '
            f'fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>'
            f'<circle cx="{fx:.1f}" cy="{ay:.1f}" r="5" fill="{INK}"/>')
    svg = f'''{knot}
  <path d="{d}" fill="{CREAM}"/>{folds}
  <path d="{d}" fill="none" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
  <path id="r1{direction}" d="{l1}" fill="none"/><path id="r2{direction}" d="{l2}" fill="none"/>
  <text font-family="Pinyon Script" font-size="96" fill="{INK}"><textPath href="#r1{direction}" startOffset="50%" text-anchor="middle">Eve &amp; Bob</textPath></text>
  <text font-family="Quattrocento" font-size="28" letter-spacing="8" fill="{MUTED}"><textPath href="#r2{direction}" startOffset="50%" text-anchor="middle">16 · 01 · 2027</textPath></text>'''
    return svg, pts, [(fx, ay), (sx, sy + 20)]

def plinth(direction):
    flip = direction == 'R'
    ax, ay, al = W / 2, PLY + 280, 260; a = al * .13
    tip = ax + al / 2 if flip else ax - al / 2; bk = -1 if flip else 1
    arrow = (f'<path d="M{ax - al / 2} {ay}H{ax + al / 2}"/>'
             f'<path d="M{tip + bk * a} {ay - a * .8}L{tip} {ay}L{tip + bk * a} {ay + a * .8}"/>')
    return f'''
  <rect x="45" y="{PLY}" width="{W - 90}" height="{H - PLY - 45}" rx="3" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>
  <rect x="63" y="{PLY + 18}" width="{W - 126}" height="{H - PLY - 81}" rx="2" fill="none" stroke="{HAIR}" stroke-width="1.6"/>
  <text x="{W / 2}" y="{PLY + 74}" text-anchor="middle" font-family="Quattrocento" font-size="24" letter-spacing="8" fill="{MUTED}">THE WEDDING OF EVE &amp; BOB</text>
  <text x="{W / 2}" y="{PLY + 164}" text-anchor="middle" font-family="Noto Serif Thai" font-weight="300" font-size="80" fill="{INK}">บ้านเคียงสะหวัน</text>
  <text x="{W / 2}" y="{PLY + 208}" text-anchor="middle" font-family="Quattrocento" font-size="25" letter-spacing="9" fill="{MUTED}">BAAN KIANG SAWAN</text>
  <g fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">{arrow}</g>'''

def cut_path(direction, rib_pts, knot):
    flip = direction == 'R'
    cw, ch = W * PX, H * PX
    mask = np.zeros((ch, cw), np.uint8)
    fa = cv2.resize(m, (int(FW * PX), int(FH * PX)), interpolation=cv2.INTER_AREA)
    if flip: fa = fa[:, ::-1]
    ox, oy = int((W - FX0 - FW if flip else FX0) * PX), int(FT * PX)
    hh, ww = fa.shape; mask[oy:oy + hh, ox:ox + ww] = np.maximum(mask[oy:oy + hh, ox:ox + ww], (fa > .35).astype(np.uint8) * 255)
    cv2.fillPoly(mask, [np.int32(np.array(rib_pts) * PX)], 255)
    cv2.line(mask, tuple(int(v * PX) for v in knot[0]), tuple(int(v * PX) for v in knot[1]), 255, 10 * PX)
    cv2.rectangle(mask, (45 * PX, PLY * PX), ((W - 45) * PX, (H - 45) * PX), 255, -1)
    g = 25 * PX
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * g + 1, 2 * g + 1)))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (81, 81)))
    pad = cv2.copyMakeBorder(mask, 4, 4, 4, 4, cv2.BORDER_CONSTANT, value=0)
    ff = pad.copy(); fm = np.zeros((pad.shape[0] + 2, pad.shape[1] + 2), np.uint8); cv2.floodFill(ff, fm, (0, 0), 255)
    mask = (pad | cv2.bitwise_not(ff))[4:-4, 4:-4]                       # no holes: the wheels stay solid board
    mask = (cv2.GaussianBlur(mask, (0, 0), 6) > 127).astype(np.uint8)
    mask = cv2.resize(mask, (W, H), interpolation=cv2.INTER_AREA)
    pl = potrace.Bitmap(mask == 0).trace(turdsize=50, alphamax=1.2, opticurve=True, opttolerance=.5)
    out = []
    for c in pl:
        s = c.start_point; out.append(f'M{s.x:.1f} {s.y:.1f}')
        for seg in c.segments:
            if seg.is_corner: out.append(f'L{seg.c.x:.1f} {seg.c.y:.1f}L{seg.end_point.x:.1f} {seg.end_point.y:.1f}')
            else: out.append(f'C{seg.c1.x:.1f} {seg.c1.y:.1f} {seg.c2.x:.1f} {seg.c2.y:.1f} {seg.end_point.x:.1f} {seg.end_point.y:.1f}')
        out.append('Z')
    return ''.join(out)

HEAD = ('<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
        'family=Pinyon+Script&family=Quattrocento&family=Noto+Serif+Thai:wght@300&display=block">'
        '<style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>')
for d in 'LR':
    flip = d == 'R'
    rib, pts, knot = ribbon(d)
    cut = cut_path(d, pts, knot)
    fx = W - FX0 - FW if flip else FX0
    photo = (f'<g transform="translate({fx + FW if flip else fx} {FT}) scale({-1 if flip else 1} 1)">'
             f'<image href="{PHOTO_URI}" x="0" y="0" width="{FW:.1f}" height="{FH:.1f}" preserveAspectRatio="none"/></g>')
    art = f'<path d="{cut}" fill="{CREAM}"/>{photo}{rib}{plinth(d)}'
    svg = lambda body: f'<svg id="c" xmlns="http://www.w3.org/2000/svg" width="{W}mm" height="{H}mm" viewBox="0 0 {W} {H}">{body}</svg>'
    open(os.path.join(OUT, f'bike_{d}.html'), 'w').write(HEAD + svg(art + f'<path d="{cut}" fill="none" stroke="#EC008C" stroke-width="1.2"/>') + '</body></html>')
    open(os.path.join(OUT, f'bike_{d}_CUTLINE.html'), 'w').write(HEAD + svg(f'<path d="{cut}" fill="none" stroke="#EC008C" stroke-width="1.2"/>') + '</body></html>')
json.dump({'W': W, 'H': H}, open(os.path.join(OUT, 'bike_size.json'), 'w'))
print('figure', round(FW), 'x', round(FH), 'mm; bottle neck share', [round(v, 3) for v in neck])
