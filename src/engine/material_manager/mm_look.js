/* =====================================================================
   Predator Engine · material manager · the finish (material_manager/mm_look.js): the settings and the drawing behind mm_look_glsl_shared.js. v220.
   @after engine/material_manager/mm_sky.js
   Twenty things that make a material look more like the real one for little work. Each has a setting in the Finish folder; all of them off is the
   picture of v216, pixel for pixel. A material pays only for the ones that suit it (lookU decides), because its fitted shader leaves the rest out.
   on the floor      ground that fits each room, a shadow that softens with distance, shade under the real shape (worked out once a shape, on the
   processor), a mirror image in smooth floors (the shape drawn again at half or a third of the size), light bent through clear shapes (20,736 rays, only when
   something moved)
   on the shape      edge wear, smudges, slow colour variation, rough body light, skin, calm films, glints, holes, fuzz, moving glow, rounded edges
   in the picture    a finer shape when it fills the screen, relief without step lines, three lays joined by height, a little noise against bands
   ===================================================================== */
{
  const F0 = MaterialManagerFX, was = {}, S0 = Object.getOwnPropertyDescriptor(F0, 'schema').get;
  for (const k of ['matU', 'drawFloor', 'drawShape', 'update', 'dispose', 'fast'])
    was[k] = F0[k];
  Object.defineProperty(F0, 'schema', { configurable: true, enumerable: true, get() {
      const S = S0.call(this);
      if (S.Finish)
        return S;
      const on = (label, title) => ({ v: true, label, keep: 1, norand: 1, title }), sl = (v, max, label, title) => ({ v, min: 0, max, step: .05, label, keep: 1, norand: 1, title }), out = {};
      const G = {
        lkFloor: on('Ground to match the room', 'Sand, snow, tarmac, boards, pebbles, grass and so on, instead of one plain colour.'), lkMirror: on('Mirror in smooth floors'),
        lkShadow: on('Shadow softens with distance'), lkAo: on('Shade under the real shape'), lkCaus: on('Light through glass and gems'),
        lkWear: sl(.35, 1, 'Worn edges and dirt', 'Metal, paint and armour.'), lkSmudge: sl(.25, 1, 'Fingerprints, dust, scratches', 'Smooth metal, glass, plastic and lacquer.'),
        lkVary: sl(.5, 1, 'Slow colour variation'), lkFuzz: sl(1, 2, 'Fuzz at the outline', 'Fur, wool, moss, grass and carpet. 0 turns it off.'), lkHoles: on('Real holes', 'Chain-link, lace, mesh, perforated metal and grating.'),
        lkGlint: sl(1, 3, 'Glints', 'Snow, sand, glitter and metallic paint.'), lkSkin: on('Softer skin with pores'), lkRough: on('Chalky surfaces lit as rough'), lkFilm: on('Calmer rainbow films'),
        lkFlow: on('Glow moves', 'Lava, embers, plasma and lightning. The picture is drawn again all the time while one of these shows.'), lkEdge: { ...on('Rounded pyramid edges'), rebuild: 1 }, lkRound: on('Rounder outline close up'),
        lkDither: on('No bands in smooth skies'), lkJoin: on('Textures join by height'), lkJit: on('No step lines in relief'),
        _note: 'All of these off (sliders at 0) gives the picture as it was before.'
      };
      for (const k in S) {
        if (k === 'Lighting')
          out.Finish = G;
        out[k] = S[k];
      }
      return this._schema = out;
    } });
  const Z = [0, 0, 0, 0], RE = {
    fuzz: [[/^seal|grass pavers|bitumen|waxed|powder|leather|rocks$|alien|cliff$/i, null], [/grass|meadow/i, [.085, 30, 7, .5]], [/fur\b|sheepskin|tarantula|bumblebee|chick down/i, [.075, 58, 7, .3]], [/coat \(chest|fawn coat|dalmatian|zebra|cow hide|hide \(mossy/i, [.022, 75, 5, .2]],
      [/moss\b|mossy/i, [.035, 60, 5, 0]], [/carpet|towel|moquette|steel wool/i, [.03, 62, 5, .1]], [/wool|fleece|tweed/i, [.022, 85, 4, .1]], [/felt|velvet|suede|moleskin/i, [.01, 110, 3, 0]]],
    skin: /skin\b(?! \()|human skin|lips|tongue|tissue|flesh|pig skin/i, hole: /^chain-link|^lace|^sports mesh|^perforated (metal|sheet)|^bar grating/i,
    vary: /Stone|Wood|Ground|Roads|Walls|Organic|Interior/
  };
  Object.assign(F0, {
    lkMem: new WeakMap(),
    /* which of the finish's parts this material gets, as the four numbers-of-four the shader reads */
    lookU(m) {
      const P = state[this.id].fx, sh = this.mesh ? this.mesh.geo.id : '';
      let K = this.lkMem.get(m);
      if (K && K.sh === sh)
        return K;
      const g = m.group || '', n = m.name || '', hit = m.hit, src = this.record(P.material) || {}, nm = src.name === n ? n : P.material, T = !!(src.ptg && P.texFrom !== 'Shader pattern'), A = [0, 0, 0, 0], B = [0, 0, 0, 0], C = [0, 0, 0, 0], D = [0, 0, .004, 0];
      const met = hit === 'metal' && m.glow <= 0 && m.film <= 0 && m.trans <= 0 && !(m.sheen > .3), coat = m.coat > .15;
      if (P.lkWear > 0 && met && !coat && m.rough > .2 && /Metal|Paint|Vehicles|Spacecraft/.test(g) && !/foil|leaf|wool|coin|brake|digger bucket/i.test(nm)) {
        A[0] = P.lkWear * (m.pattern === 'patches' || src.ptg === 'chippedpaint' ? .45 : /Metal/.test(g) ? .75 : 1);
        D[1] = m.metal < .5 && !(T && m.ptgMetal >= .5) ? 1 : 0;
      }
      if (P.lkSmudge > 0 && (m.rough < .36 || coat) && /metal|glass|plastic|ceramic|wood/.test(hit || '') && !/Skin|Liquid|Organic|Ground|Roads/.test(g) && m.glow <= 0 && !m.thin)
        A[1] = P.lkSmudge * (m.trans > 0 ? .7 : 1);
      if (P.lkVary > 0 && RE.vary.test(g) && m.trans <= 0 && m.glow <= 0 && m.rough > .25)
        A[2] = P.lkVary * 1.1;
      A[3] = P.lkJoin !== false && T ? 1 : 0;
      B[0] = P.lkRough !== false && m.rough > .6 && !(m.sss > .3) && !coat ? 1 : 0;
      B[1] = P.lkSkin !== false && m.sss > 0 && hit === 'flesh' && RE.skin.test(nm) && !/python|shark|chameleon|gila|iguana|tortoise|frog/i.test(nm) ? 1 : 0;
      B[2] = P.lkFilm !== false && m.film > 0 ? 1 : 0;
      if (P.lkGlint > 0) {
        const s = /glitter|sequin|goldstone/i.test(nm) ? 7 : hit === 'snow' || /frost|sugar/i.test(nm) ? 3.2 : /sand\b|dune|sandpaper/i.test(nm) && m.pattern === 'grains' ? 1.6 : m.pattern === 'flakes' ? 2.2 : 0;
        B[3] = s * P.lkGlint;
        D[2] = /glitter|sequin/i.test(nm) ? .009 : hit === 'snow' ? .005 : .0035;
      }
      C[0] = P.lkHoles !== false && RE.hole.test(nm) ? .7 : 0;
      if (P.lkFlow !== false && m.glow > 0 && (hit === 'lava' || m.pattern === 'cracks' || m.pattern === 'nebula'))
        C[1] = /lightning/i.test(nm) ? 3 : hit === 'lava' || /galaxy|nebula|ghost/i.test(nm) ? 1 : 2;
      C[2] = P.lkJit !== false && T ? 1 : 0;
      C[3] = P.spRelief !== false && T ? 1 : 0;
      D[0] = { cube: 1, pyramid: 2, plane: 3, cylinder: 4 }[sh] || 0;
      const f = [A[0], A[1], A[2], A[3], B[0], B[1], B[2], B[3], C[0], C[1], C[2], C[3]];
      let fz = null;
      if (P.lkFuzz > 0)
        for (const [r, v] of RE.fuzz)
          if (r.test(nm)) {
            fz = v;
            break;
          }
      K = { sh, uLkA: A, uLkB: B, uLkC: C, uLkD: D, on: f.map(v => v > 0), key: f.map(v => v > 0 ? 1 : 0).join(''), fuzz: fz };
      this.lkMem.set(m, K);
      return K;
    },
    lookKey(m) {
      return this.lookU(m).key;
    },
    /* the fitted shader's switches, written in as true or false */
    lookSub(m, sub) {
      const K = this.lookU(m), names = ['uLkA.x', 'uLkA.y', 'uLkA.z', 'uLkA.w', 'uLkB.x', 'uLkB.y', 'uLkB.z', 'uLkB.w', 'uLkC.x', 'uLkC.y', 'uLkC.z', 'uLkC.w'];
      MM_LOOK_GLSL.flags.forEach((f, i) => sub(`#define ${f} (${names[i]}>0.)`, `#define ${f} ${K.on[i]}`));
    },
    matU(m, t) {
      const U = was.matU.call(this, m, t), K = this.inThumb ? null : this.lookU(m);
      for (const k of ['uLkA', 'uLkB', 'uLkC', 'uLkD'])
        U[k] = K ? K[k] : Z;
      if (K) {
        this.nowHole = K.uLkC[0] > 0;
        if (this.nowHole && this.F)
          this.F.uFast2[3] = 0;
      }
      return U;
    },
    fast(P) {
      const F = was.fast.call(this, P);
      /* a shape with holes shades its own inside */
      if (this.nowHole)
        F.uFast2[3] = 0;
      return F;
    },
    /* a shader built while the page goes on; null until it is ready */
    lkProg(key, fs, vs) {
      const M = this.lkP || (this.lkP = new Map());
      let V = M.get(key);
      if (!V) {
        if (M.size > 18) {
          const [k, o] = M.entries().next().value;
          if (o.X.p)
            gl.deleteProgram(o.X.p);
          M.delete(k);
        }
        M.set(key, V = { X: this.progLater(fs(), vs), told: 0, live: 0 });
      }
      if (!this.progReady(V.X)) {
        if (V.X.bad && !V.told) {
          V.told = 1;
          console.warn('Material Manager, finish: ' + key + ' could not be built. ' + (V.X.err || ''));
        }
        return null;
      }
      if (!V.live) {
        V.live = 1;
        this.fitGen = (this.fitGen || 0) + 1;
      }
      return V.X;
    },
    /* is a shader of the finish still being built? For the test pages, which wait for it before they take a picture */
    lookBusy() {
      return !!this.lkP && [...this.lkP.values()].some(v => !v.live && !v.X.bad);
    },
    /* ---------- holes ---------- */
    holeKey(P, m, MU, tex) {
      return MU.uLkC[0] > 0 ? m.name + '|' + P.scale + '|' + P.amount + '|' + P.tile + '|' + P.mapping + '|' + (tex ? tex.res : 0) : '';
    },
    holeShadow(P, m, MU, tex, C, M) {
      const pat = (PE_MAT_PATTERNS[m.pattern] || PE_MAT_PATTERNS.none).id, G = PE_MAT_GLSL, X = this.lkProg('hole' + pat + (tex ? 't' : ''), () => G.look.holeFs.replace('uniform int uPat;', `const int uPat=${pat};`).replace('uniform int uTexOn;', `const int uTexOn=${tex ? 1 : 0};`), G.vs);
      if (!X)
        return false;
      const lay = this.layOf(P, C.rec, this.mesh.geo, tex);
      use(X, { uVP: C.shM, uM: M, uMap: lay.uMap, uPatR: lay.uPatR, uPatP: MU.uPatP, uPatF: MU.uPatF, uLkC: MU.uLkC, uSurf2: MU.uSurf2, uTH: tex ? tex.hgt : this.white });
      this.mesh.draw();
      return true;
    },
    /* ---------- how fine the shape is: a level finer once a flat side of the outline would show ---------- */
    detailOf(P) {
      const d = ['Low', 'Medium', 'High'].indexOf(P.detail), id = PE_SHAPES.idOf(P.shape);
      return this.fineId === id && P.lkRound !== false ? 3 : d < 0 ? 1 : d;
    },
    update(dt, t, P) {
      was.update.call(this, dt, t, P);
      const g = this.mesh && this.mesh.geo;
      if (!g || P.lkRound === false || this.fineId === g.id || (g.id !== 'sphere' && g.id !== 'torus' && !g.seg) || typeof canvas === 'undefined')
        return;
      const px = g.radius / Math.max(P.camDist * Math.tan(P.fov * Math.PI / 360), .1) * canvas.height / 2, n = g.seg ? g.seg : g.id === 'sphere' ? Math.sqrt(g.verts * 2) : Math.sqrt(g.verts * 2.9);
      if (px * (1 - Math.cos(Math.PI / n)) > .3) {
        this.fineId = g.id;
        this.build(P);
      }
    },
    /* ---------- textures of our own: half-float with smaller copies ---------- */
    lkTex(w, h, depth) {
      const tex = gl.createTexture(), fb = gl.createFramebuffer(), n = Math.floor(Math.log2(Math.max(w, h))) + 1;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, n, gl.RGBA16F, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      let db = null;
      if (depth) {
        db = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, db);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
      return { fb, w, h, tex, mips() {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.bindTexture(gl.TEXTURE_2D, null);
        }, dispose() {
          gl.deleteTexture(tex);
          gl.deleteFramebuffer(fb);
          if (db)
            gl.deleteRenderbuffer(db);
        } };
    },
    /* ---------- the shade under the shape: from each spot of floor, how much of the sky the shape leaves free ---------- */
    aoFor(geo) {
      let t = null;
      while (!t)
        t = this.aoSome(geo, 1e9);
      return t;
    },
    /* works on it for about ms milliseconds: the texture once it is done, null while there is more to do. 16 KB a shape: every one is kept */
    aoSome(geo, ms) {
      const id = geo.id, kept = this.lkAoK || (this.lkAoK = new Map()), part = this.lkAoP || (this.lkAoP = new Map()), t0 = performance.now();
      if (kept.has(id))
        return kept.get(id);
      const G = part.get(id) || this.aoRows(geo);
      part.set(id, G);
      let r = G.next();
      while (!r.done && performance.now() - t0 < ms)
        r = G.next();
      if (!r.done)
        return null;
      part.delete(id);
      kept.set(id, r.value);
      return r.value;
    },
    /* the sum itself, a row at a time */
    *aoRows(geo) {
      const id = geo.id, N = 128, E = 2.8, D = new Uint8Array(N * N), cs = Math.cos(.26), sn = Math.sin(.26), H = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c), A = Math.abs, X = Math.max;
      const sd = id === 'torus' ? (x, y, z) => H(H(x, y - 1.12) - .78, z) - .34 : id === 'cube' ? (x, y, z) => {
        const a = A(x) - .8, b = A(y - .8) - .8, c = A(z) - .8;
        return H(X(a, 0), X(b, 0), X(c, 0)) + Math.min(X(a, b, c), 0);
      } : id === 'pyramid' ? (x, y, z) => X(-y, (1.35 * A(x) + .85 * y - 1.1475) * .62684, (1.35 * A(z) + .85 * y - 1.1475) * .62684) : id === 'plane' ? (x, y, z) => {
        /* the same slab the shape tool leans back, with its foot where the shape's middle puts it */
        const u = y * cs - z * sn - 1, v = y * sn + z * cs, a = A(x) - 1, b = A(u) - 1, c = A(v) - .008;
        return H(X(a, 0), X(b, 0), X(c, 0));
      } : id === 'knot' ? (x, y, z) => H(X(H(x, y - 1.13) - .85, .35 - H(x, y - 1.13), 0), X(A(z) - .22, 0)) - .2 : geo.planes ? (x, y, z) => {
        let d = -9;
        for (const p of geo.planes)
          d = X(d, p[0] * x + p[1] * y + p[2] * z - p[3]);
        return d;
      } : (x, y, z) => H(x, y - 1, z) - 1;
      const R = [], n = 56;
      for (let i = 0; i < n; i++) {
        const r = Math.sqrt((i + .5) / n), a = i * 2.39996323;
        R.push([r * Math.cos(a), Math.sqrt(1 - r * r), r * Math.sin(a)]);
      }
      /* a turned shape is the same all the way round: one line of spots from the middle out, spun */
      if (geo.prof) {
        const Q = geo.prof, ln = new Float32Array(97), dist = (r, y) => {
          let m = 1e9;
          for (let k = 1; k < Q.length; k++) {
            const ax = Q[k - 1][0], ay = Q[k - 1][1], bx = Q[k][0] - ax, by = Q[k][1] - ay, t = Math.max(0, Math.min(1, ((r - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), dx = r - ax - bx * t, dy = y - ay - by * t;
            m = Math.min(m, dx * dx + dy * dy);
          }
          return Math.sqrt(m) - .004;
        };
        for (let i = 0; i <= 96; i++) {
          const x = i / 96 * E * 1.42;
          let free = 0;
          for (const d of R) {
            let t = .004, f = 1;
            for (let k = 0; k < 22; k++) {
              const s = dist(H(x + d[0] * t, d[2] * t), .003 + d[1] * t);
              f = Math.min(f, X(0, s) * 9 / t);
              if (s < .003) {
                f = 0;
                break;
              }
              t += X(s, .006);
              if (t > 4 || d[1] * t > 2.4)
                break;
            }
            free += f;
          }
          ln[i] = free / n;
          yield;
        }
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const q = Math.min(H((i + .5) / N * 2 - 1, (j + .5) / N * 2 - 1) / 1.42 * 96, 95.99), k = Math.floor(q);
            D[j * N + i] = Math.round(255 * (ln[k] + (ln[k + 1] - ln[k]) * (q - k)));
          }
      }
      const half = id !== 'plane';
      for (let j = 0; j < (geo.prof ? 0 : half ? N / 2 : N); j++) {
        yield;
        for (let i = 0; i < N / 2; i++) {
          const x = ((i + .5) / N * 2 - 1) * E, z = ((j + .5) / N * 2 - 1) * E;
          let free = 0;
          for (const d of R) {
            let t = .004, f = 1;
            for (let k = 0; k < 22; k++) {
              const s = sd(x + d[0] * t, .003 + d[1] * t, z + d[2] * t);
              f = Math.min(f, X(0, s) * 9 / t);
              if (s < .003) {
                f = 0;
                break;
              }
              t += X(s, .006);
              if (t > 4 || .003 + d[1] * t > 2.4)
                break;
            }
            free += f;
          }
          const v = Math.round(255 * free / n);
          D[j * N + i] = D[j * N + N - 1 - i] = v;
          if (half)
            D[(N - 1 - j) * N + i] = D[(N - 1 - j) * N + N - 1 - i] = v;
        }
      }
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, D);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindTexture(gl.TEXTURE_2D, null);
      return { id, tex, E };
    },
    /* ---------- before the scene: light through a clear shape, and the shape as a smooth floor shows it ---------- */
    before(P, C, MU, tex, O, w, h) {
      const E = this.env, m = C.m, cam = C.cam, floor = P.floor && !E.none && cam.eye[1] > .02;
      this.lkC = this.lkM = null;
      if (!floor)
        return;
      if (P.lkCaus !== false && m.trans * (1 - m.metal) > .05 && !m.thin && C.shOn && C.L.kd[1] > .1)
        this.lkC = this.caustics(P, C, O);
      if (P.lkMirror !== false && P.lkFloorOk !== 0 && [0, 2, 4, 10, 15, 16].includes(E.kind) && this.qNow < 2) {
        const cut = [0, 2, 15].includes(E.kind) ? 3 : 2, W = Math.max(8, Math.round(w / cut)), Hh = Math.max(8, Math.round(h / cut)); /* a rough floor blurs it anyway */
        if (!this.lkMT || this.lkMT.w !== W || this.lkMT.h !== Hh) {
          if (this.lkMT)
            this.lkMT.dispose();
          this.lkMT = this.lkTex(W, Hh, true);
        }
        const VP = new Float32Array(cam.VP), T = this.lkMT;
        for (let i = 4; i < 8; i++)
          VP[i] = -VP[i];
        target(T);
        gl.depthMask(true);
        gl.colorMask(true, true, true, true);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.frontFace(gl.CW);
        try {
          was.drawShape.call(this, this.mesh, m, MU, { ...cam, VP, eye: [cam.eye[0], -cam.eye[1], cam.eye[2]] }, C.L, T, { ...O, msaa: false, main: 0 });
        }
        finally {
          gl.frontFace(gl.CCW);
        }
        T.mips();
        this.lkM = T;
      }
    },
    caustics(P, C, O) {
      const G = PE_MAT_GLSL.look, A = this.lkProg('lmap', () => G.lmapFs, G.lmapVs), B = this.lkProg('splat', () => G.splatFs, G.splatVs);
      if (!A || !B)
        return null;
      const m = C.m, L = C.L.kd, c = C.cam.c, R = C.cam.r * 1.25, a = this.mesh.geo.id === 'sphere' ? 0 : this.spinA, key = [m.trans, m.ior, m.depth, m.disp, m.absorb, m.color, m.rough, a, L, this.meshKey].join();
      if (this.lkCT && this.lkCK === key)
        return this.lkCP;
      const T = this.lkCT || (this.lkCT = this.lkTex(256, 256, false)), f = this.lkFr || (this.lkFr = FXR.gbuffer(192, 192, [{ filter: gl.NEAREST }])), b = this.lkBk || (this.lkBk = FXR.gbuffer(192, 192, [{ filter: gl.NEAREST }]));
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.clearColor(0, 0, 0, 0);
      for (const [t, cull] of [[f, gl.BACK], [b, gl.FRONT]]) {
        target(t);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.cullFace(cull);
        use(A, { uVP: C.shM, uM: O.M, uC: c, uL: L });
        this.mesh.draw();
      }
      gl.cullFace(gl.BACK);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.DEPTH_TEST);
      const nz = v => {
        const l = Math.hypot(...v);
        return v.map(x => x / l);
      }, up = Math.abs(L[1]) > .95 ? [0, 0, 1] : [0, 1, 0], x = nz(V3.crs(up, L)), y = V3.crs(L, x), n = 144;
      const E = C.cam.r * (1.25 + .5 / Math.max(L[1], .35)), cx = c[0] - L[0] * c[1] / L[1], cz = c[2] - L[2] * c[1] / L[1], tx = 2 * E / 256, k = (2 * R / n) ** 2 / Math.max(L[1], .15) / (tx * tx * 9) / .88;
      const lin = PE_MATLIB.lin, base = lin(m.color), ab = lin(m.absorb || '#ffffff').map(v => Math.pow(Math.max(v, 1e-4), 1 / Math.max(m.depth, .01))), soft = Math.max(0, Math.log2(1 + m.rough * m.rough * 90 + (this.env.keySoft - 1) * 1.2));
      target(T);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const v = this.lkVao || (this.lkVao = gl.createVertexArray()), P4 = [cx, cz, E, soft], one = (ch, q) => {
        use(B, { uFr: f.T[0], uBk: b.T[0], uC: c, uL: L, uRt: x, uUp: y, uAb: ab, uSp: [n, R, Math.max(m.ior, 1.001) * q, k], uCauP: P4, uCh: ch.map((w, i) => w * base[i]) });
        gl.bindVertexArray(v);
        gl.drawArrays(gl.POINTS, 0, n * n);
      };
      if (m.disp > 0)
        [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((ch, i) => one(ch, 1 + (i - 1) * .014 * m.disp));
      else
        one([1, 1, 1], 1);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      T.mips();
      this.lkCK = key;
      return this.lkCP = { T, p: P4, k: m.trans * (1 - m.metal) };
    },
    /* ---------- the floor ---------- */
    drawFloor(cam, L, C, m, bgMode, blur) {
      const P = state[this.id].fx, E = this.env;
      if (E.none)
        return;
      const f = [P.lkFloor !== false, P.lkShadow !== false, P.lkAo !== false && !this.noAo, !!this.lkC, !!this.lkM, P.lkGlint > 0, !!this.gcOn, P.spUnder !== false], any = f.slice(0, 5).some(Boolean);
      const names = ['LF_GROUND', 'LF_SOFT', 'LF_AO', 'LF_CAUS', 'LF_MIR', 'LF_GLINT', 'LF_GC', 'LF_NEAR'], G = PE_MAT_GLSL;
      const X = any && this.lkProg('floor' + E.kind + f.map(v => v ? 1 : 0).join(''), () => G.look.floorFs.replace('const int uKind=0;', `const int uKind=${E.kind};\n` + names.map((n, i) => `#define ${n} ${f[i]}\n`).join('')), G.floorVs);
      if (!X)
        return was.drawFloor.call(this, cam, L, C, m, bgMode, blur);
      const F = this.F, R = cam.r * 1.25, ang = .035 * Math.min(E.keySoft, 5) ** .8 * P.shadowSoft, ao = f[2] ? this.aoFor(this.mesh.geo) : null, q = this.lkC, a = this.spinA;
      if (!this.lkSmp) {
        const s = this.lkSmp = gl.createSampler();
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.NONE]])
          gl.samplerParameteri(s, k, v);
      }
      const D = this.lkDst || { w: canvas.width, h: canvas.height };
      use(X, { uVP: cam.VP, uEye: cam.eye, uObj: [cam.c[0], cam.c[1], cam.c[2], cam.r], uSize: 30, uFloorC: E.floor, uFloorP: [E.fade || 22, blur, .6, q ? 1 : 1 - .7 * m.trans * (1 - m.metal)], uBgMode: { i: bgMode }, uBgC: C.bgC, ...L.U,
        uShM: C.shM, uShP: C.shP, uFast: F.uFast, uFast2: F.uFast2, uGlowC: this.glowOf(m), uShK: [Math.min(.14, 2.6 * ang / (2 * R)), 13.5 * ang / (2 * R), 0, 0], uAoT: ao || this.white, uAoR: [Math.cos(a), Math.sin(a)], uAoE: ao ? ao.E : 1,
        uMir: this.lkM || this.white, uMirP: [1 / D.w, 1 / D.h, this.lkM ? this.lkM.h / (2 * Math.tan(P.fov * Math.PI / 360) * P.camDist) * .55 : 0, 0], uCau: q ? q.T : this.white, uCauP: q ? q.p : Z, uCauC: [0, 0, 0, q ? q.k : 0], uLkD: [0, 0, E.kind === 11 ? .006 : .004, 0], ...(this.gcOn ? { uG0: this.gc.T[0], uG1: this.gc.T[1] } : null) });
      this.bindLight(X);
      if (X.u.uShD != null) {
        gl.activeTexture(gl.TEXTURE0 + 12);
        gl.bindTexture(gl.TEXTURE_2D, this.sh.tex);
        gl.bindSampler(12, this.lkSmp);
        gl.uniform1i(X.u.uShD, 12);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.bindVertexArray(this.quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindSampler(12, null);
      gl.activeTexture(gl.TEXTURE0 + 12);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
    },
    /* ---------- the shape, then its fuzz ---------- */
    drawShape(mesh, m, MU, cam, L, dst, o) {
      if (o.main)
        this.lkDst = { w: dst.w, h: dst.h };
      const lay = was.drawShape.call(this, mesh, m, MU, cam, L, dst, o), P = state[this.id].fx, fz = o.main && !this.inThumb ? this.lookU(m).fuzz : null;
      if (!fz || !(P.lkFuzz > 0))
        return lay;
      const T = o.tex, pat = T ? 0 : (PE_MAT_PATTERNS[m.pattern] || PE_MAT_PATTERNS.none).id, G = PE_MAT_GLSL.look;
      const X = this.lkProg('fuzz' + pat + (T ? 't' : ''), () => G.shellFs.replace('uniform int uPat;', `const int uPat=${pat};`).replace('uniform int uTexOn;', `const int uTexOn=${T ? 1 : 0};`), G.shellVs);
      if (!X)
        return lay;
      const TU = T ? this.texU(o.S, T) : null, F = this.F, n = Math.ceil(fz[2] * (this.qNow >= 2 ? .5 : 1) * (pat && pat !== 12 ? .6 : 1)); /* striped and spotted coats cost more a hair */
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      if (mesh.geo.twoSided)
        gl.disable(gl.CULL_FACE);
      else {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
      }
      use(X, { ...L.U, uVP: cam.VP, uM: o.M, uEye: cam.eye, uFz: [fz[0] * P.lkFuzz, n, fz[1], fz[3]], uMap: lay.uMap, uPatR: lay.uPatR, uPatP: MU.uPatP, uPatF: MU.uPatF, uSurf2: MU.uSurf2, uBase: MU.uBase, uBase2: MU.uBase2, uSheen: MU.uSheen, uFast: F.uFast,
        uTAlb: T ? T.alb : this.white, uTint: TU ? TU.uTint : [1, 1, 1] });
      this.bindLight(X);
      if (o.msaa)
        gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      /* the shells are drawn on a coarser copy of the shape: they are many, and hairs hide it */
      const id = mesh.geo.id;
      if (!this.lkShell || this.lkShell.geo.id !== id) {
        if (this.lkShell)
          this.lkShell.dispose();
        this.lkShell = PE_SHAPES.upload(gl, PE_SHAPES.make(id, 1, P.lkEdge !== false));
      }
      gl.bindVertexArray(this.lkShell.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, this.lkShell.count, this.lkShell.type, 0, n);
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      return lay;
    },
    /* the finished scene into the effect's target, with noise of about half a step of the screen's 256 levels, so a smooth sky has no bands. The noise
       stands still: a still picture stays still */
    finalBlit(P, rt, out) {
      if (P.lkDither === false)
        return pass(PP.blit, { uSrc: rt.T[0] }, out);
      if (!this.lkDi)
        this.lkDi = frag(`uniform sampler2D uSrc; float h1(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
          void main(){ vec4 c=texture(uSrc,vUv); vec2 p=gl_FragCoord.xy; vec3 n=vec3(h1(p),h1(p+vec2(5.6,47.3)),h1(p+vec2(31.4,13.7)))-.5; o=vec4(max(c.rgb+n*.0095*pow(max(c.rgb,vec3(1e-4)),vec3(.545)),0.),c.a); }`);
      pass(this.lkDi, { uSrc: rt.T[0] }, out);
    },
    dispose() {
      was.dispose.call(this);
      for (const k of ['lkMT', 'lkCT', 'lkFr', 'lkBk', 'lkShell']) {
        if (this[k])
          this[k].dispose();
        this[k] = null;
      }
      this.lkM = this.lkC = this.lkCP = this.lkCK = null;
    }
  });
}
