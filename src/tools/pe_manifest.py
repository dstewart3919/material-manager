#!/usr/bin/env python3
"""Adds engine source files that are not in engine/manifest.json yet, so a new file needs no manifest edit (v188). Run by tools/build.py.
Where a file goes: after the file named in its header (`@after engine/folder/file.js` within the first 800 characters), else after the last listed file of
its own folder, else just before engine/main.js. Files whose name starts with a dot, and anything under a folder named `_off`, are left out."""
import json, os, re, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P=ROOT+'/engine/manifest.json'
def run(quiet=False):
    m=json.load(open(P)); have={x['file'] for x in m}; new=[]
    for d,_,fs in sorted(os.walk(ROOT+'/engine')):
        if '/_off' in d: continue
        for f in sorted(fs):
            rel=os.path.relpath(os.path.join(d,f),ROOT)
            if f.endswith('.js') and not f.startswith('.') and rel not in have: new.append(rel)
    # a new file may name another new file: that one goes in first
    after={}
    for rel in new:
        a=re.search(r'@after\s+(engine/[\w./-]+\.js)',open(ROOT+'/'+rel,errors='replace').read(800)); after[rel]=a.group(1) if a else None
    order=[]
    def put(rel,seen=()):
        if rel in order: return
        if after.get(rel) in after and after[rel] not in seen: put(after[rel],seen+(rel,))
        order.append(rel)
    for rel in new: put(rel)
    for rel in order:
        head=open(ROOT+'/'+rel,errors='replace').read(800); a=re.search(r'@after\s+(engine/[\w./-]+\.js)',head); folder=os.path.dirname(rel); i=None
        if a: i=next((k for k,x in enumerate(m) if x['file']==a.group(1)),None)
        if i is None: i=max((k for k,x in enumerate(m) if os.path.dirname(x['file'])==folder),default=None)
        if i is None: i=next(k for k,x in enumerate(m) if x['file']=='engine/main.js')-1
        m.insert(i+1,{'file':rel,'system':m[i].get('system',folder.split('/')[1] if '/' in folder else 'core')})
    if new: open(P,'w').write(json.dumps(m,indent=1)+'\n')
    if new and not quiet: print('manifest: added',' '.join(new))
    return new
if __name__=='__main__': run('-q' in sys.argv)
