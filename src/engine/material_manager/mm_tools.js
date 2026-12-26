/* =====================================================================
   Predator Engine · material manager · the tools (material_manager/mm_tools.js): what you can do with a material besides looking at it. v218.
   @after engine/material_manager/mm_look.js
   Opened from the dots on the bottom bar:
   compare       two materials on the same shape in the same light, with a divider to drag. Each side keeps its own record of what has changed, so a still
     view costs nothing and only the side that changed is drawn again
   undo, redo    the last 60 changes of anything in the panel (not of the camera); also Ctrl+Z and Ctrl+Shift+Z
   colours       a strip of colours for this material: tints a texture, a clear material's inside, or a glow, whichever it has
   similar       the twelve materials nearest to this one, by look
   picture       the view without the buttons, as a file or to press and hold
   share         everything about the material, shape and room as a link or a short code; and the box to paste one in
   export        mm_export.js
   clean view    hides every button until the picture is tapped
   A shared code comes from someone else: every value in it is checked against the setting it is for, and names lose anything that could be markup.
   ===================================================================== */
{
  const F0 = MaterialManagerFX, was = {}, S0 = Object.getOwnPropertyDescriptor(F0, 'buttons').get;
  for (const k of ['render', 'info', 'navPlace', 'nav', 'pick', 'openLibrary', 'update', 'thumbStep', 'quality', 'freeRect', 'dispose', 'init'])
    was[k] = F0[k];
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), VIEW = ['orbit', 'tilt', 'camDist', 'fov'], LOOKS = ['parallax', 'tile', 'tint', 'puddle'];
  /* what a side of the comparison keeps to itself */
  const SIDE = ['sigV', 'sigN', 'sigPV', 'quiet', 'cF', 'sigP', 'drawnAt', 'stillNow', 'infoTex', 'autoKey', 'autoRes', 'shown2', 'waitFrom', 'capAt', 'nowHole', 'stat', 'layNow', 'animWas', 'fitNow'];
  const LIVE = 'https://dstewart3919.github.io/material-manager/';
  const PAL = ['#f4f4f2', '#b9bcc0', '#6d7278', '#1b1c1f', '#7a1f1b', '#c8281e', '#e8622a', '#f0a21c', '#f5d547', '#a8b53a', '#3f7d33', '#1d4a33', '#1f8f86', '#3fa9d8', '#1f5fbf', '#1c2a66', '#5b3a9e', '#9b3f9e', '#d9588f', '#f2b8c6', '#5a3a22', '#9a6b3f', '#d2b48c', '#efe3c8'];
  Object.defineProperty(F0, 'buttons', { configurable: true, enumerable: true, get() {
      const M = MaterialManagerFX;
      return [...S0.call(this), ['Undo', () => M.undo(-1)], ['Redo', () => M.undo(1)], ['Compare', () => M.compareAsk()], ['Tools', () => M.openTools()]];
    } });
  Object.assign(F0, {
    cmp: null,
    init() {
      was.init.call(this);
      /* the page may be inside claude.ai, where files are saved through it; asking takes a moment, so it is done now */
      try {
        if (typeof window !== 'undefined' && window.claude && window.claude.use)
          window.claude.use('downloads').then(d => {
            this.dl = d;
          }, () => { });
      }
      catch (e) { }
      window.addEventListener('keydown', e => {
        if (typeof cur === 'undefined' || cur !== this || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '') && e.target.type !== 'range')
          return;
        e.preventDefault();
        this.undo(e.shiftKey ? 1 : -1);
      });
      const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('mm');
      if (q)
        setTimeout(() => {
          const r = this.loadCode(q);
          this.say(r || 'Opened the shared material');
        }, 400);
    },
    /* a short message that goes away by itself */
    say(t, undoable) {
      let d = this.sayEl;
      if (!d) {
        d = this.sayEl = document.createElement('div');
        d.id = 'mmSay';
        d.setAttribute('role', 'status');
        document.body.append(d);
      }
      d.textContent = t;
      if (undoable) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = 'Undo';
        b.onclick = () => {
          d.hidden = true;
          this.undo(-1);
        };
        d.append(b);
      }
      d.hidden = false;
      clearTimeout(this.sayT);
      this.sayT = setTimeout(() => {
        d.hidden = true;
      }, 4200);
    },
    /* a material's settings, as picking it would set them, without touching the panel */
    numsOf(name) {
      const Q = {}, T = Object.create(this);
      T.info = () => { };
      this.apply.call(T, Q, name);
      return Q;
    },
    /* ---------- compare ---------- */
    compareAsk() {
      this.choose = n => this.compareWith(n);
      this.openLibrary();
    },
    compareWith(name) {
      if (!this.record(name))
        return;
      this.cmp = { name, nums: this.numsOf(name), x: this.cmp ? this.cmp.x : null, side: {} };
      this.wake = 2;
      this.dockUp();
    },
    compareOff() {
      this.cmp = null;
      for (const k of ['cmpA', 'cmpB']) {
        if (this[k])
          this[k].dispose();
        this[k] = null;
      }
      this.sigP = 1;
      this.wake = 2;
      this.dockUp();
    },
    render(out, P, t) {
      const K = this.cmp;
      if (!K || !this.drawnAt)
        return was.render.call(this, out, P, t);
      if (!this.cmpA || this.cmpA.w !== out.w || this.cmpA.h !== out.h) {
        for (const k of ['cmpA', 'cmpB']) {
          if (this[k])
            this[k].dispose();
          this[k] = FXR.gbuffer(out.w, out.h, [{}]);
        }
      }
      if (K.x == null) {
        const f = this.freeRect();
        K.x = (f.x0 + f.x1) / 2;
      }
      /* 1: each side draws its own part and a little over, so that a small move of the divider needs nothing new */
      const half = P.spHalf !== false, xa = half ? Math.min(1, Math.ceil(K.x * 16 + .3) / 16) : 1, xb = half ? Math.max(0, Math.floor(K.x * 16 - .3) / 16) : 0;
      if (K.xa !== xa || K.xb !== xb) {
        K.xa = xa;
        K.xb = xb;
        this.sigP = 1;
        K.side.sigP = 1;
      }
      this.clipX = half ? [0, xa] : null;
      was.render.call(this, this.cmpA, P, t);
      const stA = this.stillNow, keep = {}, nums = {}, S = K.side;
      for (const k of SIDE) {
        keep[k] = this[k];
        this[k] = S[k];
      }
      for (const k in K.nums) {
        nums[k] = P[k];
        P[k] = K.nums[k];
      }
      this.inB = 1;
      this.clipX = half ? [xb, 1] : null;
      let stB = 0;
      try {
        was.render.call(this, this.cmpB, P, t);
        stB = this.stillNow;
      }
      finally {
        this.inB = 0;
        this.clipX = null;
        for (const k of SIDE) {
          S[k] = this[k];
          this[k] = keep[k];
        }
        Object.assign(P, nums);
      }
      if (stA && stB && K.shown === K.x && !this.held() && performance.now() - (K.at || 0) < 1900) {
        this.stillNow = 1;
        return;
      }
      this.stillNow = 0;
      K.shown = K.x;
      K.at = performance.now();
      if (!this.cmpP)
        this.cmpP = frag('uniform sampler2D uA,uB; uniform vec2 uX; void main(){ float d=vUv.x-uX.x; o=d<0.?texture(uA,vUv):texture(uB,vUv); if(abs(d)<uX.y) o=vec4(.95,.95,.95,1.); }');
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      pass(this.cmpP, { uA: this.cmpA.T[0], uB: this.cmpB.T[0], uX: [K.x, 1 / out.w] }, out);
      this.stat = (keep.stat || '') + ' · comparing';
    },
    /* the second side draws at the size the first one chose, and leaves the page alone */
    quality(now, drag) {
      if (this.inB)
        return this.qB;
      return this.qB = was.quality.call(this, now, drag);
    },
    info(P) {
      if (!this.inB)
        was.info.call(this, P);
    },
    thumbStep(P) {
      if (!this.inB)
        was.thumbStep.call(this, P);
    },
    pick(name) {
      const f = this.choose;
      this.choose = null;
      if (f)
        return f(name);
      was.pick.call(this, name);
    },
    openLibrary(group) {
      was.openLibrary.call(this, group);
      if (this.choose)
        document.querySelector('#mmLib h3').textContent = 'Compare ' + state[this.id].fx.material + ' with…';
    },
    /* ---------- undo and redo ---------- */
    snap(P) {
      const o = {};
      for (const k in this.defs)
        if (!VIEW.includes(k))
          o[k] = P[k];
      return o;
    },
    update(dt, t, P) {
      was.update.call(this, dt, t, P);
      if (this.choose && !this.libOpen())
        this.choose = null;
      const now = performance.now();
      if (now - (this.unAt || 0) < 200)
        return;
      this.unAt = now;
      const s = JSON.stringify(this.snap(P));
      if (!this.un)
        this.un = { list: [s], i: 0, last: s };
      const U = this.un;
      /* a slider on its way is one change: it is written down once it has rested */
      if (s !== U.last) {
        U.last = s;
        U.since = now;
      }
      else if (s !== U.list[U.i] && now - (U.since || 0) > 350)
        this.unPush(s);
    },
    unPush(s) {
      const U = this.un;
      U.list.length = U.i + 1;
      U.list.push(s);
      if (U.list.length > 61)
        U.list.shift();
      U.i = U.list.length - 1;
      this.toolsUp();
    },
    undo(d) {
      const U = this.un, P = state[this.id].fx;
      if (!U)
        return;
      const s = JSON.stringify(this.snap(P));
      if (s !== U.list[U.i])
        this.unPush(s);
      if (U.i + d < 0 || U.i + d >= U.list.length)
        return this.say(d < 0 ? 'Nothing to undo' : 'Nothing to redo');
      U.i += d;
      U.last = U.list[U.i];
      const a = JSON.parse(s), b = JSON.parse(U.last), ch = Object.keys(b).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
      this.setAll(b);
      const k = ch.includes('material') ? 'material' : ch[0];
      this.say((d < 0 ? 'Undid: ' : 'Redid: ') + (k ? (this.defs[k].label || k) : 'change') + (k === 'material' ? ', now ' + P.material : ''));
      this.toolsUp();
    },
    /* many settings at once, as they are (picking a material would put its own numbers back) */
    setAll(o) {
      const P = state[this.id].fx;
      for (const k in o)
        if (k in this.defs)
          P[k] = o[k];
      this.curMat = P.material;
      refresh(Object.keys(o));
      this.build(P);
      save();
      this.dockUp();
    },
    /* ---------- colours ---------- */
    recolour(hex) {
      const P = state[this.id].fx, B = this.numsOf(P.material), L = PE_MATLIB.lin, o = {}, toHex = c => '#' + c.map(v => Math.round(Math.pow(clamp(v, 0, 1), 1 / 2.2) * 255).toString(16).padStart(2, '0')).join('');
      if (!hex)
        for (const k of ['color', 'color2', 'absorb', 'emit', 'sssColor', 'sheenColor', 'tint'])
          o[k] = B[k];
      else {
        const n = L(hex), lum = c => .21 * c[0] + .72 * c[1] + .07 * c[2], was1 = L(B.color), k2 = B.color2 ? lum(L(B.color2)) / Math.max(lum(was1), .01) : 1;
        if (B.trans > .5)
          o.absorb = hex;
        else
          o.color = hex;
        if (B.glow > 0)
          o.emit = hex;
        /* the second colour keeps how much lighter or darker it was than the first */
        if (B.pattern !== 'none' && B.trans <= .5)
          o.color2 = toHex(n.map(v => clamp(v * clamp(k2, .25, 4), .005, .95)));
        if (B.sss > 0)
          o.sssColor = toHex(n.map(v => .35 * v + .65 * v / Math.max(...n, .01) * .8));
        if (B.sheen > 0)
          o.sheenColor = toHex(n.map(v => v * .6 + .3));
        if (this.shown2)
          o.tint = 1;
      }
      Object.assign(P, o);
      refresh(Object.keys(o));
      save();
      this.info(P);
      this.dockUp();
    },
    /* ---------- similar ---------- */
    similar(name, n = 12) {
      const D = PE_MATLIB.defaults, me = { ...D, ...this.record(name) }, L = PE_MATLIB.lin, g = v => Math.cbrt(v), lab = m => {
        const c = L(m.trans > .5 ? m.absorb || '#ffffff' : m.glow > 0 ? m.emit : m.color).map(g), y = .21 * c[0] + .72 * c[1] + .07 * c[2];
        return [y, c[0] - c[1], c[1] - c[2]];
      }, a = lab(me);
      return PE_MATLIB.list.map(m0 => {
        const m = { ...D, ...m0 }, b = lab(m), q = (x, y, k) => k * (x - y) * (x - y), gl1 = v => v > 0 ? 1 : 0;
        const d = q(a[0], b[0], 5) + q(a[1], b[1], 7) + q(a[2], b[2], 7) + q(me.metal, m.metal, 4) + q(me.rough, m.rough, 2.5) + q(me.trans, m.trans, 5) + q(me.coat, m.coat, 1) + q(me.sheen, m.sheen, 1.5) + q(me.sss, m.sss, 1.2) + q(gl1(me.glow), gl1(m.glow), 6) +
          q(gl1(me.film), gl1(m.film), 2) + (m.group === me.group ? 0 : .35) + (m.pattern === me.pattern ? 0 : .3) + (!!m.ptg === !!me.ptg ? 0 : .15) + (m.hit === me.hit ? 0 : .3);
        return [d, m0.name];
      }).filter(x => x[1] !== name).sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]);
    },
    /* ---------- the strip above the bottom bar: the comparison's names, and colours or similar materials ---------- */
    dockUp() {
      const P = state[this.id].fx, K = this.cmp, kind = this.strip;
      let d = this.dockEl;
      if (!d) {
        if (!K && !kind)
          return;
        d = this.dockEl = document.createElement('div');
        d.id = 'mmDock';
        d.addEventListener('pointerdown', e => e.stopPropagation());
        d.onclick = e => {
          const b = e.target.closest('button');
          if (!b)
            return;
          const a = b.dataset;
          if (a.a === 'off')
            this.compareOff();
          else if (a.a === 'ask')
            this.compareAsk();
          else if (a.a === 'shut') {
            this.strip = null;
            this.dockUp();
          }
          else if (a.c != null)
            this.recolour(a.c);
          else if (a.m) {
            this.pick(a.m);
            this.dockUp();
          }
        };
        document.body.append(d);
        const h = this.cmpEl = document.createElement('div');
        h.id = 'mmSplit';
        h.tabIndex = 0;
        h.setAttribute('role', 'slider');
        h.setAttribute('aria-label', 'Divider between the two materials');
        h.innerHTML = '<span>\u2039\u203a</span>';
        const cv = () => canvas.getBoundingClientRect(), move = x => {
          const r = cv();
          this.cmp.x = clamp((x - r.left) / r.width, .02, .98);
        };
        h.addEventListener('pointerdown', e => {
          e.stopPropagation();
          h.setPointerCapture(e.pointerId);
          h.dragging = 1;
        });
        h.addEventListener('pointermove', e => {
          if (h.dragging && this.cmp)
            move(e.clientX);
        });
        for (const k of ['pointerup', 'pointercancel'])
          h.addEventListener(k, () => {
            h.dragging = 0;
          });
        h.addEventListener('keydown', e => {
          const s = e.key === 'ArrowLeft' ? -.02 : e.key === 'ArrowRight' ? .02 : 0;
          if (s && this.cmp) {
            e.preventDefault();
            this.cmp.x = clamp(this.cmp.x + s, .02, .98);
          }
        });
        document.body.append(h);
      }
      let html = '';
      if (kind) {
        const at = d.querySelector('.mmRow'), sx = at ? at.scrollLeft : 0;
        this.stripAt = sx;
        if (kind === 'colours') {
          const on = P.trans > .5 ? P.absorb : P.glow > 0 ? P.emit : P.color;
          html = `<div class="mmStrip"><div class="mmRow"><button type="button" class="mmOrig" data-c="">Original</button>${PAL.map(c => `<button type="button" class="mmCol${c === on ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div><button type="button" class="mmX" data-a="shut" aria-label="Close the colours">\u00d7</button></div>`;
        }
        else {
          const from = this.simFrom, all = [from, ...this.simList];
          html = `<div class="mmStrip"><div class="mmRow">${all.map(n => `<button type="button" class="mmSim${n === P.material ? ' on' : ''}" data-m="${esc(n)}"><span class="sw" style="${esc(this.swatch({ ...PE_MATLIB.defaults, ...this.record(n) }))}">${this.thumbs.has(n) ? `<img src="${this.thumbs.get(n)}" alt="">` : ''}</span><small>${esc(n)}</small></button>`).join('')}</div><button type="button" class="mmX" data-a="shut" aria-label="Close similar materials">\u00d7</button></div>`;
        }
      }
      if (K)
        html += `<div class="mmCmp"><span>${esc(P.material)}</span><i>vs</i><button type="button" data-a="ask" title="Compare with another">${esc(K.name)}</button><button type="button" class="mmX" data-a="off" aria-label="Stop comparing">\u00d7</button></div>`;
      if (html !== this.dockHtml) {
        this.dockHtml = html;
        d.innerHTML = html;
        const r = d.querySelector('.mmRow');
        if (r)
          r.scrollLeft = this.stripAt || 0;
      }
      d.hidden = !html;
      this.cmpEl.hidden = !K;
      this.dockCss = '';
    },
    nav(P) {
      was.nav.call(this, P);
      if (!this.toolBtn) {
        this.toolCss();
        const b = this.toolBtn = document.createElement('button');
        b.type = 'button';
        b.dataset.tools = 1;
        b.title = 'Tools: compare, colours, picture, share, export';
        b.setAttribute('aria-label', b.title);
        b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="5" cy="12" r="2.1"/><circle cx="12" cy="12" r="2.1"/><circle cx="19" cy="12" r="2.1"/></svg>';
        b.onclick = e => {
          e.stopPropagation();
          this.openTools();
        };
        (this.skyBtn || this.favEl).after(b);
      }
      if (this.dockEl && (this.cmp || this.strip))
        this.dockUp();
    },
    navPlace(P) {
      if (this.inB)
        return;
      was.navPlace.call(this, P);
      const d = this.dockEl;
      if (!d || (d.hidden && this.cmpEl.hidden))
        return;
      const Lc = this.layoutNow(), cv = Lc.cv, f = this.free || { x0: 0, x1: 1, y1: 1 }, x = Math.round(cv.left + (f.x0 + f.x1) / 2 * cv.width), up = P.navOn === false ? 0 : 58, b = Math.round(Lc.vh - (cv.top + f.y1 * cv.height) + (f.y1 > .995 ? 56 : 10)) + up;
      const css = `left:${x}px;bottom:${b}px;max-width:${Math.round(Math.min(620, (f.x1 - f.x0) * cv.width - 16))}px|${this.cmp ? Math.round(cv.left + this.cmp.x * cv.width) : ''}|${Math.round(cv.top + (f.y0 + f.y1) / 2 * cv.height)}`;
      if (css !== this.dockCss) {
        this.dockCss = css;
        const [a, hx, hy] = css.split('|');
        d.style.cssText = a;
        if (this.cmp) {
          this.cmpEl.style.cssText = `left:${hx}px;top:${hy}px`;
          this.cmpEl.setAttribute('aria-valuenow', Math.round(this.cmp.x * 100));
        }
      }
    },
    /* ---------- the sheet of tools ---------- */
    openTools() {
      const I = { compare: 'M12 3v18M4 7h5M4 12h5M4 17h5M15 7h5M15 12h5M15 17h5', colours: 'M12 3a9 9 0 1 0 0 18c1.600 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18c2 0 3-1.500 3-4 0-5-4-9-9-9ZM7.500 12.500h.01M9.500 8h.01M14.500 8h.01', similar: 'M4 4h7v7H4ZM13 4h7v7h-7ZM4 13h7v7H4ZM13 13h7v7h-7Z', undo: 'M9 5 4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3',
        redo: 'm15 5 5 5-5 5M20 10H10a5.500 5.500 0 0 0 0 11h3', picture: 'M4 7h4l1.500-2.500h5L16 7h4v12H4ZM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z', share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', exports: 'M12 3 4 7.500v9L12 21l8-4.500v-9ZM4 7.500l8 4.500 8-4.500M12 12v9', clean: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 14.800a2.800 2.800 0 1 0 0-5.600 2.800 2.800 0 0 0 0 5.600Z' };
      const L = [['compare', 'Compare', 'Two materials, side by side'], ['colours', 'Colours', 'Recolour this one'], ['similar', 'Similar', 'The twelve nearest'], ['picture', 'Picture', 'Save the view'], ['share', 'Share', 'A link, or paste one'], ['exports', 'Export', 'For Blender, Unity, three.js'],
        ['clean', 'Clean view', 'Hide all buttons'], ['undo', 'Undo', ''], ['redo', 'Redo', '']];
      const md = fxModal('mmTools', 'Tools', `<div class="mmTl">${L.map(([k, n, w]) => `<button type="button" data-t="${k}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${I[k]}"/></svg><b>${n}</b><small>${w}</small></button>`).join('')}</div>`);
      this.toolsUp();
      md.querySelector('.mmTl').onclick = e => {
        const b = e.target.closest('[data-t]');
        if (!b)
          return;
        const k = b.dataset.t;
        if (k === 'undo' || k === 'redo')
          return this.undo(k === 'undo' ? -1 : 1);
        md.hidden = true;
        if (k === 'compare')
          this.compareAsk();
        else if (k === 'colours') {
          this.strip = 'colours';
          this.stripAt = 0;
          this.dockUp();
        }
        else if (k === 'similar') {
          this.strip = 'similar';
          this.simFrom = state[this.id].fx.material;
          this.simList = this.similar(this.simFrom);
          this.dockUp();
        }
        else if (k === 'picture')
          this.picture();
        else if (k === 'share')
          this.openShare();
        else if (k === 'exports')
          this.openExport();
        else if (k === 'clean')
          this.clean(true);
      };
    },
    toolsUp() {
      const md = document.getElementById('mmTools'), U = this.un;
      if (!md || md.hidden)
        return;
      const n = U ? U.i : 0, m = U ? U.list.length - 1 - U.i : 0;
      for (const [k, v] of [['undo', n], ['redo', m]]) {
        const b = md.querySelector(`[data-t=${k}]`);
        b.disabled = !v;
        b.querySelector('small').textContent = v ? v + (v === 1 ? ' step' : ' steps') : 'Nothing yet';
      }
    },
    /* ---------- clean view ---------- */
    clean(on) {
      document.body.classList.toggle('mmClean', on);
      this.cleanOn = on;
      this.layUntil = performance.now() + 900;
      this.wake = 3;
      if (typeof resizeTargets === 'function')
        resizeTargets();
      if (!on)
        return;
      this.say('Tap the picture to bring the buttons back');
      let x = 0, y = 0;
      const dn = e => {
        x = e.clientX;
        y = e.clientY;
      }, up = e => {
        if (Math.hypot(e.clientX - x, e.clientY - y) > 8)
          return;
        window.removeEventListener('pointerdown', dn, true);
        window.removeEventListener('pointerup', up, true);
        window.removeEventListener('keydown', key, true);
        this.clean(false);
      }, key = e => {
        if (e.key === 'Escape')
          up({ clientX: x, clientY: y });
      };
      window.addEventListener('pointerdown', dn, true);
      window.addEventListener('pointerup', up, true);
      window.addEventListener('keydown', key, true);
    },
    freeRect() {
      return this.cleanOn ? { x0: 0, y0: 0, x1: 1, y1: 1 } : was.freeRect.call(this);
    },
    /* ---------- files ---------- */
    /* inside claude.ai a page may not start a download itself; there the app is asked to. Says what happened, in words */
    async saveFile(name, blob) {
      if (window.claude && window.claude.use) {
        if (!this.dl)
          return 'Files cannot be saved from this view. Open the page on its own site to save.';
        try {
          await this.dl.save({ filename: name, data: blob });
          return 'Saved ' + name;
        }
        catch (e) {
          const c = e && e.code;
          return c === 'declined' ? 'Not saved' : c === 'rate_limited' ? 'One moment, then try again' : c === 'host_unavailable' ? 'This app cannot save files. Open the page in a browser to save.' : 'It could not be saved here (' + (c || 'no reason given') + ')';
        }
      }
      const a = document.createElement('a'), u = URL.createObjectURL(blob);
      a.href = u;
      a.download = name;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 20000);
      return 'Saved ' + name;
    },
    fileName(ext) {
      const P = state[this.id].fx;
      return (P.material + ' ' + P.shape).replace(/[^\w .-]+/g, '').replace(/\s+/g, '-').toLowerCase() + '.' + ext;
    },
    /* the view as it is on the screen, drawn once more so that it can be read back; big: twice the pixels each way, when that is within reason */
    grabPicture(big) {
      const S = state[this.id], k = S.post.renderScale, was1 = FXHost.held();
      if (big) {
        S.post.renderScale = k * Math.min(2, 4096 / Math.max(canvas.width, canvas.height));
        resizeTargets();
      }
      this.wake = 3;
      FXHost.hold(true);
      FXHost.step(0);
      FXHost.step(0);
      const c = document.createElement('canvas');
      c.width = canvas.width;
      c.height = canvas.height;
      c.getContext('2d').drawImage(canvas, 0, 0);
      if (big) {
        S.post.renderScale = k;
        resizeTargets();
      }
      FXHost.hold(was1);
      this.wake = 3;
      return new Promise(r => c.toBlob(b => r({ b, w: c.width, h: c.height }), 'image/png'));
    },
    async picture(big) {
      const G = await this.grabPicture(big), u = URL.createObjectURL(G.b), more = !big && !this.lowMem() && Math.max(G.w, G.h) < 3000;
      if (this.picU)
        URL.revokeObjectURL(this.picU);
      this.picU = u;
      const md = fxModal('mmPic', 'Picture', `<img class="mmPicI" src="${u}" alt="The view"><p class="cr"><small>${G.w} by ${G.h} pixels, ${(G.b.size / 1e6).toFixed(1)} MB. You can also press and hold the picture.</small></p>
<div class="btns"><button class="btn pri" data-a="save">Save</button>${more ? '<button class="btn" data-a="big">Make it larger</button>' : ''}</div><p class="cr" role="status"></p>`);
      md.querySelector('[data-a=save]').onclick = async () => {
        md.querySelector('[role=status]').textContent = await this.saveFile(this.fileName('png'), G.b);
      };
      if (more)
        md.querySelector('[data-a=big]').onclick = () => this.picture(true);
    },
    /* ---------- share ---------- */
    baseOf(name) {
      const o = {};
      for (const k in this.defs)
        o[k] = this.defs[k].v;
      return Object.assign(o, this.record(name) ? this.numsOf(name) : {});
    },
    shareable(k) {
      return k in this.defs && !/^sp[A-Z]/.test(k) && !['material', 'group', 'navOn', 'shapeOn', 'detail', 'texThread', 'msaa', 'camDist'].includes(k);
    },
    code() {
      const P = state[this.id].fx, mine = PE_MATLIB.index(P.material) < 0, B = mine ? {} : this.baseOf(P.material), d = {};
      for (const k in this.defs)
        if (this.shareable(k) && JSON.stringify(P[k]) !== JSON.stringify(B[k]))
          d[k] = typeof P[k] === 'number' ? +P[k].toFixed(4) : P[k];
      const o = { v: 1, m: P.material, d };
      if (mine) {
        const r = this.record(P.material) || {};
        o.t = {};
        for (const k of ['ptg', 'ptgP', 'ptgIso', 'ptgAuto', 'ptgMetal', 'ptgTint', 'ptgPuddle'])
          if (r[k] != null)
            o.t[k] = r[k];
      }
      return b64u.enc(JSON.stringify(o));
    },
    /* one value from a code, if it is a sensible one for that setting */
    okVal(k, v) {
      const f = this.defs[k], d = f.v;
      if (typeof d === 'boolean')
        return typeof v === 'boolean' ? v : undefined;
      if (f.options)
        return f.options.includes(v) ? v : undefined;
      if (typeof d === 'number')
        return typeof v === 'number' && isFinite(v) ? clamp(v, f.min != null ? f.min : -1e6, f.max != null ? f.max : 1e6) : undefined;
      return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined;
    },
    /* puts a code or a link into effect; an empty answer means it worked, otherwise what was wrong */
    loadCode(text) {
      let o;
      try {
        const s = String(text).trim(), q = /[?&]mm=([\w-]+)/.exec(s);
        o = JSON.parse(b64u.dec(q ? q[1] : s));
      }
      catch (e) {
        return 'That is not a Material Manager link or code';
      }
      if (!o || o.v !== 1 || typeof o.m !== 'string' || !o.d || typeof o.d !== 'object')
        return 'That is not a Material Manager link or code';
      const name = o.m.replace(/[^\p{L}\p{N} ().,%+\/-]/gu, '').trim().slice(0, 60), lib = PE_MATLIB.index(name) >= 0, S = this.baseOf(name);
      for (const k in o.d)
        if (this.shareable(k)) {
          const v = this.okVal(k, o.d[k]);
          if (v !== undefined)
            S[k] = v;
        }
      const P = state[this.id].fx, now = {};
      for (const k in S)
        if (this.shareable(k))
          now[k] = S[k];
      if (lib)
        this.setAll({ ...now, material: name });
      else {
        /* someone's own material: it joins yours, under a name that is not taken. Its texture is only accepted if the library has it */
        if (!name)
          return 'The material in that code has no name';
        let n = name, i = 2;
        while (this.record(n))
          n = name.slice(0, 54) + ' ' + i++;
        const T = o.t && typeof o.t === 'object' ? o.t : {}, keep = {};
        if (typeof PTG !== 'undefined' && PTG.META.some(q => q.id === T.ptg)) {
          keep.ptg = T.ptg;
          for (const k of ['ptgIso', 'ptgAuto', 'ptgMetal', 'ptgTint', 'ptgPuddle'])
            if (typeof T[k] === 'number' && isFinite(T[k]) || typeof T[k] === 'boolean')
              keep[k] = T[k];
          if (T.ptgP && typeof T.ptgP === 'object') {
            const D = PTG.defaults(T.ptg);
            keep.ptgP = {};
            for (const k in T.ptgP)
              if (Object.prototype.hasOwnProperty.call(D, k) && typeof T.ptgP[k] === typeof D[k] && (typeof D[k] !== 'number' || isFinite(T.ptgP[k])) && (typeof D[k] !== 'string' || /^[\w #.-]{0,40}$/.test(T.ptgP[k])) && typeof D[k] !== 'object')
                keep.ptgP[k] = T.ptgP[k];
          }
        }
        const Q = { ...P, ...now, material: n }, rec = { ...this.current(Q, n), group: 'My materials', id: 'mine.' + n.toLowerCase().replace(/[^a-z0-9]+/g, '_'), ...keep };
        this.custom = this.custom.concat([rec]);
        this.storeMine();
        this.setAll({ ...now, material: n });
        buildPanel();
      }
      return '';
    },
    openShare() {
      const c = this.code(), here = typeof location !== 'undefined' && location.protocol.startsWith('http') && !(window.claude && window.claude.use) && !/claude/.test(location.hostname) ? location.origin + location.pathname : LIVE, url = here + '?mm=' + c + (here === LIVE ? '' : '#' + this.id);
      const md = fxModal('mmShare', 'Share', `<p class="cr">The link opens this material with your changes, on this shape, in these surroundings.</p>
<textarea readonly spellcheck="false" aria-label="Link" style="min-height:74px"></textarea><div class="btns"><button class="btn pri" data-a="copy">Copy link</button></div>
<h4>Open one</h4><textarea id="mmPaste" spellcheck="false" aria-label="Paste a link or code" placeholder="Paste a link here" style="min-height:52px"></textarea><div class="btns"><button class="btn" data-a="open">Open</button></div><p class="cr" role="status"></p>`);
      const ta = md.querySelector('textarea'), st = md.querySelector('[role=status]');
      ta.value = url;
      md.querySelector('#mmPaste').addEventListener('keydown', e => e.stopPropagation());
      md.querySelector('[data-a=copy]').onclick = async () => {
        try {
          await navigator.clipboard.writeText(url);
          st.textContent = 'Copied.';
        }
        catch (e) {
          ta.focus();
          ta.select();
          st.textContent = 'It is selected: copy it from here.';
        }
      };
      md.querySelector('[data-a=open]').onclick = () => {
        const r = this.loadCode(md.querySelector('#mmPaste').value);
        st.textContent = r;
        if (!r) {
          md.hidden = true;
          this.say('Opened ' + state[this.id].fx.material, true);
        }
      };
    },
    dispose() {
      was.dispose.call(this);
      if (this.cmp)
        this.compareOff();
      this.strip = null;
      for (const k of ['dockEl', 'cmpEl', 'sayEl'])
        if (this[k])
          this[k].hidden = true;
      for (const id of ['mmTools', 'mmPic', 'mmShare', 'mmExport']) {
        const m = document.getElementById(id);
        if (m)
          m.hidden = true;
      }
      document.body.classList.remove('mmClean');
      this.cleanOn = false;
    },
    toolCss() {
      const s = document.createElement('style');
      s.textContent = `#mmNav button[data-tools]{min-width:44px;color:#cfcbc5;padding:0;display:flex;align-items:center;justify-content:center}
#mmDock{position:fixed;z-index:3;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px}#mmDock[hidden],#mmSplit[hidden],#mmSay[hidden],.embed #mmDock,.embed #mmSplit{display:none}
#mmDock button{appearance:none;-webkit-appearance:none;border:0;background:none;color:#fff;cursor:pointer;font:500 13px/1.2 Inter,system-ui,sans-serif;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#mmDock button:focus-visible,#mmSplit:focus-visible,.mmTl button:focus-visible,#mmSay button:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
.mmCmp,.mmStrip{max-width:100%;display:flex;align-items:center;background:#111218e6;border:1px solid var(--line);border-radius:14px;box-shadow:0 4px 18px #0008}
.mmCmp{border-radius:999px;padding:0 4px 0 14px;color:#fff;font:500 13px/1.2 Inter,system-ui,sans-serif}.mmCmp span,.mmCmp button[data-a=ask]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.mmCmp i{margin:0 2px 0 10px;color:#a9a59f;font-style:normal}
#mmDock .mmCmp button{min-height:44px;padding:0 8px}#mmDock .mmCmp button[data-a=ask]{color:var(--acc)}
#mmDock .mmX{flex:none;min-width:44px;min-height:44px;font-size:22px;color:#cfcbc5}
.mmRow{display:flex;gap:8px;overflow-x:auto;padding:8px 4px 8px 10px;scrollbar-width:none;overscroll-behavior-x:contain}.mmRow::-webkit-scrollbar{display:none}
#mmDock .mmCol{flex:none;width:40px;height:40px;border-radius:50%;border:1px solid #ffffff3a}#mmDock .mmCol.on{box-shadow:0 0 0 3px #111218,0 0 0 5px var(--acc)}#mmDock .mmOrig{flex:none;height:40px;padding:0 12px;border-radius:999px;background:#ffffff14}
#mmDock .mmSim{flex:none;width:74px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:4px 2px;border-radius:10px}#mmDock .mmSim.on{background:#ffffff1c}.mmSim .sw{width:48px;height:48px;border-radius:50%;overflow:hidden;display:block}.mmSim img{width:100%;height:100%;display:block}
.mmSim small{font-size:11px;line-height:1.2;color:#d8dbe2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#mmSplit{position:fixed;z-index:3;width:48px;height:48px;margin:-24px 0 0 -24px;touch-action:none;user-select:none;-webkit-user-select:none;cursor:ew-resize;display:flex;align-items:center;justify-content:center}#mmSplit span{width:38px;height:38px;border-radius:50%;background:#f3f3f3;color:#16171c;display:flex;align-items:center;justify-content:center;font:600 18px/1 Inter,system-ui,sans-serif;letter-spacing:3px;text-indent:3px;box-shadow:0 2px 10px #0009;padding-bottom:3px}
#mmSay{position:fixed;left:50%;bottom:264px;transform:translateX(-50%);z-index:12;max-width:calc(100vw - 32px);background:#f3f3f3;color:#16171c;border-radius:12px;padding:11px 16px;font:500 14px/1.35 Inter,system-ui,sans-serif;box-shadow:0 6px 24px #000a}#mmSay button{border:0;background:none;color:#a33d00;font:600 14px Inter,system-ui,sans-serif;margin:-8px -10px -8px 8px;padding:10px;cursor:pointer}
.mmTl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.mmTl button{appearance:none;-webkit-appearance:none;border:1px solid var(--line);background:#191a21;color:#fff;border-radius:12px;padding:12px 6px;min-height:96px;display:flex;flex-direction:column;align-items:center;gap:5px;cursor:pointer;font:600 14px/1.2 Inter,system-ui,sans-serif;text-align:center}
.mmTl svg{color:var(--acc)}.mmTl small{font:400 12px/1.25 Inter,system-ui,sans-serif;color:#b6b2ac}.mmTl button:disabled{opacity:.45;cursor:default}
.mmPicI{display:block;max-width:100%;max-height:56vh;margin:0 auto;border-radius:8px}
.mmClean #top,.mmClean #panel,.mmClean #toggle,.mmClean #hud,.mmClean #mmInfo,.mmClean .mmBar,.mmClean #mmDock,.mmClean #mmSplit,.mmClean #credLink{display:none!important}.mmClean canvas{width:100%!important;right:0!important}
@media (max-width:380px){#mmNav button[data-lib]{min-width:62px;padding:0 4px}#mmNav button{min-width:42px}}`;
      document.head.append(s);
    }
  });
}
