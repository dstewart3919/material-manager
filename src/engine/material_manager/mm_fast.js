/* =====================================================================
   Predator Engine · material manager · going faster (material_manager/mm_fast.js): MM_FIN, MM_STORE, and the speed half of MaterialManagerFX. v220.
   @after engine/material_manager/material_manager.js
   Twenty ways the Material Manager does less work for the same picture, each one a setting in the Speed folder (on by default; off = as before v212):
   draw only when something changed · a shader fitted to the material · depth first · the shadow map only when it changes · shadow probes ·
   the backdrop last · a lighter colour buffer · noise layers by pixel size · fewer pixels while dragging · reused per-frame work ·
   cone-map jumps, cheaper self-shadow, packed maps and steps by size on screen for the relief · baked textures and library pictures kept between visits ·
   the scene paused behind the library · big textures sent over a few frames · shaders built in the background.
   MM_FIN()             the last step of a bake, the same code on a worker and on the main thread: {fin(msg), cone(h, N, K)}
     fin turns the library's arrays into the bytes the GPU takes (colour + roughness, normal + occlusion) and, for 256 px and up,
     the cone map: for every texel of a half-size map, a level no lower than anything around it, and how far a ray above that level
     can travel for each unit of height before anything could be in its way. Worked out exactly: one distance transform for each of
     32 height levels, on a grid that wraps (the textures tile).
   MM_STORE             a small key-value store in the browser (IndexedDB) for baked maps and library pictures; least recently used goes past 160 MB.
     Every call answers null where the page may not use storage.
   Cost: the cone map adds about a tenth of a second to a 512 px bake and under half a second to a 1024 px one, on the worker.
   ===================================================================== */
