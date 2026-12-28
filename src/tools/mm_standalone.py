#!/usr/bin/env python3
"""The Material Manager as one page of its own (tools/mm_standalone.py). For looking at it without the rest of FX Lab: one file, no other requests.
  python3 -I tools/mm_standalone.py            writes split/material-manager.html
  python3 -I tools/mm_standalone.py --full     keeps the notes and the indentation in the page (by default tools/mm_lean.cjs leaves them out: the source has them)
  python3 -I tools/mm_standalone.py --ptg      the same with the Parallax Texture Generator library in it (about 200 KB more), so Texture: Baked texture works
What goes in, every piece taken from the source as it is (nothing is rewritten here; mm_lean.cjs only leaves out notes and indentation, and checks that the code is the same):
  the page     index.html's head, styles and markup, its core (WebGL2 helpers, post chain) and its registry, panel and main loop
  FXR          only the two helpers the mode calls: gbuffer and refl.ortho (fxr_lib.js)
  the modals   fxModal, Credits and the embed link (new_effects25.js)
  the mode     engine/assets/pe_matlib_shared.js and engine/material_manager/*.js
What is changed: the effect list holds this one mode, the mode switch shows this one button, the title, a search description for the artifact gallery,
and a few lines at the end that put the settings back when the page is republished as a Claude artifact.
The engine's own part of the library (assets/pe_matlib.js) is not in it: there is no engine on this page."""
import os, re, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda f: open(os.path.join(ROOT, f), encoding='utf-8').read()
M = '/* =====================================================================\n   '
h = rd('index.html')
head = h[:h.index(M + 'FXR — shared render library')]
tail = h[h.index(M + 'REGISTRY + STATE'):]
def cut(s, a, b, what):
    i = s.index(a); j = s.index(b, i)
    assert i >= 0 and j > i, what
    return s[i:j]
fxr = rd('fxr_lib.js')
gbuffer = cut(fxr, '  gbuffer(w,h,fmts){', '\n\n', 'FXR.gbuffer').rstrip().rstrip(',')
ortho = cut(fxr, '  ortho(l,r,b,t,n,f){', '\n', 'FXR.refl.ortho').rstrip().rstrip(',')
shim = 'const FXR={\n' + gbuffer + ',\n  refl:{\n  ' + ortho.strip() + '\n  }\n};\n'
ne25 = rd('new_effects25.js')
modals = "const CREDITS=[['FX Lab',[]]];\n" + cut(ne25, 'function fxModal(', '/* ---------- import:', 'modal and embed helpers')
ptg = ''
if '--ptg' in sys.argv:
    ne65 = rd('new_effects65.js')
    i = ne65.index('const PTG_MAKE=function(self,postMessage){'); j = ne65.index('\n', ne65.index('const PTG=PTG_MAKE(', i))
    ptg = ne65[i:j] + '\n'
mode = ''.join(rd(f) + '\n' for f in ['engine/assets/pe_ptg_rig_shared.js', 'engine/assets/pe_matlib_shared.js', 'engine/material_manager/pe_shapes.js', 'engine/material_manager/mm_extra_glsl_shared.js', 'engine/material_manager/mm_more_glsl_shared.js', 'engine/material_manager/mm_plus_glsl_shared.js', 'engine/material_manager/mm_phys_glsl_shared.js', 'engine/material_manager/mm_look_glsl_shared.js', 'engine/material_manager/pe_mat_glsl_shared.js', 'engine/assets/pe_matinfo_shared.js', 'engine/assets/pe_matbake_shared.js', 'engine/material_manager/mm_env.js',
                                      'engine/material_manager/mm_shader_catalog.js', 'engine/material_manager/material_manager.js', 'engine/material_manager/mm_fast.js', 'engine/material_manager/mm_phone.js', 'engine/material_manager/mm_sky_pics.js', 'engine/material_manager/mm_sky.js', 'engine/material_manager/mm_look.js', 'engine/material_manager/mm_tools.js', 'engine/material_manager/mm_export.js', 'engine/material_manager/mm_speed.js', 'engine/material_manager/mm_build.js', 'engine/material_manager/mm_extra.js', 'engine/material_manager/mm_more.js', 'engine/material_manager/mm_plus.js', 'engine/material_manager/mm_phys.js'])
def one(s, pat, rep, what):
    out, n = re.subn(pat, lambda m: rep, s, count=1, flags=re.S)
    assert n == 1, what
    return out
tail = one(tail, r'const EFFECTS=\[[^\n]*\];\n', 'const CATEGORIES={};\nconst EFFECTS=[MaterialManagerFX];\n', 'the effect list')
tail = one(tail, r"\nCATEGORIES\['three-particles'\][^\n]*\nCATEGORIES\['Effekseer'\][^\n]*\nCATEGORIES\['Fire & Smoke'\][^\n]*\n", '\n', 'the category lines')
tail = one(tail, r"\[\['Effects',[^\n]*?\['Material Manager',mm,\(\)=>\{ location\.hash='material_manager'; \}\]\]\.forEach", "[['Material Manager',mm,()=>{ location.hash='material_manager'; }]].forEach", 'the mode switch')
SEARCH = ('Material Manager for FX Lab: a WebGL material viewer. Pick one of eight shapes (sphere, torus, cube, pyramid, plane, cylinder, vase or cloth) and one of 946 real-world materials such as steel, oak, glass, '
          'concrete, gold or lava, then change any of its numbers with sliders and see it lit in 17 surroundings. Compare two side by side, recolour, share a link, save a picture or export a 3D model. A dark tool page with a 3D preview and a settings panel; '
          'also known as a material library, PBR material editor or shader ball viewer.')
head = one(head, r'<title>[^<]*</title>', '<title>Material Manager · FX Lab</title>\n<meta name="claude:search" content="' + SEARCH + '">', 'the title')
# shown inside a Claude artifact, the settings survive a new version of the page (they are also kept in the browser, as on any FX Lab page)
HOT = '''/* inside a Claude artifact: what was set comes back after the page is republished */
if(self.claude&&claude.hot){ try{ claude.hot.snapshot(()=>({fx:state[cur.id].fx,post:state[cur.id].post}));
  claude.hot.ready(d=>{ if(d&&d.fx){ merge(state[cur.id].fx,d.fx,cur.defs); merge(state[cur.id].post,d.post,POST.defs); cur.lastP=undefined; cur.build(state[cur.id].fx); buildPanel(); } }); }catch(e){} }
'''
i = tail.rindex('</script>')
tail = tail[:i] + HOT + tail[i:]
out = head + shim + modals + ptg + mode + tail
os.makedirs(os.path.join(ROOT, 'split'), exist_ok=True)
p = os.path.join(ROOT, 'split', 'material-manager.html')
open(p, 'w', encoding='utf-8').write(out)
if '--full' not in sys.argv and shutil.which('node'):
    env = dict(os.environ); env['NODE_PATH'] = os.pathsep.join(filter(None, [env.get('NODE_PATH'), '/opt/npm-tools/node_modules']))
    r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'mm_lean.cjs'), p], env=env, capture_output=True, text=True)
    print(r.stdout.strip() or 'mm_lean.cjs did not run; the page keeps its notes: ' + r.stderr.strip()[:200])
    out = open(p, encoding='utf-8').read()
print('split/material-manager.html', len(out.encode('utf-8')) // 1024, 'KB', '(with the texture library)' if ptg else '(no texture library: Baked texture is off on this page)')
