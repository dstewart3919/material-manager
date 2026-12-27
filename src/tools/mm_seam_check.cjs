#!/usr/bin/env node
/* Do the library's baked textures tile? (tools/mm_seam_check.cjs)
   For every texture the material library uses, with the settings that material gives it, the Parallax Texture Generator library is asked for rows of its
   maps at a fine spacing (1024 across), and the two edges that meet when the tile repeats are compared: the left end of each row with its right end, the
   top row with the bottom row. In a texture that tiles, the step across the join is no bigger than the step between some pair of neighbouring columns
   (or rows) inside it: at this spacing a surface changes little from one sample to the next, and a grout line or board joint that lies on the edge has
   others like it inside. In a texture with a seam, the step at the join is one that nothing inside comes near.
   Only some rows are asked for (the generator works a row band at a time), so a texture whose only joint lies exactly on its top or bottom edge can be
   reported though it tiles: the line printed says which map and which join, to look at.
     node tools/mm_seam_check.cjs            the textures the library uses
     node tools/mm_seam_check.cjs --all      every texture of the generator at its own default settings as well
     node tools/mm_seam_check.cjs --self     only the test of the test
   Before the real run the test is tried on tiles known not to repeat (a texture with a strip cut off): it must call each a seam. Exit code 1 on any seam. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const arg = process.argv.slice(2), N = 1024, PAIRS = 40;
const ctx = {};
vm.createContext(ctx);
vm.runInContext(rd('engine/assets/pe_matlib_shared.js') + '\nthis.L=PE_MATLIB;', ctx);
const src = rd('new_effects65.js'), i = src.indexOf('const PTG_MAKE=function(self,postMessage){'), j = src.indexOf('\n', src.indexOf('const PTG=PTG_MAKE(', i));
/* the library is driven the way the Material Manager drives it: through its message port, so each texture gets its own settings */
vm.runInContext(src.slice(i, j) + '\n' + rd('engine/assets/pe_ptg_rig_shared.js') + '\nthis.PTG=PTG; this.port={}; this.out=[]; PTG_ALL.make(this.port,m=>this.out.push(m));', ctx);
/* rows y0..y1 of a texture's maps: colour as brightness, height, roughness */
const band = (id, P, y0, y1) => {
  ctx.out.length = 0;
  ctx.port.onmessage({ data: { type: 'gen', preset: id, P, seed: 7, N, y0, y1, id: 1 } });
  const r = ctx.out.pop();
  if (!r || r.error)
    throw new Error(r ? r.error : 'no answer');
  const n = (y1 - y0) * N, lum = new Float32Array(n);
  for (let k = 0; k < n; k++)
    lum[k] = r.alb[k * 3] * .3 + r.alb[k * 3 + 1] * .6 + r.alb[k * 3 + 2] * .1;
  return { colour: lum, height: r.h, roughness: r.r };
};
/* the rows sampled: PAIRS pairs of neighbouring rows spread down the tile, the first of them the top two rows, plus the bottom two */
const rowsOf = (id, P0) => {
  const P = { ...ctx.PTG.defaults(id), ...P0 }, rows = [];
  for (let k = 0; k < PAIRS; k++) {
    const y = Math.min(N - 4, Math.round(k * (N - 2) / PAIRS)), b = band(id, P, y, y + 2);
    rows.push({ y, maps: b });
  }
  rows.push({ y: N - 2, maps: band(id, P, N - 2, N) });
  return rows;
};
/* a row (n samples from offset o) averaged over windows of w samples: w = 1 is the row itself; a wide window leaves only the slow changes */
const smooth = (m, o, n, w) => {
  const out = new Float32Array(n - w + 1);
  let s = 0;
  for (let x = 0; x < w; x++)
    s += m[o + x];
  out[0] = s / w;
  for (let x = 1; x <= n - w; x++) {
    s += m[o + x + w - 1] - m[o + x - 1];
    out[x] = s / w;
  }
  return out;
};
/* the joins of one map at one scale, taking the tile to be n columns wide and to end at the sampled pair `last` (the real tile: n = N, last = the
   bottom pair). Gives, for left-right and top-bottom, the step across the join and the biggest step between neighbours inside. At w = 1 neighbours
   are neighbouring samples; at a wide w they are neighbouring windows, which shows a mismatch that fine detail (grass blades, grit) would hide. */
