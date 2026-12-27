/* Draws every texture of mm_rig_list.cjs to raw maps in a work folder, two at a time (tools/mm_rig_raw.cjs <folder> <size> [2k]). With 2k only those that also come at 2048. */
const { Worker } = require('worker_threads'), fs = require('fs'), path = require('path'), [, , dir, N, two] = process.argv, L = require('./mm_rig_list.cjs');
fs.mkdirSync(dir, { recursive: true });
const J = L.filter(l => !two || l[6]).map(l => ({ name: l[2], preset: l[3], P: l[4], N: +N, seed: 1 })), A = {};
let left = J.length;
for (let i = 0; i < 2; i++) {
  const w = new Worker(path.join(__dirname, 'mm_rig_draw.cjs'), { workerData: { dir }, resourceLimits: { maxOldGenerationSizeMb: 6000 } });
  w.on('error', e => {
    console.error(e);
    process.exit(1);
  });
  w.on('message', m => {
    if (m.name) {
      A[m.name] = m;
      if (!--left) {
        fs.writeFileSync(path.join(dir, `about.${N}.json`), JSON.stringify(A));
        process.exit(0);
      }
    }
    const j = J.shift();
    if (j)
      w.postMessage(j);
  });
}
