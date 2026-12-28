#!/usr/bin/env python3
# The Material Manager's materials as one file for other apps (tools/mm_kit.py): split/matkit.js, one global, MatKit.
#   python3 -I tools/mm_kit.py
# The library, the baker, the building facts and the Parallax Texture Generator, copied whole from their own files into one closed function, so it can
# sit beside another copy of any of them. Nothing is rewritten; notes and indentation are left out by tools/mm_lean.cjs, as in the page.
import os, shutil, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda f: open(os.path.join(ROOT, f), encoding='utf-8').read()
ne65 = rd('new_effects65.js')
i = ne65.index('const PTG_MAKE=function(self,postMessage){'); j = ne65.index('\n', ne65.index('const PTG=PTG_MAKE(', i))
parts = [ne65[i:j] + '\n'] + [rd(f) + '\n' for f in ['engine/assets/pe_ptg_rig_shared.js', 'engine/assets/pe_matlib_shared.js', 'engine/material_manager/mm_extra_glsl_shared.js', 'engine/material_manager/mm_more_glsl_shared.js', 'engine/material_manager/mm_plus_glsl_shared.js', 'engine/material_manager/mm_phys_glsl_shared.js', 'engine/material_manager/mm_look_glsl_shared.js', 'engine/material_manager/pe_mat_glsl_shared.js', 'engine/assets/pe_matinfo_shared.js', 'engine/assets/pe_matbake_shared.js', 'engine/assets/pe_matkit_shared.js']]
p = os.path.join(ROOT, 'split', 'matkit.js')
os.makedirs(os.path.dirname(p), exist_ok=True)
body = 'const MatKit=(()=>{\n' + ''.join(parts) + 'return PE_MATKIT;\n})();\nif(typeof globalThis!=="undefined") globalThis.MatKit=MatKit;\n'
tmp = p + '.html'
open(tmp, 'w', encoding='utf-8').write('<script>' + body + '</script>')
env = dict(os.environ); env['NODE_PATH'] = os.pathsep.join(filter(None, [env.get('NODE_PATH'), '/opt/npm-tools/node_modules']))
if shutil.which('node'):
    r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'mm_lean.cjs'), tmp], env=env, capture_output=True, text=True)
    print(r.stdout.strip() or 'kept whole: ' + r.stderr.strip()[:200])
out = open(tmp, encoding='utf-8').read()[8:-9]
os.remove(tmp)
open(p, 'w', encoding='utf-8').write('/* MatKit: the Material Manager\'s materials for other apps. See kit/README.md. Built by src/tools/mm_kit.py; edit the files in src/, not this one. */\n' + out)
print('split/matkit.js', len(out) // 1024, 'KB')
