#!/usr/bin/env python3
"""Turns the raw maps of mm_rig_raw.cjs into the image files the Rig & Motion Lab asked for: python3 -I tools/mm_rig_export.py <raw folder> <out folder>.
Writes textures/<name>/, textures-2k/<name>/, trims/ and manifest.json. Normals, heights and masks are kept without loss, because WebP's lossy colour thinning turns normals wrong."""
import json, math, os, shutil, subprocess, sys
import numpy as np, cv2
from PIL import Image
raw, out = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
LIST = json.loads(subprocess.check_output(['node', os.path.join(here, 'mm_rig_list.cjs')]))
A1 = json.load(open(f'{raw}/about.1024.json')); A2 = json.load(open(f'{raw}/about.2048.json'))
CH = dict(color=3, detail=3, normal=3, height=1, roughness=1, metallic=1, ao=1, mask=3, glow=1)
SAFE = ('normal', 'height', 'mask')
ITEMS = {1: 'Twisted wire wrap', 2: 'Leather strip spiral wrap', 3: 'Flat cord wrap with diamond gaps', 4: 'Paracord wrap', 5: 'Stippled polymer grip', 6: 'Checkered wood grip', 7: 'Ribbed rubber grip', 8: 'Bolt and screw rows', 9: 'Vent slats and louvres', 10: 'Barrel-shroud holes', 11: 'Cooling fins', 12: 'Accessory rail slots', 13: 'Braided hose and bundled cables', 14: 'Bellows joint', 15: 'Panel lines with hatches', 16: 'Dense hull machinery', 17: 'Lit window rows', 18: 'Armour plate layers', 19: 'Pipe and conduit runs', 20: 'Hangar and docking-bay trim', 21: 'Carapace plates', 22: 'Sinew and tendon', 23: 'Veined wet flesh', 24: 'Bone with pores and cracks', 25: 'Spines and suckers', 26: 'Engraved scrollwork', 27: 'Sign band with glow', 28: 'Blade with fuller and edge', 29: 'Gun finishes', 30: 'Edge-wear layer'}
GLOW = {'flesh_glowing_veins': ('#ff6a1e', 'yours'), 'sign_band_glow': ('#59d9ff', 'yours'), 'hangar_trim': ('#ffffff', 'colour map'), 'windows_sparse': ('#ffffff', 'colour map'), 'windows_medium': ('#ffffff', 'colour map'), 'windows_dense': ('#ffffff', 'colour map')}
NAMES = json.loads(subprocess.check_output(['node', os.path.join(here, 'mm_rig_list.cjs'), 'names']))
def rd(n, k, N):
    return np.fromfile(f'{raw}/{n}.{k}.{N}', np.uint8).reshape(N, N, CH[k])
def save(a, p, k):
    if a.shape[-1] == 1:
        a = np.repeat(a, 3, 2)
    if k in SAFE:
        if k == 'normal' and a.shape[0] > 1024:
            a = np.minimum(254, (a.astype(np.uint16) + 1 & 0xfffe)).astype(np.uint8)
        Image.fromarray(a).save(p, 'WEBP', lossless=True, quality=70, method=4)
    else:
        Image.fromarray(a).save(p, 'WEBP', quality=92, method=5)
hx = lambda c: '#' + ''.join('%02x' % round(v * 255) for v in c)
for d in ('textures', 'textures-2k', 'trims'):
    shutil.rmtree(f'{out}/{d}', ignore_errors=True)
os.makedirs(f'{out}/trims')
M = []
for (id, item, n, preset, P, tint, two, *strip) in LIST:
    a = A1[n]['about']; maps = A1[n]['maps']
    e = dict(id=id, name=NAMES[id], item=item, itemName=ITEMS[item], group='ABCDE'[0 if item < 8 else 1 if item < 16 else 2 if item < 21 else 3 if item < 26 else 4], files={}, files2048=None, tileSizeCm=[a['mm'] / 10] * 2, parallaxDepthMm=a['dep'], roughness=[round(v, 2) for v in a['rough']], metallic=[round(v, 2) for v in a['metal']], tint=tint or hx(a['tint']), seamless=True)
    if abs(a['normalDepth'] - a['dep']) / a['dep'] > .02:
        e['normalMadeForDepthMm'] = round(a['normalDepth'], 3)
    for N, dr in ((1024, 'textures'), (2048, 'textures-2k')):
        if N == 2048 and not two:
            continue
        os.makedirs(f'{out}/{dr}/{n}')
        F = {}
        for k in maps:
            if N == 2048 and k == 'mask':
                F[k] = e['files'][k]
                continue
            F[k] = f'{dr}/{n}/{n}_{k}.webp'
            save(rd(n, k, N), f'{out}/{F[k]}', k)
        e['files' if N == 1024 else 'files2048'] = F
    if n in GLOW:
        e['glow'] = dict(color=GLOW[n][0], from_=GLOW[n][1])
        e['glow'] = {'color': GLOW[n][0], 'multiplyBy': 'colour map' if GLOW[n][1] == 'colour map' else 'color'}
    if n == 'edge_wear_layer':
        e['overlay'] = {'map': 'mask', 'channel': 'g', 'use': 'worn = smoothstep(1 - amount - 0.03, 1 - amount + 0.03, mask.g + edge) ; mix your colour, roughness and metallic toward bare metal by worn. amount 0..1; edge = how close to an edge the point is, if you know it.'}
    M.append(e)
    print(n, flush=True)
