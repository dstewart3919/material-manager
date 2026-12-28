/* =====================================================================
   Predator Engine · material manager · for phones (material_manager/mm_phone.js): the phone half of MaterialManagerFX. v215.
   @after engine/material_manager/mm_fast.js
   Settings are in the Speed folder (Finer materials and Smoother fine patterns change the picture a little for the better; the rest do not when still).
   automatic quality   watches the time between drawn frames; under about 40 a second it draws moving frames smaller, then with fewer relief steps and
   no 4x smoothing. A still picture is always drawn in full. If going smaller does not help (a browser that is held to 30), it
   goes back to full and leaves it.
   frame cap           60 or 30 drawn frames a second while things move, for a cooler phone
   phone textures      a 256 px set first, then 512; on a phone with little memory (or one that has lost its graphics) fewer workers and a smaller cache
   shaders by need     the one-for-all shader is not built at the start: the fitted one is, and the big one only when the library needs it
   also                search in the library, favourites and recent, swipes, and a restart after the browser has taken the graphics away
   ===================================================================== */
const MM_LS = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem('fxlab.mm.' + k)) || d;
    }
    catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('fxlab.mm.' + k, JSON.stringify(v));
    }
    catch (e) { }
  }
};
{
  const F0 = MaterialManagerFX, was = {};
  for (const k of ['init', 'fast', 'render', 'texU', 'matU', 'pick', 'openLibrary', 'thumbStep', 'nav', 'progs', 'dispose'])
    was[k] = F0[k];
  Object.assign(F0, {
    qL: 0, qScale: [1, .85, .7, .6],
    favs: MM_LS.get('fav', []), recent: MM_LS.get('recent', []),
    init() {
      was.init.call(this);
      if (this.phOn)
        return;
      this.phOn = 1;
      this.lossWatch();
    },
    fast(P) {
      const F = was.fast.call(this, P);
      F.auto = P.spAuto !== false;
      F.cap = P.spCap === '30' ? 30 : P.spCap === '60' ? 60 : 0;
      F.quick = P.spTex !== false;
      F.uFast2[3] = P.spConvex !== false && P.shadows && this.mesh && !['torus', 'vase', 'cloth', 'knot'].includes(this.mesh.geo.id) ? 1 : 0;
      return F;
    },
    matU(m, t) {
      const U = was.matU.call(this, m, t), P = state[this.id].fx;
      U.uCoat[2] = P.spTrue !== false ? 1 : 0;
      U.uSurf2[3] = P.spFine !== false ? 1 : 0;
      return U;
    },
    texU(P, T) {
      const U = was.texU.call(this, P, T);
      if (this.qNow >= 3 && U.uPom)
        U.uPom = [U.uPom[0], U.uPom[1] * .6, U.uPom[2] * .6, U.uPom[3]];
      return U;
    },
    /* ---------- automatic quality ---------- */
    /* called once a drawn frame: how much smaller to draw it (1 = in full) */
    quality(now, drag) {
      const F = this.F, moved = drag || this.spinA !== this.qSpin || !!this.animWas;
      this.qSpin = this.spinA;
      if (!F.auto || this.held()) {
        this.qL = 0;
        this.qNow = 0;
        this.qT = 0;
        return 1;
      }
      const dt = now - (this.qT || 0);
      this.qT = now;
      if (moved && this.qMoved && dt < 400 && !this.bakeNow && !this.libOpen() && !document.hidden) {
        this.qA = this.qA ? this.qA + (dt - this.qA) * .08 : dt;
        this.qN = (this.qN || 0) + 1;
        const slow = Math.max(25, F.cap ? 1000 / F.cap * 1.3 : 0), n = this.qN;
        if (this.qA > slow && n > 30 && this.qL < 3 && !this.qStop) {
          /* no better for having gone smaller twice: the pixels are not what holds it up */
          if (this.qL === 0)
            this.qFrom = this.qA;
          if (this.qL >= 2 && this.qA > this.qFrom * .93) {
            this.qL = 0;
            this.qStop = 1;
          }
          else {
            this.qL++;
            if (this.qUp && now - this.qUp < 15000)
              this.qHold = now + 60000;
          }
          this.qN = 0;
        }
        else if (this.qL > 0 && this.qA < Math.max(18.5, F.cap ? 1000 / F.cap * 1.08 : 0) && n > 300 && now > (this.qHold || 0)) {
          this.qL--;
          this.qUp = now;
          this.qN = 0;
        }
      }
      this.qMoved = moved;
      this.qNow = moved ? this.qL : 0;
      return this.qScale[this.qNow];
    },
    render(out, P, t) {
      const cap = P.spCap === '30' ? 30 : P.spCap === '60' ? 60 : 0, now = performance.now();
      if (cap && this.pOk && this.drawnAt && !this.held()) {
        const gap = 1000 / cap;
        if (now - (this.capAt || 0) < gap - 3) {
          this.stillNow = 1;
          return;
        }
        this.capAt = now;
      }
      return was.render.call(this, out, P, t);
    },
    /* ---------- shaders by need ---------- */
    progs(G) {
      const P = typeof state !== 'undefined' && state[this.id] ? state[this.id].fx : {};
      const lazy = P.spSplit !== false && P.spFit !== false && P.spBg !== false && (P.spStart !== false || !!gl.getExtension('KHR_parallel_shader_compile'));
      const p = was.progs.call(this, lazy ? Object.assign({}, G, { noMat: 1 }) : G);
      this.matX = null;
      return p;
    },
    /* the one-for-all shader, started now if it has not been */
    matBig() {
      if (this.p.mat)
        return true;
      if (!this.matX)
        this.matX = this.progLater(PE_MAT_GLSL.fs, PE_MAT_GLSL.vs);
      if (this.progReady(this.matX))
        this.p.mat = this.matX;
      else if (this.matX.bad)
        this.p.mat = program(PE_MAT_GLSL.fs, PE_MAT_GLSL.vs);
      return !!this.p.mat;
    },
    /* can the shape be drawn yet? While its shader is being built the picture before it stays (for two seconds at most, then the big one is asked for) */
    shapeReady(P, C, tex, back, now) {
      if (this.p.mat)
        return true;
      const lay = this.layOf(P, C.rec, this.mesh.geo, tex);
      if (this.fit(C.m, tex, lay.tri, { S: P, back })) {
        this.waitFrom = 0;
        return true;
      }
      if (!this.waitFrom)
        this.waitFrom = now;
      if (!this.F.fit || now - this.waitFrom > 2000)
        return this.matBig();
      return false;
    },
    thumbStep(P) {
      if (!this.p.mat) {
        /* pictures are made once the library has been opened */
        if (!this.libOpen() || (!(this.thumbQ && this.thumbQ.length) && !(this.thumbR && this.thumbR.length)))
          return;
        if (!this.matBig())
          return;
      }
      return was.thumbStep.call(this, P);
    },
    /* ---------- memory ---------- */
    lowMem() {
      if (this.lowM === undefined) {
        const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches, gb = navigator.deviceMemory;
        this.lowM = MM_LS.get('lost', 0) > 0 || (gb ? gb <= 4 : touch) ? 1 : 0;
      }
      return !!(this.lowM && (!this.F || this.F.quick));
    },
    /* the browser has taken the graphics away (nearly always memory): say so, and start again once it gives them back */
    lossWatch() {
      canvas.addEventListener('webglcontextlost', e => {
        if (typeof cur === 'undefined' || cur !== this)
          return;
        e.preventDefault();
        MM_LS.set('lost', 1);
        const d = this.lossEl || (this.lossEl = document.createElement('button'));
        d.id = 'mmLost';
        d.textContent = 'The phone took the graphics away. Restarting… (tap if nothing happens)';
        d.onclick = () => location.reload();
        document.body.append(d);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        if (typeof cur === 'undefined' || cur !== this)
          return;
        const L = MM_LS.get('reloads', []).filter(x => Date.now() - x < 60000);
        if (L.length >= 2) {
          if (this.lossEl)
            this.lossEl.textContent = 'The graphics keep stopping. Close other apps or tabs, then tap here';
          return;
        }
        L.push(Date.now());
        MM_LS.set('reloads', L);
        location.reload();
      });
    },
    /* ---------- favourites, recent, search, swipes ---------- */
    inPool(m, g) {
      return g === 'All' || (g === 'Favourites' ? this.favs.includes(m.name) : g === 'Recent' ? this.recent.includes(m.name) : m.group === g);
    },
    poolOf(P) {
      const all = this.names(), g = P.group;
      if (g === 'All')
        return all;
      const l = all.filter(n => this.inPool(this.record(n) || { name: n }, g));
      return l.length || g !== 'Favourites' ? l : all;
    },
    pick(name) {
      was.pick.call(this, name);
      this.recent = [name, ...this.recent.filter(n => n !== name)].slice(0, 30);
      MM_LS.set('recent', this.recent);
    },
    favFlip() {
      const n = state[this.id].fx.material;
      this.favs = this.favs.includes(n) ? this.favs.filter(x => x !== n) : [n, ...this.favs];
      MM_LS.set('fav', this.favs);
      this.info(state[this.id].fx);
    },
    nav(P) {
      was.nav.call(this, P);
      if (!this.favEl) {
        const b = this.favEl = document.createElement('button');
        b.type = 'button';
        b.dataset.fav = 1;
        b.onclick = e => {
          e.stopPropagation();
          this.favFlip();
        };
        this.navEl.querySelector('[data-lib]').after(b);
        this.swipe(this.navEl);
        if (this.el)
          this.swipe(this.el);
      }
      const on = this.favs.includes(P.material);
      this.favEl.textContent = on ? '\u2605' : '\u2606';
      this.favEl.classList.toggle('on', on);
      this.favEl.title = on ? 'Remove from favourites' : 'Add to favourites';
      this.favEl.setAttribute('aria-label', this.favEl.title);
      this.favEl.setAttribute('aria-pressed', on);
    },
    /* a sideways swipe of 40 px or more: left = next, right = previous; the tap that would have followed is dropped (by the fingers' own
       times, so a tap made while the page was busy is not lost) */
    swipe(el) {
      let x0 = null, y0 = 0, done = 0;
      el.addEventListener('pointerdown', e => {
        x0 = e.clientX;
        y0 = e.clientY;
      });
      const end = e => {
        if (x0 === null)
          return;
        const dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5)
          return;
        done = e.timeStamp;
        this.step(dx < 0 ? 1 : -1);
      };
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', () => {
        x0 = null;
      });
      /* a browser may send no click for a tap made just after a swipe. If a finger went down and up on a button without moving and no click has come a
         moment later, the button is pressed here; should the browser's own click still come, that one is dropped */
      let tap = null, tx = 0, ty = 0, timer = 0, made = -1e9;
      el.addEventListener('pointerdown', e => {
        tap = e.pointerType === 'touch' ? e.target.closest('button') : null;
        tx = e.clientX;
        ty = e.clientY;
      }, true);
      el.addEventListener('pointerup', e => {
        const b = tap;
        tap = null;
        if (!b || Math.hypot(e.clientX - tx, e.clientY - ty) > 10 || e.target.closest('button') !== b)
          return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          b.click();
          made = performance.now();
        }, 120);
      }, true);
      el.addEventListener('click', e => {
        if (e.isTrusted) {
          clearTimeout(timer);
          if (performance.now() - made < 500) {
            made = -1e9;
            e.stopPropagation();
            e.preventDefault();
            return;
          }
        }
        if (e.isTrusted && e.timeStamp - done < 350) {
          e.stopPropagation();
          e.preventDefault();
        }
      }, true);
    },
    openLibrary(group) {
      if (group && this.libGroup !== group && !this.libKeep)
        this.libQ = '';
      was.openLibrary.call(this, group);
      const md = document.getElementById('mmLib'), bar = md.querySelector('.mmg'), inp = document.createElement('input');
      inp.type = 'search';
      inp.id = 'mmFind';
      inp.placeholder = 'Search 946 materials';
      inp.setAttribute('aria-label', 'Search the materials');
      inp.autocomplete = 'off';
      inp.value = this.libQ || '';
      const none = document.createElement('p');
      none.id = 'mmNone';
      bar.after(inp, none);
      const run = () => {
        const w = (this.libQ || '').toLowerCase().split(/\s+/).filter(Boolean);
        let n = 0;
        md.querySelectorAll('.mmc').forEach(c => {
          const s = c.textContent.toLowerCase(), hit = w.every(x => s.includes(x));
          c.style.display = hit ? '' : 'none';
          n += hit;
        });
        none.textContent = n ? '' : w.length ? 'Nothing matches that.' : this.libGroup === 'Favourites' ? 'No favourites yet. Tap the star beside Previous and Next to add one.' : 'Nothing here yet.';
      };
      inp.addEventListener('keydown', e => e.stopPropagation());
      inp.addEventListener('input', () => {
        this.libQ = inp.value;
        /* searching always looks through all of them */
        if (this.libQ && this.libGroup !== 'All') {
          this.libKeep = 1;
          this.openLibrary('All');
          this.libKeep = 0;
          const i2 = document.getElementById('mmFind');
          i2.focus();
          i2.setSelectionRange(i2.value.length, i2.value.length);
          return;
        }
        run();
      });
      run();
    }
  });
}