const joins = (rows, name, w, n = N, last = rows.length - 1) => {
  const len = n - w + 1, col = new Float64Array(Math.max(1, len - w));
  let ju = 0, cnt = 0, vin = 0, top = null, bot = null;
  for (let k = 0; k <= last; k++) {
    const m = rows[k].maps[name], a = smooth(m, 0, n, w), b = smooth(m, N, n, w);
    for (const r of [a, b]) {
      ju += Math.abs(r[0] - r[len - 1]);
      cnt++;
      for (let x = 0; x + w < len; x++)
        col[x] += Math.abs(r[x + w] - r[x]);
    }
    let s = 0;
    for (let x = 0; x < len; x++)
      s += Math.abs(b[x] - a[x]);
    vin = Math.max(vin, s / len);
    if (!k)
      top = a;
    bot = b;
  }
  let uin = 0;
  for (let x = 0; x < col.length; x++)
    uin = Math.max(uin, col[x] / cnt);
  let jv = 0;
  for (let x = 0; x < len; x++)
    jv += Math.abs(top[x] - bot[x]);
  return [['left-right', ju / cnt, uin], ['top-bottom', jv / len, vin]];
};
const seams = (rows, n, last) => {
  const out = [];
  for (const name of ['colour', 'height', 'roughness'])
    for (const w of [1, 24])
      for (const [edge, join, inside] of joins(rows, name, w, n, last))
        if (join > 1.6 * inside + .003 && join > .01 && !out.some(t => t.startsWith(name + ' ' + edge)))   /* well beyond the biggest step inside, and big enough to see */
          out.push(`${name} ${edge} (join ${join.toFixed(3)}, biggest inside ${inside.toFixed(3)}${w > 1 ? ', slow changes' : ''})`);
  return out;
};
/* the test tested: four textures without joints, with a strip cut off the right and the bottom so their edges no longer meet. Each must be caught
   on both joins, and each whole tile must pass. */
let caught = 0;
const probe = ['rocky', 'granite', 'mosscarpet', 'mud', 'powder', 'blackice'];
for (const id of probe) {
  const rows = rowsOf(id, {}), cut = seams(rows, Math.round(N * .77), Math.round(PAIRS * .77)).join(' ');
  if (!seams(rows).length && cut.includes('left-right') && cut.includes('top-bottom'))
    caught++;
  else
    console.log(`self-test, ${id}: whole tile ${seams(rows).join('; ') || 'passes'}; cut down: ${cut || 'nothing found'}`);
}
console.log(`self-test: ${caught} of ${probe.length} cut-down tiles caught as not repeating (and their whole tiles passed)`);
if (caught < probe.length)
  console.log('the seam test does not catch a tile that does not repeat: its result below cannot be trusted');
if (arg.includes('--self'))
  process.exit(caught < probe.length ? 1 : 0);
const jobs = new Map();
for (const m of ctx.L.list)
  if (m.ptg)
    jobs.set(m.ptg + ' ' + JSON.stringify(m.ptgP || {}), { id: m.ptg, P: m.ptgP || {}, who: m.name });
if (arg.includes('--all'))
  for (const t of ctx.PTG.META)
    if (t.id !== 'image' && !jobs.has(t.id + ' {}'))
      jobs.set(t.id + ' {}', { id: t.id, P: {}, who: '(defaults)' });
/* textures the test reports though they tile: each has a row joint lying exactly on its edge (top and bottom, or left and right for the tyre), which the samples inside miss.
   Each was drawn with the join in the middle of the picture and looked at (25 Dec 2026): the courses carry on across it like every other course. */
const JOINT = { fancobble: ['a row of fans ends on the edge', 'top-bottom'], shingles: ['a course of shingles ends on the edge', 'top-bottom'], thatch: ['a course of thatch ends on the edge', 'top-bottom'],
  /* added with materials 301 to 500, looked at the same way: the plates' riveted edge, the tread's row of lugs (staggered left and right by design) and a course of slates each lie on the tile's edge */
  cmu: ['a mortar line lies on the edge (painted face; looked at with materials 501 to 800)', 'top-bottom'],
  rivets: ['a riveted plate edge lies on the edge', 'top-bottom'], tyre: ['the tread blocks end on the edge', 'left-right'], slate: ['a course of slates ends on the edge', 'top-bottom'] };
let bad = 0, joints = 0;
for (const J of jobs.values()) {
  let f;
  try {
    f = seams(rowsOf(J.id, J.P));
  }
  catch (e) {
    f = ['could not be made: ' + e.message];
  }
  if (f.length && JOINT[J.id] && f.every(t => t.includes(JOINT[J.id][1]))) {
    joints++;
    console.log(`joint ${J.id} for ${J.who}: ${JOINT[J.id][0]} (tiles; looked at)`);
  }
  else if (f.length) {
    bad++;
    console.log(`SEAM ${J.id} ${JSON.stringify(J.P)} for ${J.who}: ${f.join('; ')}`);
  }
}
console.log(`${jobs.size} textures checked at ${N} across · ${bad} with a seam · ${joints} with a joint on the edge`);
process.exit(bad || caught < probe.length ? 1 : 0);