# ---- trim sheets: straight strips across the whole width, each with whole repeats, and its own content carried on above and below so distant mip levels stay clean
S = 2048
def strip(n, k, w, h, part, pad):
    """one repeat of the tile, w wide; the strip shows the first part of the tile's height in h px, with pad px more on each side"""
    a = rd(n, k, 1024).astype(np.float32)
    H = round(h / part)
    if k in ('color', 'detail'):
        a = (a / 255) ** 2.2
    big = cv2.resize(np.tile(a, (3, 3, 1)), (w * 3, H * 3), interpolation=cv2.INTER_AREA if H < 1024 else cv2.INTER_CUBIC).reshape(H * 3, w * 3, -1)
    a = big[H - pad:H + h + pad, w:w * 2]
    if k in ('color', 'detail'):
        a = np.clip(a, 0, 1) ** (1 / 2.2) * 255
    if k == 'normal':
        v = a / 127.5 - 1
        a = (v / np.linalg.norm(v, axis=-1, keepdims=True) + 1) * 127.5
    return np.clip(np.round(a), 0, 255).astype(np.uint8)
for sheet, title, pad in (('machine', 'Machine detail (group B)', 8), ('hull', 'Ship hull detail (group C)', 16)):
    rows = [l for l in LIST if len(l) > 7 and l[7][0] == sheet]
    maps = [k for k in CH if k != 'glow' or sheet == 'hull']
    I = {k: np.zeros((S, S, CH[k]), np.uint8) for k in maps}
    I['normal'][:] = (127, 127, 255); I['ao'][:] = 255; I['roughness'][:] = 150
    y = 0; J = []; groups = []
    for l in rows:
        if l[3] == 'rigmachine' and groups and groups[-1][0][3] == 'rigmachine':
            groups[-1].append(l)
        else:
            groups.append([l])
    for g in groups:
        h, part = g[0][7][1:3]; mm = A1[g[0][2]]['about']['mm']
        rep = 1 if len(g) > 1 else max(1, round(S * part / h)); w = S // len(g) if len(g) > 1 else S / rep
        y0 = y + pad
        for k in maps:
            for i, l in enumerate(g):
                if k == 'glow' and 'glow' not in A1[l[2]]['maps']:
                    continue
                edge = [round(w * j) for j in range(rep + 1)]
                for r in range(rep):
                    x0 = i * w + edge[r] if len(g) > 1 else edge[r]
                    ww = w if len(g) > 1 else edge[r + 1] - edge[r]
                    I[k][y:y + h + pad * 2, x0:x0 + ww] = strip(l[2], k, ww, h, part, pad)
        n = g[0][2] if len(g) == 1 else 'hull_machinery_abcd'
        about = A1[g[0][2]]['about']
        wcm = mm * (len(g) if len(g) > 1 else rep) / 10
        J.append(dict(name=n, ids=[l[0] for l in g], item=g[0][1], pixels=dict(x=0, y=y0, width=S, height=h), uvFromTop=dict(u0=0, u1=1, v0=y0 / S, v1=(y0 + h) / S), uvFromBottom=dict(u0=0, u1=1, v0=1 - (y0 + h) / S, v1=1 - y0 / S), realSizeCm=dict(width=round(wcm, 2), height=round(mm * part / 10, 2)), repeatsAcross=rep if len(g) == 1 else 1, parallaxDepthMm=about['dep'], bleedPixels=pad, tint=g[0][5] or hx(about['tint'])))
        y += h + pad * 2
    assert y <= S, (sheet, y)
    # what is left at the bottom carries on the last strip's edge
    for k in maps:
        if y < S:
            I[k][y:] = I[k][y - 1:y]
    d = f'{out}/trims/{sheet}_trim'
    F = {}
    for k in maps:
        F[k] = f'trims/{sheet}_trim_{k}.webp'
        save(I[k], f'{out}/{F[k]}', k)
    T = dict(sheet=f'{sheet}_trim', title=title, size=[S, S], files=F, strips=J, note='Every strip runs the full width and repeats left to right without a seam. Do not repeat a strip up and down; bleedPixels of its own content lie above and below it. uvFromTop is for glTF and three.js with flipY off, uvFromBottom for flipY on.')
    if sheet == 'hull':
        T['glow'] = {'color': '#ffffff', 'multiplyBy': 'colour map'}
    json.dump(T, open(d + '.json', 'w'), indent=1)
    print(sheet, 'trim', y, [(s['name'], s['repeatsAcross']) for s in J])
json.dump(dict(name='Rig & Motion Lab textures', version=1, made='Parallax Texture Generator, fx-lab Material Manager', count=len(M), conventions=dict(normal='glTF / OpenGL, green up', color='sRGB, includes the tint', detail='sRGB, no tint: colour = detail / 0.8 x mix(1, tint, mask.r), worked out in linear light', height='white is high; parallaxDepthMm is from black to white', roughness='linear', metallic='linear', ao='linear, white is open', mask='linear: r where the tint applies, g raised edges, b hollows', glow='linear, how strongly it shines; times the colour named under glow', firstRow='top of the picture'), materials=M, trimSheets=['trims/machine_trim.json', 'trims/hull_trim.json']), open(f'{out}/manifest.json', 'w'), indent=1)
