/* Checks the baker on every material (tools/mm_bake_check.cjs): each bakes, no tile has a seam, sizes make sense, and a caller's WebGL state comes back.
     serve src/ on a port, build the kit (tools/mm_kit.py), then: NODE_PATH=/opt/npm-tools/node_modules node tools/mm_bake_check.cjs [port] [size]
   A seam: the step across the tile's edge is much bigger than the steps from one row or column to the next inside the tile. */
const { chromium } = require('playwright');
const port = process.argv[2] || 8791, N = +process.argv[3] || 128;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGE ERROR', e.message.slice(0, 300)));
  await p.route('**/kit-check.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><script src="matkit.js"></script>' }));
  await p.goto(`http://127.0.0.1:${port}/split/kit-check.html`);
  const r = await p.evaluate(async N => {
    const bad = [], K = MatKit, jobs = [];
    for (const m of K.list)
      jobs.push([m.id, {}]);
    for (const k in K.insides)
      jobs.push(['inside.' + k, {}]);
    const some = K.list.filter(m => K.info(m.id).places.length);
    some.forEach((m, i) => jobs.push([m.id, { damage: K.damages[i % 4], amount: .3 + .2 * (i % 4) }], [m.id, { damage: K.damages[(i + 1) % 4], amount: .7, seed: 3 }]));
    let worst = [0, ''], n = 0;
    const t0 = performance.now();
    for (const [id, o] of jobs) {
      try {
        const B = await K.bake(id, { size: N, ...o }), tag = id + (o.damage ? ' ' + o.damage : '');
        if (!(B.meters[0] > .02 && B.meters[1] > .02 && B.meters[0] <= 24 && B.depth >= 0 && B.depth < 1.2))
          bad.push(tag + ' size ' + B.meters + ' depth ' + B.depth);
        for (const k of ['color', 'normal', 'height']) {
          const A = B.maps[k], at = (x, y, c) => A[((y + N) % N * N + (x + N) % N) * 4 + c], S = [[], []];
          for (let i = 0; i < N; i++) {
            let a = 0, c = 0;
            for (let j = 0; j < N; j++)
              for (let q = 0; q < 3; q++) {
                a += Math.abs(at(i, j, q) - at(i - 1, j, q));
                c += Math.abs(at(j, i, q) - at(j, i - 1, q));
              }
            S[0].push(a / N / 3);
            S[1].push(c / N / 3);
          }
          S.forEach((s, d) => {
            const e = s[0], in1 = s.slice(1).sort((x, y) => x - y), top = in1[in1.length - 1], v = (e - 2) / (top + .5);
            if (v > worst[0])
              worst = [v, tag + ' ' + k];
            /* the tractor tyre's two rows of lugs meet on the tile's edge */
            if (v > (id === 'rubber.tractor' ? 2.2 : 1.6))
              bad.push(`${tag}: ${k} ${d ? 'bottom to top' : 'left to right'} step ${e.toFixed(1)}, inside at most ${top.toFixed(1)}`);
          });
        }
        n++;
      }
      catch (e) {
        bad.push(id + ' ' + JSON.stringify(o) + ': ' + e.message);
      }
    }
    const ms = (performance.now() - t0) / jobs.length;
    /* in a caller's own context: textures come back, its state is as it was */
    const gl = document.createElement('canvas').getContext('webgl2'), t = gl.createTexture(), v = gl.createVertexArray();
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.bindVertexArray(v);
    gl.enable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.viewport(3, 4, 50, 60);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const T = await K.bakeInto(gl, 'stone.brick', { size: 256, damage: 'cracked', srgb: true }), T2 = await K.bakeInto(gl, 'wood.cedar', { size: 256 });
    const same = gl.getParameter(gl.ACTIVE_TEXTURE) === gl.TEXTURE2 && gl.getParameter(gl.TEXTURE_BINDING_2D) === t && gl.getParameter(gl.VERTEX_ARRAY_BINDING) === v && gl.isEnabled(gl.BLEND) && gl.isEnabled(gl.DEPTH_TEST) && gl.getParameter(gl.VIEWPORT)[0] === 3 && gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL) && !gl.getParameter(gl.FRAMEBUFFER_BINDING);
    return { jobs: jobs.length, ok: n, ms: ms.toFixed(0), worst, bad, own: { same, err: gl.getError(), tex: Object.keys(T.tex).filter(k => gl.isTexture(T.tex[k]) && gl.isTexture(T2.tex[k])) }, facts: K.facts.problems() };
  }, N);
  console.log(`${r.ok} of ${r.jobs} bakes at ${N}, ${r.ms} ms each; largest edge step ${r.worst[0].toFixed(2)} times the inside (${r.worst[1]})`);
  console.log('in a caller\'s context:', JSON.stringify(r.own), '\nnames the library does not have:', r.facts.length ? r.facts : 'none');
  console.log(r.bad.length ? r.bad.length + ' PROBLEMS\n' + r.bad.slice(0, 60).join('\n') : 'no seams, no problems');
  await b.close();
  process.exit(r.bad.length || !r.own.same ? 1 : 0);
})().catch(e => {
  console.log('FAILED', e.message.slice(0, 500));
  process.exit(1);
});
