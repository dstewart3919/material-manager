/* =====================================================================
   Predator Engine · material manager · the second speed half (material_manager/mm_speed.js): ten ways to do less work for the same picture, and what is let go. v220.
   @after engine/material_manager/mm_export.js
   Each has its own switch in the Speed folder; off, that part works as it did in v218.
   spHalf    comparing: each side draws only its own part of the screen (the parts are set in mm_tools.js)
   spUnder   the floor and the backdrop are laid down in a picture of their own and kept for as long as nothing in them changes: under a turning ball, vase or
   cylinder they are drawn once. Under a shape whose shadow turns, only the part near it is drawn again (nearBox)
   spEdge    four samples a pixel only in the box round the shape. Outside it there are no edges to smooth
   spPost    the finishing step with only what is switched on in it, fed straight from the scene: one full-screen copy and the widest blur step fewer
   spRelief  relief: how blurred the height map is read is worked out once for a search, not at every step (the shader's LK_STEP)
   spGround  the ground's pattern worked out once for a view that is standing still
   spStart   the first picture sooner: a quick background first and the finely blurred one a moment later; shaders nothing asks for are not built
   spRooms   the last few surroundings are kept, so going back to one is instant
   spShape   lighter vase and cloth (pe_shapes.js), and shapes already made are kept
   spEase    half the frames while the shape only turns by itself or glows; every frame again at a touch
   Shape changes are made ready: once the view is calm, the next and the previous shape and the shade under them are worked out between frames (ahead).
   Leaving the mode lets go of everything on the graphics chip that is quick to make again (dispose): surroundings, shapes, the texture sets not showing.
   ===================================================================== */
{
  const F0 = MaterialManagerFX, was = {}, S0 = Object.getOwnPropertyDescriptor(F0, 'schema').get, E0 = { build: MM_ENV.build, soft: MM_ENV.soft };
  for (const k of ['fast', 'render', 'finalBlit', 'ownPost', 'skyNeed', 'dispose', 'init', 'fit'])
    was[k] = F0[k];
  Object.defineProperty(F0, 'schema', { configurable: true, enumerable: true, get() {
      const S = S0.call(this);
      if (!S.Speed.spHalf) {
        const on = (label, title) => ({ v: true, label, keep: 1, norand: 1, title }), note = S.Speed._note;
        delete S.Speed._note;
        Object.assign(S.Speed, {
          spHalf: on('Compare: half each'), spUnder: on('Keep floor and background', 'While only a round shape turns.'), spEdge: on('Smooth edges at the shape only'), spPost: on('Lighter finishing'), spRelief: on('Cheaper relief reads'),
          spGround: on('Ground worked out once', 'While the view stands still.'), spStart: on('Quicker start'), spRooms: on('Keep last surroundings'), spShape: { ...on('Lighter vase and cloth'), rebuild: 1 },
          spEase: { v: 'Phones', options: ['Phones', 'Always', 'Off'], label: 'Half rate when calm', keep: 1, norand: 1, title: 'Draws half as often while the shape only turns by itself or glows. Saves battery.' }, _note: note
        });
      }
      return S;
    } });
  const on = k => {
    const s = typeof state !== 'undefined' && state[F0.id];
    return !s || s.fx[k] !== false;
  };
  /* ---------- 8: surroundings kept. What the mode calls disposing only says "not in use"; the oldest unused one goes when there are too many ---------- */
  const pool = (max, make) => {
    const M = new Map(), get = (key, args) => {
      if (!on('spRooms'))
        return make(args);
      let R = M.get(key);
      if (R)
        M.delete(key);
      else {
        R = { o: make(args), use: 0 };
        const real = R.o.dispose;
        R.o.dispose = () => {
          R.use = 0;
          const n = F0.lowMem() ? Math.ceil(max / 2) : max;
          for (const [k, q] of M)
            if (M.size > n && !q.use) {
              M.delete(k);
              q.real();
            }
        };
        R.real = () => real.call(R.o);
      }
      R.use = 1;
      M.set(key, R);
      return R.o;
    };
    get.empty = () => {
      for (const R of M.values())
        R.real();
      M.clear();
    };
    return get;
  };
  const rooms = pool(5, a => E0.build.apply(MM_ENV, a)), blurs = pool(4, a => E0.soft.apply(MM_ENV, a));
  MM_ENV.build = (kind, size) => rooms((typeof kind === 'number' ? kind : MM_ENV.names.indexOf(kind)) + '|' + (size || 128), [kind, size]);
  MM_ENV.soft = (k, rad, big) => blurs(k + '|' + rad + '|' + big, [k, rad, big]);
  Object.assign(F0, {
    init() {
      was.init.call(this);
      const t = () => {
        this.actAt = performance.now();
      };
      for (const k of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchmove', 'input'])
        window.addEventListener(k, t, { passive: true, capture: true });
      t();
    },
    fast(P) {
      const F = was.fast.call(this, P);
      F.under = P.spUnder !== false;
      F.edge = P.spEdge !== false;
      F.ground = P.spGround !== false;
      F.post = P.spPost !== false;
      if (this.easing)
        F.cap = F.cap ? Math.min(F.cap, 30) : 30;
      return F;
    },
    /* ---------- 10 ---------- */
    render(out, P, t) {
      const now = performance.now();
      if (this.touchy === undefined)
        this.touchy = typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches;
      this.easing = (P.spEase === 'Always' || (P.spEase !== 'Off' && this.touchy)) && this.pOk && !this.held() && now - (this.actAt || 0) > 1500 && !this.libOpen() && !this.bakeNow;
      if (this.easing && this.drawnAt) {
        if (now - (this.easeAt || 0) < 30) {
          this.stillNow = 1;
          return;
        }
        this.easeAt = now;
      }
      this.rtNow = null;
      was.render.call(this, out, P, t);
      if (this.mesh && this.drawnAt && this.fitNow && !this.inB && now - (this.actAt || 0) > 700)
        this.ahead(P);
    },
    /* ---------- 7: the first background is a small quick one ---------- */
    skyNeed(P, now) {
      if (!on('spStart') || this.skyFull)
        return was.skyNeed.call(this, P, now);
      if (this.sky && this.drawnAt && now - this.skyFirst > 700) {
        this.skyFull = 1;
        this.sky.dispose();
        this.sky = null;
        this.skyKey = '';
        return was.skyNeed.call(this, P, now);
      }
      if (this.sky && this.skyKind === (this.env && this.env.kind))
        return;
      if (!this.env || this.skyMode(P) !== 0)
        return;
      if (this.sky)
        this.sky.dispose();
      this.sky = this.softQuick(this.env.kind, this.skyBlur(P) * .17);
      this.skyKind = this.env.kind;
      this.skyKey = 'quick';
      this.skyFirst = this.skyFirst || now;
      this.fitGen = (this.fitGen || 0) + 1;
    },
    /* a level of the room's own reflection cube that is about as soft as the blur asked for: already there, so it costs nothing */
    softQuick(k, rad) {
      const E = this.env, S = E.S || 128, out = MM_ENV.cube(64, 1), src = E.env, lv = Math.max(0, Math.min(E.maxLod, Math.log2(Math.max(rad, .004) * S * .9)));
      if (!this.quickP)
        this.quickP = program(`#version 300 es\nprecision highp float; precision highp int; precision highp samplerCube; in vec2 vUv; out vec4 o; uniform samplerCube uSrc; uniform float uLv,uSize; uniform int uFace;\n${MM_ENV.face}\nvoid main(){ o=vec4(textureLod(uSrc,faceDir(gl_FragCoord.xy),uLv).rgb,1.); }`);
      MM_ENV.flat();
      MM_ENV.faces(this.quickP, { uLv: lv * .6 }, out, 64, 0, src);
      return { tex: out, dispose: () => gl.deleteTexture(out) };
    },
    /* ---------- 9: shapes kept once made ---------- */
    meshFor(id, det, rnd, early) {
      const M = this.meshes || (this.meshes = new Map()), light = on('spShape'), key = [id, det, rnd, light].join();
      if (!early)
        this.meshAs = [det, rnd];
      PE_SHAPES.dense = !light;
      let m = M.get(key);
      if (m)
        M.delete(key);
      else
        m = PE_SHAPES.upload(gl, PE_SHAPES.make(id, det, rnd));
      M.set(key, m);
      for (const [k, o] of M)
        if (M.size > (light ? 8 : 1) && o !== m && !(early && o === this.mesh)) {
          M.delete(k);
          o.dispose();
        }
      return m;
    },
    /* the shapes either side of this one, made while nothing else is going on: a tap on the shape arrows then has nothing to work out */
    ahead(P) {
      const id = this.mesh.geo.id, N = PE_SHAPES.ids, i = N.indexOf(id), key = id + this.meshAs;
      if (this.aheadK === key)
        return;
      this.aheadK = key;
      if (!on('spShape') || this.lowMem())
        return;
      const later = typeof requestIdleCallback === 'function' ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 60), todo = [N[(i + 1) % N.length], N[(i + N.length - 1) % N.length]];
      let m = null;
      const one = () => {
        if (cur !== this || !this.mesh || this.aheadK !== key)
          return;
        /* a finger on the view: leave it, and start again when the view is calm */
        if (this.held()) {
          this.aheadK = null;
          return;
        }
        /* a few milliseconds at a time: the shape first, then the shade under it row by row */
        if (!m)
          m = this.meshFor(todo[0], ...this.meshAs, true);
        else if (P.lkAo === false || this.aoSome(m.geo, 5)) {
          todo.shift();
          m = null;
        }
        if (todo.length)
          later(one);
      };
      later(one);
    },
    /* ---------- 2, 4 and 6 ---------- */
    /* a box on the screen, grown to take in one point; false when the point is behind the eye */
    boxNew() {
      const b = this.bb || (this.bb = new Float64Array(4));
      b[0] = b[1] = 1e9;
      b[2] = b[3] = -1e9;
      return b;
    },
    boxGrow(b, m, x, y, z) {
      const w = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (w < .05)
        return false;
      const u = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, v = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
      if (u < b[0])
        b[0] = u;
      if (u > b[2])
        b[2] = u;
      if (v < b[1])
        b[1] = v;
      if (v > b[3])
        b[3] = v;
      return true;
    },
    scissor(b) {
      this.scOn = !!b;
      if (b) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(b[0], b[1], Math.max(0, b[2] - b[0]), Math.max(0, b[3] - b[1]));
      }
      else
        gl.disable(gl.SCISSOR_TEST);
    },
    /* the part of the screen the shape can touch, however it is turned: the box round its widest circle, from the floor to its top */
    boxOf(cam, w, h, pad) {
      const g = this.mesh.geo;
      if (!g.wide) {
        let r = 0, y = 0;
        for (let i = 0; i < g.verts; i++) {
          r = Math.max(r, Math.hypot(g.pos[i * 3], g.pos[i * 3 + 2]));
          y = Math.max(y, g.pos[i * 3 + 1]);
        }
        g.wide = [r, y];
      }
      const R = g.wide[0] + pad, Y = g.wide[1] + pad;
      const b = this.boxNew();
      for (let i = 0; i < 8; i++)
        if (!this.boxGrow(b, cam.VP, i & 1 ? R : -R, i & 2 ? Y : -pad, i & 4 ? R : -R))
          return [0, 0, w, h];
      const f = (v, n, d) => clamp(d > 0 ? Math.ceil((v * .5 + .5) * n) + 2 : Math.floor((v * .5 + .5) * n) - 2, 0, n);
      return [f(b[0], w, -1), f(b[1], h, -1), f(b[2], w, 1), f(b[3], h, 1)];
    },
    /* the part of the screen where the floor can change as the shape turns: its shadow, the shade under it, light through it, and its mirror image */
    nearBox(P, C, w, h) {
      const cam = C.cam, c = cam.c, L = C.L.kd, q = this.lkC, g = this.mesh.geo, VP = cam.VP, B = this.boxNew(), RING = this.ring12 || (this.ring12 = Array.from({ length: 12 }, (_, i) => [2.9 * Math.cos(i * Math.PI / 6), 2.9 * Math.sin(i * Math.PI / 6)]));
      let ok = true;
      if (C.shOn) {
        if (L[1] < .08)
          return null;
        const up = Math.abs(L[1]) > .95 ? [0, 0, 1] : [0, 1, 0], x = V3.nrm(V3.crs(up, L)), y = V3.crs(L, x), R = cam.r * 1.25 * 1.13;
        for (let i = 0; i < 4; i++) {
          const a = i & 1 ? R : -R, b = i & 2 ? R : -R, s = (c[1] + x[1] * a + y[1] * b) / L[1];
          ok = this.boxGrow(B, VP, c[0] + x[0] * a + y[0] * b - L[0] * s, 0, c[2] + x[2] * a + y[2] * b - L[2] * s) && ok;
        }
      }
      if (P.lkAo !== false)
        for (const p of RING)
          ok = this.boxGrow(B, VP, p[0], 0, p[1]) && ok;
      if (q)
        for (let i = 0; i < 4; i++)
          ok = this.boxGrow(B, VP, q.p[0] + (i & 1 ? q.p[2] : -q.p[2]), 0, q.p[1] + (i & 2 ? q.p[2] : -q.p[2])) && ok;
      const M = this.lkM ? 1 : 0;
      if (M)
        for (let i = 0; i < 8; i++)
          ok = this.boxGrow(B, VP, i & 1 ? g.wide[0] : -g.wide[0], i & 2 ? -g.wide[1] : 0, i & 4 ? g.wide[0] : -g.wide[0]) && ok;
      if (!ok)
        return null;
      /* a mirror in a rough or uneven floor spreads: room for that */
      const e = M ? .3 : 0, f = (v, n) => clamp(Math.round((v * .5 + .5) * n), 0, n);
      return [Math.max(0, f(B[0] - e, w) - 2), Math.max(0, f(B[1] - e, h) - 2), Math.min(w, f(B[2] + e, w) + 2), Math.min(h, f(B[3] + e, h) + 2)];
    },
    /* does the floor look the same whichever way the shape is turned? */
    roundFloor(m, MU) {
      const g = this.mesh.geo;
      if (!(g.id === 'sphere' || g.sym) || MU.uLkC[0] > 0)
        return false;
      /* a mirror in the floor shows the surface turning, unless the surface is the same all over */
      return !this.lkM || (m.pattern === 'none' && !this.shown2 && !MU.uLkA[0] && !MU.uLkA[1] && !MU.uLkA[2] && !MU.uLkB[1] && !MU.uLkB[3] && !MU.uLkC[1]);
    },
    under(P, C, MU, O, ms, rt, w, h, bgMode, blur, floorOn) {
      const F = this.F, cx = this.clipX, side = this.inB ? 1 : 0, N = this.unS || (this.unS = [{}, {}]), K = N[side];
      if (!ms || !F.bgLast || !(F.under || F.edge || cx)) {
        K.key = null;
        return null;
      }
      const m = C.m, cam = C.cam, L = C.L, clip = [cx ? Math.floor(cx[0] * w) : 0, 0, cx ? Math.ceil(cx[1] * w) : w, h], fz = this.lookU(m).fuzz, pad = .015 + (this.plusPad || 0) + (fz && P.lkFuzz > 0 ? fz[0] * P.lkFuzz : 0);
      let box = F.edge ? this.boxOf(cam, w, h, pad) : [0, 0, w, h];
      box = [Math.max(box[0], clip[0]), box[1], Math.min(box[2], clip[2]), box[3]];
      const calm = K.C === C && K.gen === this.fitGen && K.rt === rt && K.sky === this.sky && K.caus === this.lkC && K.clip === clip.join(), held = F.under && calm && (!floorOn || this.roundFloor(m, MU));
      this.lkDst = { w, h };
      const layer = (dst, part) => {
        target(dst);
        if (part || cx)
          this.scissor(part || clip);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LESS);
        gl.depthMask(true);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        if (floorOn)
          this.drawFloor(cam, L, C, m, bgMode, blur);
        gl.depthFunc(gl.LEQUAL);
        gl.depthMask(false);
        gl.depthRange(1, 1);
        this.drawBg(cam, L, bgMode, C.bgC, blur);
        gl.depthRange(0, 1);
        gl.depthMask(true);
        gl.depthFunc(gl.LESS);
        this.scissor(null);
      };
      let from = rt;
      if (held) {
        const fresh = K.key !== 1;
        if (!K.U || K.U.w !== w || K.U.h !== h) {
          if (K.U)
            K.U.dispose();
          K.U = FXR.gbuffer(w, h, [{ filter: gl.NEAREST }]);
        }
        if (fresh)
          layer(K.U);
        /* the parts outside the shape's box are still in place from the frame before, unless another side has drawn there */
        if (fresh || this.cmp || K.box !== box.join()) {
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, K.U.fb);
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.fb);
          gl.blitFramebuffer(clip[0], 0, clip[2], h, clip[0], 0, clip[2], h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
          gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
          gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
        }
        K.key = 1;
        from = K.U;
      }
      else {
        this.groundOnce(P, C, w, h, calm && floorOn, K);
        /* a turning shape only changes the floor near it: the rest of the picture is still in place from the frame before */
        const near = F.under && calm && floorOn && K.key === 2 && !this.cmp ? this.nearBox(P, C, w, h) : null;
        layer(rt, near && [Math.min(near[0], box[0]), Math.min(near[1], box[1]), Math.max(near[2], box[2]), Math.max(near[3], box[3])]);
        this.gcOn = false;
        K.key = 2;
      }
      Object.assign(K, { C, gen: this.fitGen, rt, sky: this.sky, caus: this.lkC, clip: clip.join(), box: box.join() });
      /* the shape, with four samples a pixel, and what is behind it */
      O.scene = from.T[0]; /* what is behind the shape, for clouds (mm_plus.js) */
      target(ms);
      this.scissor(box);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      const lay = this.drawShape(this.mesh, m, MU, cam, L, ms, O);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      gl.depthRange(1, 1);
      if (!this.unP)
        this.unP = program('#version 300 es\nprecision highp float; uniform sampler2D uU; out vec4 o; void main(){ o=texelFetch(uU,ivec2(gl_FragCoord.xy),0); }', '#version 300 es\nprecision highp float; layout(location=0) in vec2 aPos; void main(){ gl_Position=vec4(aPos,1.,1.); }');
      use(this.unP, { uU: from.T[0] });
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthRange(0, 1);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
      this.scissor(null);
      if (box[2] > box[0] && box[3] > box[1]) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.fb);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.fb);
        gl.blitFramebuffer(...box, ...box, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      }
      return lay;
    },
    /* the ground's colour, slope, roughness and gloss for every pixel of this view, in two textures */
    groundOnce(P, C, w, h, calm, K) {
      this.gcOn = false;
      if (!this.F.ground || P.lkFloor === false || !calm || this.env.kind === 0 || this.lowMem())
        return;
      const E = this.env, G = PE_MAT_GLSL, X = this.lkProg('ground' + E.kind, () => {
        const s = G.look.floorFs.replace('const int uKind=0;', `const int uKind=${E.kind};\n`), i = s.lastIndexOf('/* the shadow: sharp where');
        return s.slice(0, i).replace('out vec4 o;', 'layout(location=0) out vec4 o; layout(location=1) out vec4 o1;') + `void main(){ GND G=ground(vP.xz); vec3 dx=dFdx(vP), dy=dFdy(vP); float hx=dFdx(G.h), hy=dFdy(G.h), det=dx.x*dy.z-dx.z*dy.x; vec3 N=vec3(0.,1.,0.);
  if(abs(det)>1e-12){ vec2 g=vec2(hx*dy.z-hy*dx.z,hy*dx.x-hx*dy.x)/det; N=normalize(vec3(-g.x,1.,-g.y)); } o=vec4(G.c,G.g); o1=vec4(N.xz,G.r,G.s); }`;
      }, G.floorVs);
      if (!X)
        return;
      if (!this.gc || this.gc.w !== w || this.gc.h !== h) {
        if (this.gc)
          this.gc.dispose();
        this.gc = FXR.gbuffer(w, h, [{ filter: gl.NEAREST }, { filter: gl.NEAREST }]);
        this.gcC = null;
      }
      const cam = C.cam, key = this.gcC === C ? this.gcK : cam.VP.join() + E.kind;
      if (this.gcC !== C && this.gcK !== key || this.gcC === null) {
        target(this.gc);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        use(X, { uVP: cam.VP, uEye: cam.eye, uObj: [cam.c[0], cam.c[1], cam.c[2], cam.r], uSize: 30, uFloorC: E.floor, uFast: this.F.uFast, uFast2: this.F.uFast2 });
        gl.bindVertexArray(this.quad);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      this.gcC = C;
      this.gcK = key;
      this.gcOn = true;
    },
    /* ---------- 3 ---------- */
    plainPost(post) {
      return !(post.rays > 0) && !(post.haze > 0) && !(post.sharpen > 0) && !this.camFx && !(this.grade && this.grade.tex) && ['PBR Neutral', 'ACES', 'None'].includes(post.tonemap || 'ACES');
    },
    finalBlit(P, rt, out) {
      if (this.F.post && !this.cmp && out === scene && cur === this && this.plainPost(state[this.id].post)) {
        this.rtNow = rt;
        return;
      }
      was.finalBlit.call(this, P, rt, out);
    },
    ownPost(sc, post, t, light) {
      const src = this.rtNow, P = state[this.id].fx;
      if (this.stillNow)
        return;
      if (!src)
        return was.ownPost.call(this, sc, post, t, light);
      this.rtNow = null;
      const k = P.glowBloom, B = bloomL, n = B.length, dith = P.lkDither !== false, tm = post.tonemap || 'ACES', key = 'post' + tm + (dith ? 1 : 0);
      const X = this.postP && this.postP[key] || ((this.postP = this.postP || {})[key] = frag(`uniform sampler2D uS,uB0,uB1; uniform vec4 uE,uG; uniform vec3 uTint; uniform vec2 uTx; uniform float uGr; float h1(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
        void main(){ vec3 c=texture(uS,vUv).rgb;
          c=(any(isnan(c))||any(isinf(c)))?vec3(0.):min(c,vec3(1e3));
          /* the widest blur step, done here by four smoothed reads instead of nine into a picture of its own */
          vec3 b=texture(uB1,vUv-uTx).rgb+texture(uB1,vUv+uTx).rgb+texture(uB1,vUv+vec2(uTx.x,-uTx.y)).rgb+texture(uB1,vUv+vec2(-uTx.x,uTx.y)).rgb;
          c+=(texture(uB0,vUv).rgb+b*.25)*uE.y; c=${tm === 'PBR Neutral' ? 'clamp(pbrNeutral(max(c*uE.x,0.)),0.,1.)' : tm === 'None' ? 'clamp(c*uE.x,0.,1.)' : 'aces(c*uE.x)'}; c=pow(c,vec3(1./2.2));${dith ? ' vec2 p=gl_FragCoord.xy; c+=(vec3(h1(p),h1(p+vec2(5.6,47.3)),h1(p+vec2(31.4,13.7)))-.5)*.00432;' : ''}
          c=(c-.5)*uE.z+.5; c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,uE.w); if(uG.x!=0.){ float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); c=mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.+uG.x*(1.-s)*(uG.x>0.?1.5:1.)); }
          if(uG.y!=0.) c=hueShift(c,uG.y); c*=uTint; vec2 d=vUv-.5; c*=1.-uG.z*dot(d,d)*2.; if(uGr>0.) c+=(hash(vec3(gl_FragCoord.xy,uG.w))-.5)*uGr; o=vec4(c,1.); }`));
      gl.disable(gl.BLEND);
      if (n > 1 && post.bloom > 0) {
        if (k > 0)
          this.preMake();
        pass(k > 0 ? this.preE : PP.pre, { uSrc: src.T[0], uTexel: scene.texel, uThresh: post.bloomThresh, uKnee: .5, ...(k > 0 ? { uEmB: k * 1.4 } : null) }, B[0]);
        for (let i = 1; i < n; i++)
          pass(PP.down, { uSrc: B[i - 1], uTexel: B[i - 1].texel }, B[i]);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        for (let i = n - 2; i >= 1; i--)
          pass(PP.up, { uSrc: B[i + 1], uTexel: B[i + 1].texel, uR: post.bloomRadius }, B[i]);
        gl.disable(gl.BLEND);
      }
      const b1 = B[Math.min(1, n - 1)], r = post.bloomRadius;
      pass(X, { uS: src.T[0], uB0: B[0], uB1: b1, uTx: [b1.texel[0] * r * .7, b1.texel[1] * r * .7], uE: [post.exposure, n > 1 ? post.bloom / n : 0, post.contrast, post.saturation], uG: [post.vibrance || 0, post.hue * Math.PI / 180, post.vignette, t * 7 % 1 * 100], uGr: post.grain, uTint: hex2rgb(post.tint) }, null);
    },
    dispose() {
      was.dispose.call(this);
      for (const K of this.unS || [])
        if (K.U)
          K.U.dispose();
      this.unS = null;
      if (this.gc)
        this.gc.dispose();
      this.gc = this.gcC = null;
      for (const m of (this.meshes || new Map()).values())
        m.dispose();
      this.meshes = this.mesh = this.aheadK = null;
      this.env = this.envT = this.sky = null;
      this.skyKey = '';
      this.skyKind = -1;
      rooms.empty();
      blurs.empty();
      /* the set that was showing stays, so coming back shows it at once; the others are in the browser's store */
      const kept = [...(this.bakes || new Map()).entries()].sort((a, b) => b[1].used - a[1].used);
      for (const [k, B] of kept.slice(1)) {
        this.texFree(B);
        this.bakes.delete(k);
      }
      this.shown2 = this.cF = null;
    }
  });
}
