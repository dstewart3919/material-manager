/* The Material Manager's page without the notes and the indentation in its code (tools/mm_lean.cjs), called by tools/mm_standalone.py.
     node tools/mm_lean.cjs split/material-manager.html
   Nothing is renamed or moved, and text in backquotes (the shaders) is left as it is. A note that names a licence or an owner stays. The syntax tree before
   and after must be the same, or the page is left as it was. The Parallax Texture Generator's part is not touched: the length of its text is
   part of the name baked textures are kept under. */
const fs = require('fs'), acorn = require('acorn'), walk = require('acorn-walk');
const file = process.argv[2], page = fs.readFileSync(file, 'utf8');
const tree = s => JSON.stringify(acorn.parse(s, { ecmaVersion: 2022 }), (k, v) => k === 'start' || k === 'end' ? undefined : typeof v === 'bigint' ? String(v) : v);
function lean(src) {
  const notes = [], solid = [], T = acorn.parse(src, { ecmaVersion: 2022, onComment: (b, t, s, e) => notes.push([s, e, t]) });
  walk.full(T, n => {
    if (n.type === 'TemplateElement' || (n.type === 'Literal' && typeof n.value === 'string'))
      solid.push([n.start, n.end]);
    else if (n.type === 'VariableDeclarator' && n.id.name === 'PTG_MAKE')
      solid.push([n.start, n.end]);
  });
  const keep = new Uint8Array(src.length);
  for (const [a, b] of solid)
    keep.fill(1, a, b);
  let out = '', at = 0;
  const parts = [];
  for (const [a, b, t] of notes)
    if (!keep[a] && !/licen[cs]e|copyright|\u00a9|\bMIT\b|\bBSD\b|\bCC0\b|\bCC[- ]BY/i.test(t))
      parts.push([a, b, t.includes('\n') ? '\n' : ' ']);
  /* spaces at the start of a line, at its end, and empty lines */
  const gaps = /[ \t]*\n[ \t\n]*/g;
  let m, cut = new Int8Array(src.length), rep = new Map();
  for (const [a, b, r] of parts) {
    cut.fill(1, a, b);
    rep.set(a, r);
  }
  let s2 = '', k2 = [];
  for (let i = 0; i < src.length; i++) {
    if (cut[i]) {
      if (rep.has(i)) {
        s2 += rep.get(i);
        k2.push(0);
      }
      continue;
    }
    s2 += src[i];
    k2.push(keep[i]);
  }
  while ((m = gaps.exec(s2))) {
    let a = m.index, b = a + m[0].length;
    while (a < b && k2[a])
      a++;
    let e = a;
    while (e < b && !k2[e])
      e++;
    if (e <= a || !s2.slice(a, e).includes('\n'))
      continue;
    out += s2.slice(at, a) + '\n';
    at = e;
  }
  out += s2.slice(at);
  if (tree(out) !== tree(src))
    throw new Error('the code would have changed');
  return out;
}
let n = 0;
const res = page.replace(/(<script>)([\s\S]*?)(<\/script>)/g, (all, a, js, b) => {
  n++;
  return a + lean(js) + b;
});
fs.writeFileSync(file, res);
console.log(`mm_lean: ${n} script${n === 1 ? '' : 's'}, ${Buffer.byteLength(page) >> 10} KB to ${Buffer.byteLength(res) >> 10} KB`);
