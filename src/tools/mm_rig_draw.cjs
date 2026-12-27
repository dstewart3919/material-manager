/* Draws one of the Rig & Motion Lab's textures to raw maps (tools/mm_rig_draw.cjs), run as a worker by mm_rig_export.cjs.
   Uses the Parallax Texture Generator itself (new_effects65.js) with pe_ptg_rig_shared.js added, so occlusion and normals are the generator's own. */
const fs = require('fs'), path = require('path'), { parentPort, workerData } = require('worker_threads'), ROOT = path.join(__dirname, '..');
const lib = () => {
  const s = fs.readFileSync(ROOT + '/new_effects65.js', 'utf8'), i = s.indexOf('const PTG_MAKE=function(self,postMessage){'), j = s.indexOf('\n', s.indexOf('const PTG=PTG_MAKE(', i));
  return new Function(s.slice(i, j) + '\n' + fs.readFileSync(ROOT + '/engine/assets/pe_ptg_rig_shared.js', 'utf8') + '\nreturn PTG;')();
};
const half = (A, N, c) => {
  const M = N >> 1, R = new Float32Array(M * M * c);
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++)
      for (let k = 0; k < c; k++) {
        const a = (y * 2 * N + x * 2) * c + k, b = a + N * c;
        R[(y * M + x) * c + k] = (A[a] + A[a + c] + A[b] + A[b + c]) * .25;
      }
  return R;
};
/* a wrapping blur, three box passes */
const blur = (h, N, r) => {
  let A = Float32Array.from(h), B = new Float32Array(N * N);
  r = Math.max(1, Math.round(r));
  const w = 1 / (2 * r + 1);
  for (let p = 0; p < 2; p++) {
    for (let y = 0; y < N; y++) {
      let s = 0;
      for (let k = -r; k <= r; k++)
        s += A[y * N + (k + N * 4) % N];
      for (let x = 0; x < N; x++) {
        B[y * N + x] = s * w;
        s += A[y * N + (x + r + 1) % N] - A[y * N + (x - r + N * 4) % N];
      }
    }
    for (let x = 0; x < N; x++) {
      let s = 0;
      for (let k = -r; k <= r; k++)
        s += B[(k + N * 4) % N * N + x];
      for (let y = 0; y < N; y++) {
        A[y * N + x] = s * w;
        s += B[(y + r + 1) % N * N + x] - B[(y - r + N * 4) % N * N + x];
      }
    }
  }
  return A;
};
function draw(PTG, preset, P, N, seed) {
  const K = N * 2, a = PTG.META.find(m => m.id === preset), M = PTG.rig.run(preset, K, { ...PTG.defaults(preset), ...P }, seed, 0, K, true);
  /* drawn at twice the size and brought down; colours averaged as light */
  for (let i = 0; i < M.alb.length; i++)
    M.alb[i] = M.alb[i] ** 2.2;
  const alb = half(M.alb, K, 3), h = half(M.h, K, 1), r = half(M.r, K, 1), m = half(M.m, K, 1), e = half(M.e, K, 1), t = half(M.t, K, 1), w = half(M.w, K, 1);
  let lo = 9, hi = -9;
  for (const v of h) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  for (let i = 0; i < h.length; i++)
    h[i] = (h[i] - lo) / Math.max(1e-6, hi - lo);
  const D = a.look.depth, S = PTG.post(h, N, D), n = N * N, u8 = c => new Uint8Array(n * c), b8 = v => Math.max(0, Math.min(255, Math.round(v * 255))), en = v => b8(Math.max(0, v) ** (1 / 2.2));
  const near = blur(h, N, N / 170), far = blur(h, N, N / 40), tl = a.tint.map(v => v ** 2.2), O = { color: u8(3), detail: u8(3), normal: u8(3), height: u8(1), roughness: u8(1), metallic: u8(1), ao: u8(1), mask: u8(3), glow: u8(1) }, st = S.nrm.length / n, ra = [1, 0], ma = [1, 0];
  PTG.rig.shade(preset, S.occ);
  let lit = 0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      O.color[i * 3 + k] = en(alb[i * 3 + k]);
      O.detail[i * 3 + k] = en(alb[i * 3 + k] / (1 + (tl[k] - 1) * t[i]) * .8);
      O.normal[i * 3 + k] = S.nrm[i * st + k];
    }
    O.height[i] = b8(h[i]);
    O.roughness[i] = b8(r[i]);
    O.metallic[i] = b8(m[i]);
    O.ao[i] = b8(1 - S.occ[i] * 2.2);
    const g = h[i] - near[i] * .6 - far[i] * .4;
    O.mask[i * 3] = b8(t[i]);
    O.mask[i * 3 + 1] = b8(preset === 'rigwear' ? w[i] : g * 3.2);
    O.mask[i * 3 + 2] = b8(-g * 3.2);
    O.glow[i] = b8(e[i]);
    lit += e[i];
    ra[0] = Math.min(ra[0], r[i]);
    ra[1] = Math.max(ra[1], r[i]);
    ma[0] = Math.min(ma[0], m[i]);
    ma[1] = Math.max(ma[1], m[i]);
  }
  if (!lit)
    delete O.glow;
  return { O, about: { mm: a.mm, dep: a.dep, tint: a.tint, name: a.name, normalDepth: D * a.mm, rough: ra, metal: ma } };
}
module.exports = { lib, draw };
if (parentPort) {
  const PTG = lib();
  parentPort.on('message', j => {
    if (!j)
      process.exit(0);
    const t0 = Date.now(), R = draw(PTG, j.preset, j.P, j.N, j.seed);
    for (const k in R.O)
      fs.writeFileSync(path.join(workerData.dir, `${j.name}.${k}.${j.N}`), R.O[k]);
    parentPort.postMessage({ name: j.name, N: j.N, maps: Object.keys(R.O), about: R.about, ms: Date.now() - t0 });
  });
  parentPort.postMessage({ ready: 1 });
}
