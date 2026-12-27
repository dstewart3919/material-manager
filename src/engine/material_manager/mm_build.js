/* =====================================================================
   THE MATERIAL MANAGER: materials for buildings, added to MaterialManagerFX. v222.   @after engine/material_manager/mm_speed.js
   A panel ("For buildings", among the tools and in the settings) for the material on show: any of the 904 as a seamless tile at its real size, on a wall drawn to
   scale; cracked, scorched, wet or dirty; what is inside it where it breaks; how it breaks; where it belongs; and the sets it is in, each piece a tap away.
   Saves the tile as a zip of maps with its facts. The library gets groups by use: walls, floors, roofs and so on.
   The work is done by engine/assets/pe_matbake_shared.js (the baker) and pe_matinfo_shared.js (the facts), which other apps load as split/matkit.js.
   ===================================================================== */
{
  const F0 = MaterialManagerFX, was = {}, USE = { 'For walls': 'wall', 'For floors': 'floor', 'For roofs': 'roof', 'For ceilings': 'ceiling', 'For trim': 'trim', 'For doors': 'door', 'For furniture': 'furniture', 'For paths and ground': 'ground' };
  for (const k of ['openTools', 'openLibrary', 'inPool', 'dispose'])
    was[k] = F0[k];
  const B0 = Object.getOwnPropertyDescriptor(F0, 'buttons');
  Object.defineProperty(F0, 'buttons', { configurable: true, get() {
      return [...B0.get.call(this), ['For buildings', () => MaterialManagerFX.openBuild()]];
    } });
  const len = v => v < .1 ? +(v * 1000).toFixed(0) + ' mm' : v < 1 ? +(v * 100).toFixed(0) + ' cm' : +v.toFixed(2) + ' m', cap = s => s[0].toUpperCase() + s.slice(1);
  const HOW = { shatter: 'Shatters into sharp pieces', splinter: 'Splinters along the grain', crumble: 'Crumbles into lumps and dust', bend: 'Bends and tears', tear: 'Tears', splash: 'Splashes', none: 'Does not break' };
  const PART = { wall: 'Wall', wall2: 'Second wall', roof: 'Roof', trim: 'Trim', door: 'Door', floor: 'Floor', inside: 'Inside wall', ceiling: 'Ceiling', tiles: 'Tiles', path: 'Path' };
  /* a stretch of wall lit from the upper left, three metres wide or a few tiles, whichever is more: colour, slopes, shine and glow, all from the maps */
  const paint = (cv, B) => {
    const W = cv.width, H = cv.height, N = B.size, M = B.maps, wide = Math.max(B.meters[0] * 1.5, Math.min(3, B.meters[0] * 6)), k = wide / W, x = cv.getContext('2d'), im = x.createImageData(W, H), D = im.data, lin = new Float32Array(256);
    for (let i = 0; i < 256; i++)
      lin[i] = (i / 255) ** 2.2;
    /* average the texels a pixel covers, so that small tiles far away do not sparkle */
    const s = Math.max(1, Math.min(4, Math.round(k / B.meters[0] * N)));
    for (let y = 0; y < H; y++)
      for (let X = 0; X < W; X++) {
        let r = 0, g = 0, b = 0;
        for (let j = 0; j < s; j++)
          for (let i = 0; i < s; i++) {
            const u = Math.floor(((X + i / s) * k / B.meters[0]) % 1 * N), v = Math.floor((((H - 1 - y) + j / s) * k / B.meters[1]) % 1 * N), q = (v * N + u) * 4;
            const nx = M.normal[q] / 127.5 - 1, ny = M.normal[q + 1] / 127.5 - 1, nz = M.normal[q + 2] / 127.5 - 1, oc = M.orm[q] / 255, ro = M.orm[q + 1] / 255, me = M.orm[q + 2] / 255;
            const px = (X / W - .5) * .9, py = (.5 - y / H) * .6, hx = -.42 - px * .5, hy = .5 - py * .5, hz = 1.15, hl = Math.hypot(hx, hy, hz), nh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), e = 2 / Math.max(.002, ro ** 4) - 1;
            const df = Math.max(0, nx * -.46 + ny * .52 + nz * .72) * 1.05 * (.45 + .55 * oc) + .28 * oc, sp = Math.min(3, nh ** Math.min(e, 900) * (e + 2) * .05), up = .5 + .5 * ny;
            const f = c => c * df * (1 - me * .75) + (c * me + .04 * (1 - me)) * (sp + me * (.35 + .5 * up) * oc);
            r += f(lin[M.color[q]]) + (M.glow ? lin[M.glow[q]] : 0);
            g += f(lin[M.color[q + 1]]) + (M.glow ? lin[M.glow[q + 1]] : 0);
            b += f(lin[M.color[q + 2]]) + (M.glow ? lin[M.glow[q + 2]] : 0);
          }
        const o = (y * W + X) * 4, w = s * s;
        D[o] = 255 * Math.min(1, r / w) ** (1 / 2.2);
        D[o + 1] = 255 * Math.min(1, g / w) ** (1 / 2.2);
        D[o + 2] = 255 * Math.min(1, b / w) ** (1 / 2.2);
        D[o + 3] = 255;
      }
    x.putImageData(im, 0, 0);
    /* a ruler: the longest round length that fits */
    const L = [5, 2, 1, .5, .2, .1, .05, .02, .01].find(v => v < wide * .45) || .01, w = L / k;
    x.fillStyle = 'rgba(0,0,0,.62)';
    x.fillRect(10, H - 40, w + 20, 30);
    x.fillStyle = '#fff';
    x.fillRect(20, H - 18, w, 3);
    x.fillRect(20, H - 23, 2, 8);
    x.fillRect(18 + w, H - 23, 2, 8);
    x.font = '600 15px system-ui,sans-serif';
    x.fillText(len(L), 20, H - 26);
  };
  Object.assign(F0, {
    inPool(m, g) {
      return USE[g] ? PE_MATINFO.get(m.id) ? PE_MATINFO.get(m.id).places.includes(USE[g]) : false : was.inPool.call(this, m, g);
    },
    openLibrary(group) {
      was.openLibrary.call(this, group);
      const bar = document.querySelector('#mmLib .mmg'), at = bar && bar.querySelector('[data-g="Recent"]');
      if (at)
        at.insertAdjacentHTML('afterend', Object.keys(USE).map(g => `<button class="btn${g === this.libGroup ? ' on' : ''}" data-g="${g}">${g}</button>`).join(''));
    },
    openTools() {
      was.openTools.call(this);
      const T = document.querySelector('#mmTools .mmTl'), b = document.createElement('button');
      b.type = 'button';
      b.dataset.t = 'build';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V9l8-5 8 5v12ZM9 21v-6h6v6M8.500 11h.01M15.500 11h.01"/></svg><b>For buildings</b><small>Tile, damage, facts</small>';
      T.querySelector('[data-t=exports]').after(b);
      b.onclick = e => {
        e.stopPropagation();
        document.getElementById('mmTools').hidden = true;
        this.openBuild();
      };
    },
    openBuild() {
      const P = state[this.id].fx, src = this.record(P.material) || {}, id = src.id && PE_MATLIB.index(src.id) >= 0 ? src.id : PE_MATLIB.get(this.baseOf ? this.baseOf(P.material) : P.material) ? PE_MATLIB.get(this.baseOf ? this.baseOf(P.material) : P.material).id : 'stone.brick';
      const m = PE_MATLIB.get(id), I = PE_MATINFO.get(id), S = this.bld = { ...(this.bld || { damage: '', amount: .5, N: 512 }), face: 'surface', id, run: (this.bld ? this.bld.run : 0) + 1 };
      const chip = (k, v, t, on) => `<button class="btn${on ? ' on' : ''}" data-${k}="${v}" aria-pressed="${!!on}">${t}</button>`, sets = PE_MATINFO.sets.filter(s => I.sets.includes(s.name)), other = PE_MATINFO.sets.filter(s => !I.sets.includes(s.name));
      const layers = I.inside.layers.length ? I.inside.layers.map(l => `${l.name} ${l.mm} mm`).join(', then ') : '', fr = I.inside.frame, B = I.breaks;
      const setHtml = s => `<div class="mmSet"><b>${s.name}</b><div class="btns">${Object.entries(s).filter(([k]) => PART[k]).map(([k, v]) => `<button class="btn${v === id ? ' on' : ''}" data-pick="${v}"><small>${PART[k]}</small> ${PE_MATLIB.get(v).name}</button>`).join('')}</div></div>`;
      const md = fxModal('mmBuild', 'For buildings: ' + m.name, `<style>#mmBuild canvas{position:static;inset:auto;touch-action:auto}#mmBuild canvas.w{width:100%;height:auto;display:block;border-radius:10px;background:#111}#mmBuild .maps{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}#mmBuild .maps canvas{width:100%;height:auto;border-radius:6px;display:block}#mmBuild .maps small{display:block;text-align:center;opacity:.75;margin-top:2px}
#mmBuild dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:12px 0}#mmBuild dt{opacity:.7}#mmBuild dd{margin:0}#mmBuild .mmSet{margin:10px 0}#mmBuild .mmSet small{opacity:.65}#mmBuild label.am{display:flex;gap:10px;align-items:center;margin:8px 0}#mmBuild label.am[hidden]{display:none}#mmBuild label.am input{flex:1}#mmBuild .dot{display:inline-block;width:.9em;height:.9em;border-radius:50%;vertical-align:-.1em;border:1px solid #8886}</style>
<canvas class="w" width="720" height="400" role="img" aria-label="A wall of ${m.name.replace(/"/g, '')}, drawn to scale"></canvas>
<div class="btns" role="group" aria-label="What to show">${chip('face', 'surface', 'Surface', true)}${chip('face', 'inside', 'Broken inside')}</div>
<div class="btns" role="group" aria-label="Damage">${chip('dmg', '', 'As new', !S.damage)}${PE_MATBAKE.damages.map(d => chip('dmg', d, cap(d), S.damage === d)).join('')}</div>
<label class="am"${S.damage ? '' : ' hidden'}>How much <input type="range" min="0.1" max="1" step="0.05" value="${S.amount}"></label>
<div class="maps">${['Colour', 'Normal', 'Height', 'Roughness'].map(n => `<div><canvas width="128" height="128"></canvas><small>${n}</small></div>`).join('')}</div>
<div class="btns" role="group" aria-label="Size of the maps">${[256, 512, 1024, 2048].filter(n => n < 2048 || !this.lowMem()).map(n => chip('n', n, n + ' px', n === S.N)).join('')}</div>
<div class="btns"><button class="btn pri" data-go>Make the tile files</button></div><p class="cr" role="status"></p>
<dl><dt>Real size</dt><dd data-size></dd>
<dt>Inside</dt><dd>${I.inside.name}${layers ? '. As built: ' + layers : ''}${fr ? `. ${cap(fr.kind)} every ${len(fr.every)}` : ''}</dd>
<dt>Breaks</dt><dd>${HOW[B.style]}${B.strength ? `, at about ${B.strength} MPa` : ''}${B.chunk[1] ? `. Pieces ${len(B.chunk[0])} to ${len(B.chunk[1])}` : ''}${B.dustAmount > .03 ? `. Dust <span class="dot" style="background:${B.dust}"></span> ${B.dustAmount > .6 ? 'a lot' : B.dustAmount > .25 ? 'some' : 'a little'}` : ''}</dd>
<dt>Belongs</dt><dd>${I.places.length ? cap(I.places.join(', ')) + '. ' + cap(I.where.join(' and ')) + '. Styles: ' + I.styles.join(', ') : 'Not used for buildings by itself'}</dd></dl>
<h4>Goes with</h4>${sets.length ? sets.map(setHtml).join('') : '<p class="cr">Not in a set.</p>'}<details><summary>All other sets (${other.length})</summary>${other.map(setHtml).join('')}</details>`);
      const q = s => md.querySelector(s), st = q('[role=status]'), go = q('[data-go]');
      let Z = null, busy = 0;
      const opt = () => ({ face: S.face, damage: S.damage, amount: S.amount }), run = S.run;
      const show = async () => {
        const turn = ++busy;
        Z = null;
        go.textContent = 'Make the tile files';
        st.textContent = 'Baking…';
        try {
          const B2 = await PE_MATBAKE.bake(id, { ...opt(), size: 512 });
          if (turn !== busy || md.hidden || this.bld.run !== run)
            return;
          paint(q('canvas.w'), B2);
          ['color', 'normal', 'height', 'orm'].forEach((k, i) => {
            const c = md.querySelectorAll('.maps canvas')[i], x = c.getContext('2d');
            x.imageSmoothingQuality = 'high';
            let pic = B2;
            if (k === 'orm') {
              const r = new Uint8Array(B2.maps.orm.length);
              for (let j = 0; j < r.length; j += 4) {
                r[j] = r[j + 1] = r[j + 2] = B2.maps.orm[j + 1];
                r[j + 3] = 255;
              }
              pic = { size: B2.size, maps: { orm: r } };
            }
            x.drawImage(PE_MATBAKE.picture(pic, k), 0, 0, 128, 128);
          });
          q('[data-size]').textContent = `One tile covers ${len(B2.meters[0])} by ${len(B2.meters[1])}. ${B2.depth > 0 ? 'Relief ' + (B2.depth * 1000 < 1 ? 'under 1 mm' : (B2.depth * 1000).toFixed(0) + ' mm') + ' deep.' : 'Flat.'}`;
          st.textContent = '';
        }
        catch (e) {
          st.textContent = 'That did not work: ' + (e && e.message || e);
        }
      };
      const press = (k, b) => md.querySelectorAll(`[data-${k}]`).forEach(x => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-pressed', x === b);
      });
      q('.body').onclick = e => {
        const b = e.target.closest('button');
        if (!b)
          return;
        const d = b.dataset;
        if (d.face) {
          S.face = d.face;
          press('face', b);
          show();
        }
        else if (d.dmg != null) {
          S.damage = d.dmg;
          press('dmg', b);
          q('label.am').hidden = !S.damage;
          show();
        }
        else if (d.n) {
          S.N = +d.n;
          press('n', b);
          Z = null;
          go.textContent = 'Make the tile files';
          st.textContent = '';
        }
        else if (d.pick) {
          this.pick(PE_MATLIB.get(d.pick).name);
          this.openBuild();
          document.querySelector('#mmBuild .body').scrollTop = 0;
        }
        else if (d.go != null)
          make();
      };
      q('input[type=range]').onchange = e => {
        S.amount = +e.target.value;
        show();
      };
      const make = async () => {
        if (go.disabled)
          return;
        go.disabled = true;
        try {
          if (!Z) {
            st.textContent = 'Making them…';
            await new Promise(r => setTimeout(r, 30));
            Z = await this.tileZip(id, { ...opt(), size: S.N });
            go.textContent = 'Save the zip';
            st.textContent = `${Z.files} files, ${(Z.blob.size / 1e6).toFixed(1)} MB: colour, normal, height, roughness, metal, occlusion and the facts.`;
          }
          else
            st.textContent = await this.saveFile(Z.name, Z.blob);
        }
        catch (e) {
          Z = null;
          st.textContent = 'That did not work: ' + (e && e.message || e);
        }
        go.disabled = false;
      };
      show();
    },
    /* the tile as files: one picture a map, the right way up, and tile.json with everything the building generator reads */
    async tileZip(id, o) {
      const B = await PE_MATBAKE.bake(id, o), I = PE_MATINFO.get(id), N = B.size, F = [], TE = new TextEncoder();
      const flip = (A, c) => {
        const R = new Uint8ClampedArray(N * N * 4);
        for (let y = 0; y < N; y++)
          for (let x = 0; x < N; x++) {
            const a = ((N - 1 - y) * N + x) * 4, b = (y * N + x) * 4;
            for (let k = 0; k < 3; k++)
              R[b + k] = A[a + (c == null ? k : c)];
            R[b + 3] = 255;
          }
        return R;
      };
      for (const [n, A, c] of [['color', B.maps.color], ['normal', B.maps.normal], ['height', B.maps.height], ['roughness', B.maps.orm, 1], ['metal', B.maps.orm, 2], ['occlusion', B.maps.orm, 0], ...(B.maps.glow ? [['glow', B.maps.glow]] : [])])
        F.push([n + '.png', await this.pngOf(N, flip(A, c))]);
      const { material, maps, height16, ...head } = B;
      F.push(['tile.json', TE.encode(JSON.stringify({ ...head, files: F.map(f => f[0]), normalMap: 'OpenGL kind, green up', facts: I }, null, 2))]);
      return { blob: this.zipOf(F), files: F.length, name: ('Tile ' + B.name + (B.damage !== 'none' ? ' ' + B.damage : '') + (B.face === 'inside' ? ' inside' : '')).replace(/[^\w \-.]+/g, '').replace(/\s+/g, ' ').trim() + '.zip' };
    },
    dispose() {
      was.dispose.call(this);
      PE_MATBAKE.free();
    }
  });
}
