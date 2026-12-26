/* The phone pack: small ready-made textures of the materials a building uses, and of the broken insides (tools/mm_pack.cjs), so that a phone generates nothing.
     serve src/ on a port, build the kit (tools/mm_kit.py), then: NODE_PATH=/opt/npm-tools/node_modules node tools/mm_pack.cjs [port] [size] [folder]
   Three JPEG pictures a material: id.c.jpg colour, id.n.jpg normal x, normal y, roughness, id.h.jpg height, occlusion, metal; and pack.json with each one's real
   size and depth. MatKit.openPack reads it. The pictures are the baker's own maps; Pillow (python3) writes them, the number pictures without colour thinning. */
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const port = process.argv[2] || 8791, N = +process.argv[3] || 256, OUT = path.resolve(process.argv[4] || path.join(__dirname, '../split/pack'));
const PY = `import sys,json,os
from PIL import Image,ImageFile
ImageFile.MAXBLOCK=1<<22
d,out,N=sys.argv[1],sys.argv[2],int(sys.argv[3])
for f in sorted(os.listdir(d)):
    im=Image.frombytes('RGB',(N,N),open(os.path.join(d,f),'rb').read()); k=f.split('.')[-1]
    im.save(os.path.join(out,f+'.jpg'),quality={'c':84,'n':88,'h':82}[k],subsampling=2 if k=='c' else 0,optimize=True)
`;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(), raw = fs.mkdtempSync(path.join(os.tmpdir(), 'mmpack-'));
  await p.route('**/kit-check.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><script src="matkit.js"></script>' }));
  await p.goto(`http://127.0.0.1:${port}/split/kit-check.html`);
  const ids = await p.evaluate(() => [...MatKit.list.map(m => m.id).filter(id => MatKit.info(id).places.length), ...Object.keys(MatKit.insides).map(k => 'inside.' + k)]), info = {};
  for (const id of ids) {
    /* baked at twice the size and brought down, so that thin joints stay clean */
    const r = await p.evaluate(async ([id, N]) => {
      const B = await MatKit.bake(id, { size: N * 2 }), M = B.maps, S = { c: new Uint8Array(N * N * 3), n: new Uint8Array(N * N * 3), h: new Uint8Array(N * N * 3) };
      const px = (A, x, y, c) => (A[((y * 2) * N * 2 + x * 2) * 4 + c] + A[((y * 2) * N * 2 + x * 2 + 1) * 4 + c] + A[((y * 2 + 1) * N * 2 + x * 2) * 4 + c] + A[((y * 2 + 1) * N * 2 + x * 2 + 1) * 4 + c]) / 4;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const o = ((N - 1 - y) * N + x) * 3;
          for (let k = 0; k < 3; k++)
            S.c[o + k] = Math.round(px(M.color, x, y, k));
          S.n[o] = Math.round(px(M.normal, x, y, 0));
          S.n[o + 1] = Math.round(px(M.normal, x, y, 1));
          S.n[o + 2] = Math.round(px(M.orm, x, y, 1));
          S.h[o] = Math.round(px(M.height, x, y, 0));
          S.h[o + 1] = Math.round(px(M.orm, x, y, 0));
          S.h[o + 2] = Math.round(px(M.orm, x, y, 2));
        }
      const s = a => {
        let t = '';
        for (let i = 0; i < a.length; i += 8192)
          t += String.fromCharCode(...a.subarray(i, i + 8192));
        return btoa(t);
      };
      return { m: B.meters, d: B.depth, c: s(S.c), n: s(S.n), h: s(S.h) };
    }, [id, N]);
    info[id] = [r.m, r.d];
    for (const k of ['c', 'n', 'h'])
      fs.writeFileSync(path.join(raw, id + '.' + k), Buffer.from(r[k], 'base64'));
  }
  const v = await p.evaluate(() => MatKit.version);
  await b.close();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  execFileSync('python3', ['-I', '-c', PY, raw, OUT, String(N)], { stdio: 'inherit' });
  fs.rmSync(raw, { recursive: true, force: true });
  fs.writeFileSync(path.join(OUT, 'pack.json'), JSON.stringify({ version: v, size: N, about: 'id: [[metres wide, metres high] of one tile, depth in metres]. id.c.jpg colour; id.n.jpg normal x, normal y, roughness; id.h.jpg height, occlusion, metal', materials: info }));
  const F = fs.readdirSync(OUT), t = F.reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0);
  console.log(`${ids.length} materials at ${N} px, ${F.length} files, ${(t / 1e6).toFixed(1)} MB, ${(t / ids.length / 1024).toFixed(0)} KB each`);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