const MM_FIN = function () {
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, INF = 1e12, BIG = 1e30;
  /* the distance (in cells) from every cell to the nearest marked one, on a grid that wraps both ways; exact up to half the grid */
  function wrapDist(mark, M, out, W) {
    const g = W.g, f = W.f, v = W.v, z = W.z, M2 = M >> 1, n = 2 * M;
    for (let y = 0; y < M; y++) {
      const o = y * M;
      let d = INF;
      for (let i = 0; i < n; i++) {
        const x = i % M;
        d = mark[o + x] ? 0 : d + 1;
        if (i >= M)
          g[o + x] = d;
      }
      d = INF;
      for (let i = n - 1; i >= 0; i--) {
        const x = i % M;
        d = mark[o + x] ? 0 : d + 1;
        if (i < M && d < g[o + x])
          g[o + x] = d;
      }
    }
    for (let x = 0; x < M; x++) {
      for (let i = 0; i < n; i++) {
        const gg = g[((i - M2 + M) % M) * M + x];
        f[i] = gg * gg;
      }
      /* the lower envelope of one parabola per row (Felzenszwalb and Huttenlocher) */
      let k = 0;
      v[0] = 0;
      z[0] = -BIG;
      z[1] = BIG;
      for (let q = 1; q < n; q++) {
        let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) {
          k--;
          s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        }
        k++;
        v[k] = q;
        z[k] = s;
        z[k + 1] = BIG;
      }
      k = 0;
      for (let q = M2; q < M2 + M; q++) {
        while (z[k + 1] < q)
          k++;
        const dq = q - v[k];
        out[(q - M2) * M + x] = Math.sqrt(dq * dq + f[v[k]]);
      }
    }
  }
  /* h: N by N heights 0..1, rows from the top. Gives the half-size map, two bytes a texel (rows from the bottom, as the other maps are sent):
     how far a ray may go for each unit above the level (255 = S tiles), and the level itself in steps of 1/K. */
  function cone(h, N, K) {
    const M = N >> 1, S = 2, n = M * M, Hc = new Float32Array(n), k0 = new Uint8Array(n), c = new Float32Array(n).fill(1e9), mark = new Uint8Array(n), dist = new Float32Array(n);
    const W = { g: new Float64Array(n), f: new Float64Array(2 * M), v: new Int32Array(2 * M), z: new Float64Array(2 * M + 1) };
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        const a = (2 * y) * N + 2 * x;
        Hc[y * M + x] = Math.max(h[a], h[a + 1], h[a + N], h[a + N + 1]);
      }
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        let mx = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const q = Hc[((y + j + M) % M) * M + (x + i + M) % M];
            if (q > mx)
              mx = q;
          }
        k0[y * M + x] = Math.min(K, Math.max(0, Math.ceil(mx * K - 1e-6)));
      }
    for (let k = 1; k <= K; k++) {
      const lo = (k - 1) / K;
      let cnt = 0;
      for (let i = 0; i < n; i++) {
        mark[i] = Hc[i] > lo ? 1 : 0;
        cnt += mark[i];
      }
      if (!cnt)
        break;
      if (cnt === n)
        continue;
      wrapDist(mark, M, dist, W);
      /* everything in this band is at most k/K high and at least dist away: one and a half cells are taken off for where inside its cell each end is */
      for (let i = 0; i < n; i++)
        if (k0[i] < k) {
          const val = Math.max(0, dist[i] - 1.5) * K / (k - k0[i]);
          if (val < c[i])
            c[i] = val;
        }
    }
    const out = new Uint8Array(n * 2);
    for (let y = 0; y < M; y++)
      for (let x = 0; x < M; x++) {
        const s = (M - 1 - y) * M + x, d = (y * M + x) * 2;
        out[d] = Math.floor(Math.min(1, c[s] / M / S) * 255);
        out[d + 1] = k0[s];
      }
    return { cone: out, coneM: M, coneK: K, coneS: S };
  }
  /* q: {N, alb (3 floats a texel, sRGB 0..1), r, occ, nrm (4 bytes a texel), h?, cone?}. Rows are turned bottom-up for the GPU. */
  function fin(q) {
    const N = q.N, a = new Uint8Array(N * N * 4), o = new Uint8Array(N * N * 4), n = new Uint8Array(N * N * 4), avg = [0, 0, 0];
    for (let y = 0; y < N; y++) {
      const sy = N - 1 - y;
      for (let x = 0; x < N; x++) {
        const s = sy * N + x, d = (y * N + x) * 4;
        for (let ch = 0; ch < 3; ch++)
          avg[ch] += Math.pow(cl(q.alb[s * 3 + ch]), 2.2);
        a[d] = Math.round(cl(q.alb[s * 3]) * 255);
        a[d + 1] = Math.round(cl(q.alb[s * 3 + 1]) * 255);
        a[d + 2] = Math.round(cl(q.alb[s * 3 + 2]) * 255);
        o[d] = Math.round((1 - cl(q.occ[s] * 2.2)) * 255);
        o[d + 1] = Math.round(cl(q.r[s]) * 255);
        o[d + 2] = q.met ? Math.round(q.met[s] * 255) : 0;
        o[d + 3] = q.lit ? Math.round(q.lit[s] * 255) : 255;
        n[d] = q.nrm[s * 4];
        n[d + 1] = q.nrm[s * 4 + 1];
        n[d + 2] = q.nrm[s * 4 + 2];
        /* the fourth channels were unused: roughness rides with the colour, occlusion with the normal */
        a[d + 3] = o[d + 1];
        n[d + 3] = o[d];
      }
    }
    const res = { a, n, o, avg: avg.map(v => v / (N * N)) };
    if (q.cone && q.h && N >= 256)
      Object.assign(res, cone(q.h, N, 32));
    return res;
  }
  return { fin, cone };
};
const MM_STORE = {
  cap: 160e6,
  open() {
    if (!this.p)
      this.p = new Promise(res => {
        try {
          const r = indexedDB.open('fxlab-material-manager', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('kv');
          r.onsuccess = () => res(r.result);
          r.onerror = r.onblocked = () => res(null);
        }
        catch (e) {
          res(null);
        }
      });
    return this.p;
  },
  async tx(mode, fn) {
    const db = await this.open();
    if (!db)
      return null;
    return new Promise(res => {
      try {
        const q = fn(db.transaction('kv', mode).objectStore('kv'));
        q.onsuccess = () => res(q.result === undefined ? null : q.result);
        q.onerror = () => res(null);
      }
      catch (e) {
        res(null);
      }
    });
  },
  async get(key) {
    const v = await this.tx('readonly', s => s.get(key));
    if (v && this.idx && this.idx[key])
      this.idx[key][1] = Date.now();
    return v;
  },
  /* bytes: how much this entry counts towards the cap (0 = small, never dropped) */
  async put(key, val, bytes) {
    await this.tx('readwrite', s => s.put(val, key));
    if (!bytes)
      return;
    const idx = this.idx || (this.idx = (await this.tx('readonly', s => s.get('index'))) || {});
    idx[key] = [bytes, Date.now()];
    let sum = 0;
    const live = Object.keys(idx).sort((a, b) => idx[b][1] - idx[a][1]);
    for (const k of live) {
      sum += idx[k][0];
      if (sum > this.cap && k !== key) {
        delete idx[k];
        this.tx('readwrite', s => s.delete(k));
      }
    }
    this.tx('readwrite', s => s.put(idx, 'index'));
  },
  async clear() {
    this.idx = {};
    return this.tx('readwrite', s => s.clear());
  }
};
Object.assign(MaterialManagerFX, {
  /* ---------- the Speed settings, as the frame reads them (one object, filled in again each frame) ---------- */
  fast(P) {
    const F = this.F || (this.F = { uFast: [0, 0, 0, 0], uFastC: [0, 0, 1, 0], uFast2: [0, 0, 0, 0] });
    F.still = P.spStill !== false;
    F.fit = P.spFit !== false;
    F.pre = P.spPre !== false;
    F.shKeep = P.spShKeep !== false;
    F.shFast = P.spShFast !== false;
    F.bgLast = P.spBgLast !== false;
    F.lite = P.spLite === true;
    F.noise = P.spNoise !== false;
    F.move = P.spMove === '50%' ? .5 : P.spMove === 'Full' ? 1 : .75;
    F.cone = P.spCone === true;
    F.pomSh = P.spPomSh !== false;
    F.pack = P.spPack !== false;
    F.steps = P.spSteps !== false;
    F.keep = P.spKeep !== false;
    F.thumbs = P.spThumbs !== false;
    F.lib = P.spLib !== false;
    F.slow = P.spSlow !== false;
    F.reuse = P.spReuse !== false;
    F.uFast[0] = F.uFastC[0] = F.shFast ? 1 : 0;
    F.uFast[1] = F.uFastC[1] = F.pomSh ? 1 : 0;
    F.uFast[3] = F.uFastC[3] = F.noise ? 1 : 0;
    F.uFast2[0] = F.pack ? 1 : 0;
    F.uFast2[1] = F.steps ? 1 : 0;
    F.uFast2[2] = this.count ? 1 : 0;
    if (F.keep !== this.keepWas) {
      /* turning Keep off also forgets what was kept */
      if (this.keepWas === true && !F.keep)
        MM_STORE.clear();
      this.keepWas = F.keep;
    }
    return F;
  },
  held() {
    return typeof FXHost !== 'undefined' && FXHost.held();
  },
  libOpen() {
    const md = document.getElementById('mmLib');
    return !!md && !md.hidden;
  },
  /* ---------- 1: has anything that shows changed? ---------- */
  /* the settings, compared one by one with what they were (nothing is made, so nothing is thrown away) */
  pChanged(P) {
    const K = this.sigK || (this.sigK = Object.keys(this.defs)), V = this.sigV || (this.sigV = []);
    let ch = 0;
    for (let i = 0; i < K.length; i++) {
      const v = P[K[i]];
      if (V[i] !== v) {
        V[i] = v;
        ch = 1;
      }
    }
    return ch;
  },
  /* everything else a frame depends on: the finishing settings, size, the shape's turn, the clock (only for a pattern that moves), the free part of
     the view, the texture, the room, the shape, the shaders that have become ready */
  sigChanged(out, t, anim, tex, mv, TS, cam) {
    const post = state[this.id].post, K = this.sigPK || (this.sigPK = Object.keys(post)), V = this.sigPV || (this.sigPV = []);
    let ch = 0;
    for (let i = 0; i < K.length; i++) {
      const v = post[K[i]];
      if (V[i] !== v) {
        V[i] = v;
        ch = 1;
      }
    }
    const N = this.sigN || (this.sigN = []);
    ch |= this.sigSet(N, 0, out.w) | this.sigSet(N, 1, out.h) | this.sigSet(N, 2, this.spinA) | this.sigSet(N, 3, anim || post.grain > 0 ? t : 0) | this.sigSet(N, 4, mv) | this.sigSet(N, 5, this.fitGen || 0);
    ch |= this.sigSet(N, 6, tex) | this.sigSet(N, 7, this.env) | this.sigSet(N, 8, this.mesh) | this.sigSet(N, 9, TS) | this.sigSet(N, 10, cam) | this.sigSet(N, 11, out);
    return ch;
  },
  sigSet(A, i, v) {
    if (A[i] === v)
      return 0;
    A[i] = v;
    return 1;
  },
  /* the page's own finishing step is skipped with the frame: the picture already on the screen stays */
  ownPost(scene, post, t, light) {
    if (this.stillNow)
      return;
    runPost(post, t, light);
  },
  /* ---------- 19 and 2: shaders built without stopping the page, and one fitted to each material ---------- */
  progLater(fs, vs) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.bindAttribLocation(p, 1, 'aData');
    gl.linkProgram(p);
    return { p, u: null, sh, fs, vs };
  },
  /* true once it can be drawn with; false while it is still being built, or if it failed (X.bad) */
  progReady(X) {
    if (X.u)
      return true;
    if (X.bad)
      return false;
    const ext = this.kpsc;
    if (ext && !gl.getProgramParameter(X.p, ext.COMPLETION_STATUS_KHR))
      return false;
    if (!gl.getProgramParameter(X.p, gl.LINK_STATUS)) {
      X.bad = 1;
      X.err = String(gl.getProgramInfoLog(X.p) || '') + ' ' + X.sh.map(s => gl.getShaderInfoLog(s) || '').join(' ');
      return false;
    }
    const u = {}, n = gl.getProgramParameter(X.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const inf = gl.getActiveUniform(X.p, i);
      u[inf.name.replace('[0]', '')] = gl.getUniformLocation(X.p, inf.name);
    }
    X.u = u;
    X.sh.forEach(s => gl.deleteShader(s));
    return true;
  },
  /* the mode's own five shaders: started together; with Speed: Build shaders in the background off, built one after another as before */
  progs(G) {
    const P = typeof state !== 'undefined' && state[this.id] ? state[this.id].fx : {}, later = P.spBg !== false, vs0 = typeof VS !== 'undefined' ? VS : null;
    this.kpsc = gl.getExtension('KHR_parallel_shader_compile');
    const list = { mat: [G.fs, G.vs], back: [G.backFs, G.vs], depth: [G.depthFs, G.vs], floor: [G.floorFs, G.floorVs], bg: [G.bgFs, vs0] }, p = {};
    if (G.noMat)
      delete list.mat;
    for (const k in list)
      p[k] = later && list[k][1] ? this.progLater(list[k][0], list[k][1]) : list[k][1] ? program(list[k][0], list[k][1]) : program(list[k][0]);
    this.pOk = later ? 0 : 1;
    return p;
  },
  ready() {
    if (this.pOk)
      return true;
    for (const k in this.p) {
      const X = this.p[k];
      if (X.u || this.progReady(X))
        continue;
      if (!X.bad)
        return false;
      /* it failed: built again the page's own way, which reports the compiler's words */
      this.p[k] = program(X.fs, X.vs);
    }
    this.pOk = 1;
    return true;
  },
  blank(out) {
    this.stillNow = 0;
    target(out);
    gl.clearColor(.05, .05, .06, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  },
  /* the material shader with the parts this material does not use taken out at compile time: the pattern is one known number, not one of 21 tests,
     and clear coat, sheen, light under the surface, see-through, brushing, the baked maps, three-sided laying and the relief method are each either
     in or out. Same source, same maths: the picture is the same. Until a fitted one is ready the one-for-all shader draws. */
  fit(m, T, tri, o) {
    const F = this.F;
    if (!F || !F.fit || o.out)
      return null;
    const S = o.S || m, pat = T ? 0 : (PE_MAT_PATTERNS[m.pattern] || PE_MAT_PATTERNS.none).id, back = o.back && (m.trans > 0 || m.sss > 0) ? 1 : 0;
    const me = T ? Math.max(0, ['Normal map only', 'Offset', 'Steep', 'Occlusion', 'Relief'].indexOf(S.pomMethod || 'Occlusion')) : 0;
    const coat = m.coat > 0, sss = m.sss > 0, trans = m.trans > 0, sheen = m.sheen > 0, aniso = Math.abs(m.aniso) > .01, ks = this.env.keySpec > 0, grain = !!T && S.grain > 0, psh = !!T && !!S.selfShadow && me >= 2;
    const key = pat + me * 64 + 512 * ((T ? 1 : 0) + (tri ? 2 : 0) + back * 4 + (coat ? 8 : 0) + (sss ? 16 : 0) + (trans ? 32 : 0) + (sheen ? 64 : 0) + (aniso ? 128 : 0) + (ks ? 256 : 0) + (grain ? 512 : 0) + (psh ? 1024 : 0)) + '|' + this.lookKey(m);
    const C = this.fits || (this.fits = new Map()), now = performance.now();
    let V = C.get(key);
    if (!V) {
      /* where shaders cannot be built in the background, wait until the material has stayed the same for a moment, so a slider being dragged does not stutter */
      if (!this.kpsc && this.p.mat) {
        if (this.fitWant !== key) {
          this.fitWant = key;
          this.fitSince = now;
        }
        if (now - this.fitSince < 400)
          return null;
      }
      let src = PE_MAT_GLSL.fs, ok = true;
      const sub = (a, b) => {
        if (src.indexOf(a) < 0)
          ok = false;
        src = src.split(a).join(b);
      };
      sub('uniform int uPat;', `const int uPat=${pat};`);
      sub('uniform int uTexOn,uBackOn,uOut;', `const int uTexOn=${T ? 1 : 0},uBackOn=${back},uOut=0;`);
      sub('bool tri=uMap.w>.5;', `bool tri=${tri ? 'true' : 'false'};`);
      sub('int me=int(uPom.x+.5);', `const int me=${me};`);
      const off = [[coat, 'if(uCoat.x>0.){'], [sss, 'if(uSss.a>0.){'], [trans, 'if(trans>0.){'], [sheen, 'if(uSheen.r+uSheen.g+uSheen.b>0.)'], [aniso, 'if(abs(uFx.x)>.01){'], [ks, 'if(uKeySpec>0.){'],
        [grain, 'if(uWet.z>0.){'], [psh, 'if(uPom.w>0.&&uPom.x>1.5){']];
      for (const [used, text] of off)
        if (!used)
          sub(text, text.endsWith('{') ? 'if(false){' : 'if(false)');
      this.lookSub(m, sub);
      V = { X: ok ? this.progLater(src, PE_MAT_GLSL.vs) : { bad: 1, err: 'the shader text has changed' }, used: now, told: 0 };
      C.set(key, V);
      if (C.size > 14) {
        let old = null, ok2 = null;
        for (const [k, v] of C)
          if (k !== key && (!old || v.used < old.used)) {
            old = v;
            ok2 = k;
          }
        if (old.X.p)
          gl.deleteProgram(old.X.p);
        C.delete(ok2);
      }
    }
    V.used = now;
    if (!this.progReady(V.X)) {
      if (V.X.bad && !V.told) {
        V.told = 1;
        console.warn('Material Manager: a fitted shader could not be built, the one-for-all shader is used instead. ' + (V.X.err || ''));
      }
      return null;
    }
    if (!V.live) {
      V.live = 1;
      this.fitGen = (this.fitGen || 0) + 1;
    }
    return V.X;
  },
  /* ---------- 8 and 10: the buffers a frame is drawn into, one set at full size and one for while the view is being dragged ---------- */
  rtLite(w, h) {
    const tex = gl.createTexture(), fb = gl.createFramebuffer(), db = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R11F_G11F_B10F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, db);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    const dispose = () => {
      gl.deleteTexture(tex);
      gl.deleteFramebuffer(fb);
      gl.deleteRenderbuffer(db);
    };
    if (!ok) {
      dispose();
      return null;
    }
    return { fb, w, h, T: [{ tex }], dispose };
  },
  msMake(w, h, fmt) {
    try {
      const smp = gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES), n = Math.min(4, smp && smp.length ? smp[0] : 0);
      if (!n)
        return null;
      const fb = gl.createFramebuffer(), cr = gl.createRenderbuffer(), dr = gl.createRenderbuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.bindRenderbuffer(gl.RENDERBUFFER, cr);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cr);
      gl.bindRenderbuffer(gl.RENDERBUFFER, dr);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dr);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const dispose = () => {
        gl.deleteFramebuffer(fb);
        gl.deleteRenderbuffer(cr);
        gl.deleteRenderbuffer(dr);
      };
      if (!ok) {
        dispose();
        return null;
      }
      return { fb, w, h, n, dispose };
    }
    catch (e) {
      return null;
    }
  },
  tfree(S) {
    for (const k of ['rt', 'backT', 'ms'])
      if (S[k])
        S[k].dispose();
  },
  tsFree() {
    for (const k in this.ts || {})
      this.tfree(this.ts[k]);
    this.ts = {};
  },
  /* lite: red, green and blue in 32 bits (R11G11B10F) in place of 64; the back-of-shape buffer keeps its fourth channel */
  tset(name, w, h, msaa, lite) {
    const A = this.ts || (this.ts = {});
    lite = lite && !this.liteBad;
    let S = A[name];
    if (!S || S.w !== w || S.h !== h || S.lite !== lite) {
      if (S)
        this.tfree(S);
      const rt = lite ? this.rtLite(w, h) : FXR.gbuffer(w, h, [{}]);
      if (!rt) {
        this.liteBad = 1;
        A[name] = null;
        return this.tset(name, w, h, msaa, false);
      }
      S = A[name] = { w, h, lite, rt, backT: FXR.gbuffer(w, h, [{ filter: gl.NEAREST }]), ms: null, msBad: 0 };
    }
    if (msaa && !S.ms && !S.msBad) {
      S.ms = this.msMake(w, h, lite ? gl.R11F_G11F_B10F : gl.RGBA16F);
      if (!S.ms && lite) {
        this.liteBad = 1;
        return this.tset(name, w, h, msaa, false);
      }
      if (!S.ms)
        S.msBad = 1;
    }
    return S;
  },
  /* ---------- 20: where things are on the page, read when it changes and not every frame ---------- */
  layoutWatch() {
    if (this.layOn || typeof window === 'undefined')
      return;
    this.layOn = 1;
    const dirty = () => {
      this.layUntil = performance.now() + 900;
      this.wake = 2;
    };
    dirty();
    window.addEventListener('resize', dirty);
    window.addEventListener('orientationchange', dirty);
    document.addEventListener('visibilitychange', dirty);
    window.addEventListener('pageshow', dirty);
    const pn = typeof panel !== 'undefined' ? panel : null;
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(dirty);
      ro.observe(canvas);
      if (pn)
        ro.observe(pn);
    }
    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(dirty);
      if (pn)
        mo.observe(pn, { attributes: true, attributeFilter: ['class', 'style'] });
      mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    if (pn) {
      pn.addEventListener('transitionrun', dirty);
      pn.addEventListener('transitionend', dirty);
    }
  },
  layoutNow() {
    const now = performance.now(), F = this.F, C = this.layC;
    if (C && F && F.reuse && this.layOn && now > this.layUntil)
      return C;
    const open = typeof panel !== 'undefined' && !panel.classList.contains('closed'), cv = canvas.getBoundingClientRect(), pr = open ? panel.getBoundingClientRect() : null;
    const eq = (a, b) => a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
    if (C && C.open === open && C.vw === window.innerWidth && C.vh === window.innerHeight && eq(C.cv, cv) && (pr ? !!C.pr && eq(C.pr, pr) : !C.pr))
      return C;
    return this.layC = { cv, pr, open, vw: window.innerWidth, vh: window.innerHeight };
  },
  /* ---------- 11, 13, 15, 18: the end of a bake ---------- */
  finL() {
    return this.finF || (this.finF = MM_FIN());
  },
  texFree(B) {
    [B.alb, B.nrm, B.orh, B.hgt, B.cone].forEach(x => x && gl.deleteTexture(x.tex));
  },
  /* the library's arrays as bytes for the GPU, with the cone map: on a worker (the arrays are handed over, not copied), or here with the same result */
  async finish(N, M, main, cone) {
    const msg = { type: 'mmFin', N, alb: M.alb, r: M.r, occ: M.occ, nrm: M.nrm, met: M.met, lit: M.lit, h: cone ? M.h : null, cone: !!cone };
    let R = null;
    if (!main && this.wk && !this.noWorker)
      try {
        const bufs = [...new Set([M.alb, M.r, M.occ, M.nrm, M.met, M.lit, cone ? M.h : null].filter(a => a && a.buffer instanceof ArrayBuffer).map(a => a.buffer))];
        R = await this.ptgCall(this.wk.list[0], msg, bufs);
      }
      catch (e) {
        R = null;
      }
    if (!R || !R.a) {
      if (!msg.alb.length)
        throw new Error('the maps were lost on the way to the worker');
      R = this.finL().fin(msg);
    }
    R.mips = M.mips;
    return R;
  },
  texRaw(n, internal, format, data, levels) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (levels)
      levels.forEach((lv, k) => gl.texImage2D(gl.TEXTURE_2D, k, internal, Math.max(1, n >> k), Math.max(1, n >> k), 0, format, gl.HALF_FLOAT, lv));
    else
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, n, n, 0, format, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, levels ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return { tex: t };
  },
  /* occlusion and roughness as their own texture again (kept maps do not store it twice) */
  orhOf(N, K) {
    const o = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) {
      o[i * 4] = K.n[i * 4 + 3];
      o[i * 4 + 1] = K.a[i * 4 + 3];
      o[i * 4 + 3] = 255;
    }
    return o;
  },
  /* the textures of a set: height (with its levels), colour, normal, occlusion + roughness, and the cone map where there is one */
  sendPart(N, K, B, i) {
    if (i === 0)
      B.hgt = this.texRaw(N, gl.R16F, gl.RED, null, K.mips);
    else if (i === 1)
      B.alb = this.tex8(N, K.a, true, true);
    else if (i === 2)
      B.nrm = this.tex8(N, K.n, false, true);
    else {
      B.orh = this.tex8(N, K.o || this.orhOf(N, K), false, true);
      if (K.cone) {
        B.cone = this.texRaw(K.coneM, gl.RG8, gl.RG, K.cone, null);
        B.coneU = [K.coneS, 1 / K.coneK, 1.5 / N, 0];
      }
    }
  },
  sendNow(N, K) {
    const B = { avg: K.avg };
    for (let i = 0; i < 4; i++)
      this.sendPart(N, K, B, i);
    return B;
  },
  /* one texture a frame, so a 1024 px set does not make one long frame */
  async sendSlow(N, K) {
    const B = { avg: K.avg };
    for (let i = 0; i < 4; i++) {
      this.sendPart(N, K, B, i);
      if (i < 3)
        await new Promise(r => requestAnimationFrame(r));
    }
    return B;
  },
  storeVer() {
    return this.sVer || (this.sVer = 'v212.' + (typeof PTG_MAKE !== 'undefined' ? PTG_MAKE.toString().length + PTG_RIG.toString().length : 0));
  },
  /* ---------- 16: the library's small pictures, kept between visits and made only for the cards in view ---------- */
  thumbSig(name) {
    const s = JSON.stringify(this.record(name) || {});
    let h = 5381;
    for (let i = 0; i < s.length; i++)
      h = (h * 33 ^ s.charCodeAt(i)) >>> 0;
    return h;
  },
  thumbKey() {
    return 'thumbs|' + this.storeVer() + '|' + (this.env ? this.env.name : '');
  },
  async thumbLoad() {
    const P = state[this.id].fx, key = this.thumbKey();
    if (P.spThumbs === false || !this.env)
      return;
    const got = await MM_STORE.get(key);
    if (!got || key !== this.thumbKey())
      return;
    let n = 0;
    for (const name in got)
      if (!this.thumbs.has(name) && this.record(name) && got[name][0] === this.thumbSig(name)) {
        this.thumbs.set(name, got[name][1]);
        n++;
      }
    if (n)
      this.thumbShow();
  },
  /* pictures that have just become known go into an open library, and out of what is still to make */
  thumbShow() {
    const md = document.getElementById('mmLib');
    if (!md || md.hidden)
      return;
    md.querySelectorAll('[data-m]').forEach(b => {
      const u = this.thumbs.get(b.dataset.m), sw = b.querySelector('.sw');
      if (u && sw && !sw.firstChild)
        sw.innerHTML = `<img src="${u}" alt="">`;
    });
    this.thumbQ = this.thumbQ.filter(n => !this.thumbs.has(n));
    this.thumbTQ = this.thumbTQ.filter(n => !this.thumbs.has(n));
  },
  thumbSave() {
    if (!this.F || !this.F.thumbs)
      return;
    clearTimeout(this.thumbSaveT);
    const key = this.thumbKey();
    this.thumbSaveT = setTimeout(() => {
      const o = {};
      this.thumbs.forEach((u, n) => {
        o[n] = [this.thumbSig(n), u];
      });
      if (key === this.thumbKey())
        MM_STORE.put(key, o, 0);
    }, 1500);
  },
  /* which small pictures are still to make (not ones already made, being baked, or baked and waiting to be drawn) */
  thumbQueue(names) {
    const skip = new Set((this.thumbR || []).map(r => r[0]));
    if (this.thumbDoing)
      skip.add(this.thumbDoing);
    const todo = names.filter(n => !this.thumbs.has(n));
    this.thumbQ = todo.filter(n => !this.autoTex(this.record(n)));
    this.thumbTQ = todo.filter(n => this.autoTex(this.record(n)) && !skip.has(n));
    this.thumbBakes();
  },
  /* the library was opened on these cards: with Speed on, only the ones on screen are queued, and the rest as they are scrolled to */
  thumbWatch(md, names) {
    if (this.thumbIO) {
      this.thumbIO.disconnect();
      this.thumbIO = null;
    }
    const P = state[this.id].fx;
    if (P.spThumbs === false || typeof IntersectionObserver === 'undefined')
      return this.thumbQueue(names);
    const want = new Set();
    this.thumbIO = new IntersectionObserver(es => {
      for (const e of es) {
        if (e.isIntersecting)
          want.add(e.target.dataset.m);
        else
          want.delete(e.target.dataset.m);
      }
      this.thumbQueue([...want]);
    }, { rootMargin: '120px' });
    md.querySelectorAll('[data-m]').forEach(b => {
      if (!this.thumbs.has(b.dataset.m))
        this.thumbIO.observe(b);
    });
  }
});
