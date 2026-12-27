#!/usr/bin/env python3
"""Checks the exported files: python3 -I tools/mm_rig_check.py <rig-textures folder>. Every file named is there and the right size; the tiles have no seam
(the step across each edge against the steps inside); green points up in the normals; strips lie where the JSON says and repeat; the four hull tiles meet each other."""
import json, os, sys
import numpy as np
from PIL import Image
R = sys.argv[1]; M = json.load(open(R + '/manifest.json')); bad = []; n = 0
im = lambda p: np.asarray(Image.open(f'{R}/{p}').convert('RGB')).astype(np.float32)
def seam(a, b=None, both=True):
    """step at the join of a's right edge to b's left (and bottom to top), over the largest step inside"""
    b = a if b is None else b; out = []
    for ax in ((1, 0) if both else (1,)):
        A = np.moveaxis(a, ax, 0); B = np.moveaxis(b, ax, 0)
        ins = np.abs(np.diff(A, axis=0)).mean((1, 2)); join = np.abs(A[-1] - B[0]).mean()
        out.append(max(0., join - 1.2) / max(1, ins.max()))   # lossy WebP itself moves an edge by up to about one level of 255
    return max(out)
worst = []
for m in M['materials']:
    for key, S in (('files', 1024), ('files2048', 2048)):
        for k, p in (m[key] or {}).items():
            n += 1
            if not os.path.exists(f'{R}/{p}'):
                bad.append('missing ' + p); continue
            w, h = Image.open(f'{R}/{p}').size
            if (w, h) != ((1024, 1024) if k == 'mask' else (S, S)) or not p.endswith('.webp'):
                bad.append(f'size {p} {w}x{h}')
    s = {k: seam(im(m['files'][k])) for k in ('color', 'normal', 'height', 'roughness')}
    k = max(s, key=s.get); worst.append((round(float(s[k]), 2), m['id'], k))
    h = im(m['files']['height'])[..., 0]; g = im(m['files']['normal'])[..., 1] - 127.5; r = im(m['files']['normal'])[..., 0] - 127.5
    dy = np.roll(h, -1, 0) - np.roll(h, 1, 0); dx = np.roll(h, -1, 1) - np.roll(h, 1, 1)
    cy, cx = np.corrcoef(dy.ravel(), g.ravel())[0, 1], -np.corrcoef(dx.ravel(), r.ravel())[0, 1]
    if cy < .3 or cx < .3:
        bad.append(f'normal direction {m["id"]} {cy:.2f} {cx:.2f}')
worst.sort(reverse=True); print('files', n, '| join step against the largest step inside (over 1 is a seam):', worst[:6])
bad += [f'seam {w}' for w in worst if w[0] > 1.05]
H = [m for m in M['materials'] if m['id'].startswith('ship.machinery')]; I = [im(m['files']['color']) for m in H]
print('hull tiles beside and above each other, worst:', round(max(float(seam(a, b)) for a in I for b in I), 2))
for t in M['trimSheets']:
    T = json.load(open(f'{R}/{t}')); C = im(T['files']['color']); N = im(T['files']['height']); y = 0
    for p in T['files'].values():
        if Image.open(f'{R}/{p}').size != (2048, 2048):
            bad.append('size ' + p)
    for s in T['strips']:
        q = s['pixels']; r = seam(C[q['y']:q['y'] + q['height']], both=False)
        if q['y'] < y or r > 1.05:
            bad.append(f'strip {s["name"]} {r:.2f}')
        y = q['y'] + q['height']
    print(t, len(T['strips']), 'strips, last ends at', y)
print('PROBLEMS:\n ' + '\n '.join(map(str, bad)) if bad else 'all good'); sys.exit(1 if bad else 0)
