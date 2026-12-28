/* =====================================================================
   Predator Engine · material manager · moving, displaced, burning, glowing, clouds, cartoons, rooms, decals, patterned light (material_manager/mm_plus.js): the settings behind mm_plus_glsl_shared.js. v226.
   @after engine/material_manager/mm_more.js
   moves              the surface really moves (wind, ripples, breathing, jelly, waves, twist); its shadow and its mirror image move with it
   raised             the texture's or the pattern's height pushes the surface out, so the outline changes. Worked out once on the graphics card for a finer copy of the shape
   burnt away, heat, rim glow, close-up detail, repeats hidden, sign film, other colour on the back, decals
   kinds of surface   Cartoon (steps of light, inked outline), Cloud (light worked out through the inside of the shape), Rooms behind windows
   light through      a window, blinds, leaves, a fence or water between the key light and the scene. Belongs to the view, not to the material
   All off unless a material or a setting asks for it; the picture is then that of v225.
   ===================================================================== */
{
  const F0 = MaterialManagerFX, S0 = Object.getOwnPropertyDescriptor(F0, 'schema').get, was = {}, lin = PE_MATLIB.lin, Z = [0, 0, 0, 0];
  for (const k of ['lookU', 'lookSub', 'matU', 'drawShape', 'texFor', 'build', 'lightU', 'fast', 'current', 'texU', 'dispose'])
    was[k] = F0[k];
  for (const k of ['holeKey', 'holeShadow', 'roundFloor', 'nearBox'])
    was[k] = F0[k];
  const KINDS = ['Normal', 'Hair', 'Eye', 'Thin leaf', 'Unlit', 'Cartoon', 'Cloud', 'Rooms behind windows'];
  const MOVES = ['Still', 'Wind', 'Ripples', 'Breathing', 'Jelly', 'Waves', 'Twist'], DECALS = ['None', 'Stripes', 'Hazard belt', 'Star', 'Arrow', 'Bullet holes', 'Paint splash'], GOBOS = ['Nothing', 'Window', 'Blinds', 'Leaves', 'Fence', 'Water'];
  const MINE = ['move', 'moveAmt', 'moveSpeed', 'raise', 'dissolve', 'disColor', 'disSize', 'heat', 'rim', 'rimColor', 'micro', 'retro', 'backOn', 'backColor', 'noRepeat', 'decal', 'decColor', 'decSize', 'decWear', 'toonSteps', 'toonInk', 'roomsLit'], HAD = ['layer', 'layColor', 'layThick', 'layRough', 'layMilk', 'layUneven', 'lob2', 'lobRough', 'edge', 'shade'];
  F0.KEYS = [...F0.KEYS, ...MINE];
  const n = (v, min, max, step, label, title) => ({ v, min, max, step, label, norand: 1, ...(title ? { title } : {}) }), c = (v, label) => ({ type: 'color', v, label });
  Object.defineProperty(F0, 'schema', { configurable: true, enumerable: true, get() {
      const S = S0.call(this);
      if (S['Moves and raised'])
        return S;
      const out = {}, add = {
        'Moves and raised': {
          move: { v: MOVES[0], options: MOVES, label: 'The surface moves', norand: 1 }, moveAmt: n(.5, 0, 1.5, .01, 'How far'), moveSpeed: n(1, 0, 4, .05, 'How fast'),
          raise: n(0, 0, .4, .005, 'Raised by its texture (m)', 'Pushes the surface out by the height of its texture or pattern, so the outline changes too. Parallax is then not needed and is left out.')
        },
        'Glow and burning': {
          heat: n(0, 0, 3000, 10, 'Heat (°C)', 'Glows with the colour that temperature has: dull red from about 550.'), rim: n(0, 0, 2, .02, 'Rim glow'), rimColor: c('#40b0ff', 'Rim colour'),
          dissolve: n(0, 0, 1, .01, 'Burnt away'), disColor: c('#ff7a18', 'Colour of the burning edge'), disSize: n(1, .3, 4, .05, 'Size of the burning (higher = finer)')
        },
        'Decal and details': {
          decal: { v: DECALS[0], options: DECALS, label: 'Decal', norand: 1 }, decColor: c('#f2c21a', 'Decal colour'), decSize: n(1, .3, 2, .02, 'Decal size'), decWear: n(.15, 0, 1, .01, 'Decal wear'),
          micro: n(0, 0, 1, .01, 'Close-up detail', 'A fine grain that shows only when you come near.'), noRepeat: { v: false, label: 'Hide the texture\'s repeats', norand: 1, title: 'Lays the texture twice, shifted, in patches. For baked textures.' },
          retro: n(0, 0, 1, .01, 'Sends light back (sign film)'), backOn: { v: false, label: 'Other colour on the back', norand: 1, title: 'Seen on the plane, the cloth and shapes with holes.' }, backColor: c('#c8402a', 'Colour of the back')
        }
      };
      for (const k in S) {
        out[k] = S[k];
        if (k === 'Blend with another')
          Object.assign(out, add);
        if (S[k].keyI)
          Object.assign(S[k], { goKind: { v: GOBOS[0], options: GOBOS, label: 'Light comes through', keep: 1, norand: 1 }, goSize: { ...n(1, .3, 3, .05, 'Size of that'), keep: 1 }, goSoft: { ...n(.35, 0, 1, .01, 'Softness of that'), keep: 1 }, goMove: { v: false, label: 'It moves', keep: 1, norand: 1 } });
      }
      const Q = S.Surface;
      Q.shade.options = KINDS;
      Q.shade.title = 'Hair, eyes, leaves, cartoons and clouds have light sums of their own. Eye: Pattern amount is the pupil, variant 1 a slit. Cloud: Pattern size and amount are how fine and how dense.';
      Object.assign(Q, { toonSteps: n(3, 2, 6, 1, 'Cartoon: steps of light'), toonInk: n(.5, 0, 1.5, .05, 'Cartoon: ink line'), roomsLit: n(.55, 0, 1, .01, 'Rooms: how many have the light on') });
      this._schema = out;
      return out;
    } });
  /* the settings that change the raised shape */
  const RKEY = ['pattern', 'scale', 'amount', 'variant', 'tile', 'mapping', 'raise', 'mixWith'];
  Object.assign(F0, {
    /* a preset or a shared link arrives as a new set of settings, and the material's own numbers are then filled in: what it set for these stays */
    build(P) {
      const D = this.defs, keep = this.lastP !== undefined && P !== this.lastP ? [...MINE, ...HAD].filter(k => D[k] && P[k] !== undefined && P[k] !== D[k].v).map(k => [k, P[k]]) : [];
      was.build.call(this, P);
      for (const [k, v] of keep)
        P[k] = v;
      if (keep.length)
        this.sigP = 1;
    },
    current(P, name) {
      const m = was.current.call(this, P, name);
      /* a cloud needs to know how thick it is: the back of the shape is drawn for materials with light under the surface */
      if (m.shade === 'Cloud' && !(m.sss > 0))
        m.sss = .01;
      return m;
    },
    plusU(m) {
      const q = lin(m.disColor || '#ff7a18'), r = lin(m.rimColor || '#40b0ff'), b = lin(m.backColor || '#c8402a'), d = lin(m.decColor || '#f2c21a'), g = this.mesh && this.mesh.geo, T = m.toonSteps || 3, k = KINDS.indexOf(m.shade);
      return { uPa: [m.dissolve || 0, m.heat > 0 ? (m.heat + 273) / 1000 : 0, m.rim || 0, m.micro || 0], uPaC: [...q, m.disSize || 1], uPb: [...r, m.retro || 0], uPc: [...b, m.backOn ? 1 : 0], uTn: [T, m.toonInk ?? .5, m.roomsLit ?? .55, m.noRepeat ? 1 : 0],
        uDe: [Math.max(0, DECALS.indexOf(m.decal)), m.decSize || 1, m.decWear || 0, this.inThumb || !g ? 1 : g.centre[1]], uDeC: [...d, 0], kind: Math.max(0, k) };
    },
    lookU(m) {
      const K = was.lookU.call(this, m);
      if (!K.pOn) {
        const U = this.plusU(m);
        K.pOn = [U.uPa[0] > 0, U.uPa[1] > 0, U.uPa[2] > 0, U.uPa[3] > 0, U.uPb[3] > 0, U.uPc[3] > 0, U.uTn[3] > 0, U.uDe[0] > 0];
        K.kind = U.kind;
        K.key += K.pOn.map(v => v ? 1 : 0).join('') + 'k' + U.kind;
        /* the fuzz shells do not follow a moving surface, and make no sense on these kinds */
        if ((m.move && m.move !== MOVES[0]) || U.kind > 3 || m.dissolve > 0)
          K.fuzz = null;
      }
      return K;
    },
    lookSub(m, sub) {
      was.lookSub.call(this, m, sub);
      const K = this.lookU(m);
      MM_PLUS_GLSL.flags.forEach(([f, u], i) => sub(`#define ${f} (${u}>0.)`, `#define ${f} ${K.pOn[i]}`));
      sub('#define LK_KF (uLob.z)', `#define LK_KF ${K.kind}.`);
    },
    matU(m, t) {
      const U = Object.assign(was.matU.call(this, m, t), this.plusU(m));
      U.uLob[2] = U.kind;
      delete U.kind;
      return U;
    },
    lightU(P) {
      const L = was.lightU.call(this, P), k = Math.max(0, GOBOS.indexOf(P.goKind));
      this.goOn = k > 0 && P.goMove ? 1 : 0;
      L.U.uGo = [k, P.goSize || 1, P.goSoft ?? .35, 1.7];
      return L;
    },
    fast(P) {
      const F = was.fast.call(this, P);
      /* these can shade themselves */
      if (this.raised || P.dissolve > 0 || (P.move && P.move !== MOVES[0]))
        F.uFast2[3] = 0;
      return F;
    },
    /* a raised surface needs no parallax on top */
    texU(S, T) {
      const U = was.texU.call(this, S, T);
      if (!this.up || this.inThumb || S !== state[this.id].fx)
        return U;
      return { ...U, uTex: [0, U.uTex[1], U.uTex[2], U.uTex[3]] };
    },
    /* ---------- each frame, before the shape is drawn: is it raised, does it move ---------- */
    texFor(P, viewH) {
      const T = was.texFor.call(this, P, viewH);
      if (P !== state[this.id].fx || this.mixing)
        return T;
      this.raiseStep(P, T);
      const k = Math.max(0, MOVES.indexOf(P.move)), on = k > 0 && P.moveAmt > 0;
      this.mv = [on ? k : 0, P.moveAmt, 0, this.raised ? 1 : 0];
      if (on || this.goOn || P.shade === 'Cloud') {
        const now = this.time || 0, dt = Math.min(Math.max(now - (this.plT ?? now), 0), .1);
        this.plT = now;
        this.plA = (this.plA || 0) + dt * (P.moveSpeed ?? 1);
        this.plG = (this.plG || 1.7) + (this.goOn ? dt : 0);
        this.sigP = 1;
      }
      else
        this.plT = null;
      this.mv[2] = this.plA || 0;
      this.moving = on;
      if (this.cF && this.cF.L.U.uGo)
        this.cF.L.U.uGo[3] = this.goOn ? this.plG : 1.7;
      this.plusPad = (on ? [0, .75, .18, .3, .55, .32, .12][k] * Math.max(P.moveAmt, .2) * (this.mesh ? Math.max(this.mesh.geo.centre[1], .6) : 1) + .05 : 0) + (P.shade === 'Cartoon' ? .04 : 0);
      return T;
    },
    raiseStep(P, T) {
      const own = this.raised;
      if (this.ph && this.mesh === this.ph.mesh)
        return;
      const moves = P.move && P.move !== MOVES[0] && P.moveAmt > 0, first = this.mesh === own ? this.raisedOf : this.mesh, want = first && !(P.phys && P.phys !== 'None') && (P.raise > 0 || (moves && first.geo.tris < 5000)); /* a flat side needs corners to bend at */
      this.up = !!want && P.raise > 0;
      if (!want) {
        if (own) {
          if (this.mesh === own)
            this.mesh = this.raisedOf;
          this.raised = this.raisedOf = null;
          this.raisedK = '';
          own.dispose();
          this.plusStat = '';
        }
        return;
      }
      const base = first, key = RKEY.map(k => P[k]).join() + '|' + this.meshKey + '|' + P.material;
      if (own && this.raisedK === key && this.raisedT === T && this.raisedOf === base)
        return;
      /* while a slider is being dragged, at most five times a second; the last value always gets its turn */
      const now = performance.now();
      if (own && now - this.raisedAt < 200) {
        this.sigP = 1;
        return;
      }
      const m = this.current(P), g = this.raiseGeo(P, m, T, base.geo);
      if (!g)
        return;
      const X = PE_SHAPES.upload(gl, g), ob = gl.createBuffer(), d0 = X.dispose;
      gl.bindVertexArray(X.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, ob);
      gl.bufferData(gl.ARRAY_BUFFER, g.org, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      X.dispose = () => {
        d0();
        gl.deleteBuffer(ob);
      };
      if (own)
        own.dispose();
      Object.assign(this, { raised: X, raisedOf: base, raisedK: key, raisedT: T, raisedAt: now, mesh: X });
      this.sigP = 1;
    },
    /* a finer copy of a shape: every triangle in four, until there are enough */
    finer(g, limit) {
      let { pos, nrm, uv, tan, idx, verts } = g;
      const most = limit || (this.lowMem && this.lowMem() ? 40000 : 140000);
      while (idx.length / 3 * 4 <= most) {
        const E = new Map(), P2 = Array.from(pos), N2 = Array.from(nrm), U2 = Array.from(uv), T2 = Array.from(tan), I2 = new Uint32Array(idx.length * 4);
        const mid = (a, b) => {
          const k = a < b ? a * 1048576 + b : b * 1048576 + a;
          let v = E.get(k);
          if (v === undefined) {
            v = verts++;
            E.set(k, v);
            for (let i = 0; i < 3; i++)
              P2.push((pos[a * 3 + i] + pos[b * 3 + i]) / 2);
            const x = nrm[a * 3] + nrm[b * 3], y = nrm[a * 3 + 1] + nrm[b * 3 + 1], z = nrm[a * 3 + 2] + nrm[b * 3 + 2], l = Math.hypot(x, y, z) || 1;
            N2.push(x / l, y / l, z / l);
            U2.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2);
            for (let i = 0; i < 4; i++)
              T2.push((tan[a * 4 + i] + tan[b * 4 + i]) / 2);
          }
          return v;
        };
        for (let i = 0, o = 0; i < idx.length; i += 3) {
          const a = idx[i], b = idx[i + 1], e = idx[i + 2], x = mid(a, b), y = mid(b, e), z = mid(e, a);
          I2.set([a, x, z, x, b, y, z, y, e, x, y, z], o);
          o += 12;
        }
        pos = new Float32Array(P2);
        nrm = new Float32Array(N2);
        uv = new Float32Array(U2);
        tan = new Float32Array(T2);
        idx = I2;
      }
      return { ...g, pos, nrm, uv, tan, idx, verts, tris: idx.length / 3 };
    },
    /* the height at every corner, read back from the graphics card, and the shape pushed out by it */
    raiseGeo(P, m, T, g0) {
      if (this.finerOf !== g0) {
        this.finerG = this.finer(g0);
        this.finerOf = g0;
        this.finerW = null;
      }
      if (!(P.raise > 0))
        return { ...this.finerG, org: this.finerG.pos, wide: null };
      const g = this.finerG, W = 512, H = Math.ceil(g.verts / W), G = PE_MAT_GLSL, pat = (PE_MAT_PATTERNS[m.pattern] || PE_MAT_PATTERNS.none).id;
      if (!this.hiP)
        this.hiP = program(G.head + `uniform int uTexOn; uniform vec4 uMap,uSurf2; uniform float uLv; uniform sampler2D uTH; in vec3 vO,vNo; in vec2 vUv; out vec4 o;\n${G.noise}${G.pattern}
void main(){ float h; vec3 n=vNo, sg=vec3(n.x<0.?-1.:1.,n.y<0.?-1.:1.,n.z<0.?-1.:1.), an=abs(n), O=vO*uMap.z, w=clamp((an-(max(an.x,max(an.y,an.z))-.14))/.14,0.,1.); w/=w.x+w.y+w.z;
  vec2 a=vec2(-sg.x*O.z,O.y)+.37, b=vec2(O.x,-sg.y*O.z)+.71, c=vec2(sg.z*O.x,O.y), u=vUv*uMap.xy; bool tri=uMap.w>.5;
  if(uTexOn==1) h=tri?textureLod(uTH,a,uLv).r*w.x+textureLod(uTH,b,uLv).r*w.y+textureLod(uTH,c,uLv).r*w.z:textureLod(uTH,u,uLv).r;
  else if(uPat==0) h=.5; else if(mmFlat()){ float n3=uPatF.w>0.?mmN(vO*uPatP.x*uPatF.w):.5; h=tri?mmPat2(a,n3).h*w.x+mmPat2(b,n3).h*w.y+mmPat2(c,n3).h*w.z:mmPat2(u,n3).h; }
  else h=mmPattern(vO).h; h=clamp(h,0.,1.)*255.; o=vec4(floor(h)/255.,fract(h),0.,1.); }`, G.head + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv; uniform vec2 uWH; out vec3 vO,vNo; out vec2 vUv;
void main(){ int i=gl_VertexID, W=int(uWH.x); vO=aP; vNo=normalize(aN); vUv=aUv; gl_PointSize=1.; gl_Position=vec4((vec2(i%W,i/W)+.5)/uWH*2.-1.,0.,1.); }`);
      const fp = [gl.getParameter(gl.FRAMEBUFFER_BINDING), gl.getParameter(gl.VIEWPORT)], tx = gl.createTexture(), fb = gl.createFramebuffer(), X = PE_SHAPES.upload(gl, g), lay = this.layOf(P, this.record(P.material) || m, g, T), U = was.matU.call(this, m, 0);
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.SCISSOR_TEST);
      /* one texel of the height map for each corner's share of the surface, so nothing is missed between two corners */
      const res = T ? T.res || 512 : 0, area = g.size[0] * g.size[1] / (g.tris / 2), lv = T ? Math.max(0, Math.log2(Math.sqrt(area) * lay.uMap[0] / g.size[0] * res)) : 0;
      use(this.hiP, { uTexOn: { i: T ? 1 : 0 }, uMap: lay.uMap, uSurf2: [0, 0, 0, 0], uLv: lv, uTH: T ? T.hgt : this.white, uPat: { i: pat }, uPatP: U.uPatP, uPatF: U.uPatF, uPatR: lay.uPatR, uWH: [W, H] });
      gl.bindVertexArray(X.vao);
      gl.drawArrays(gl.POINTS, 0, g.verts);
      gl.bindVertexArray(null);
      const D = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fp[0]);
      gl.viewport(...fp[1]);
      gl.deleteFramebuffer(fb);
      gl.deleteTexture(tx);
      X.dispose();
      /* corners that lie on the same spot move together, or the shape would crack at its edges */
      const N = g.verts;
      if (!this.finerW) {
        const at = new Map(), one = new Uint32Array(N), nn = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) {
          const k = Math.round(g.pos[i * 3] * 8192) + ',' + Math.round(g.pos[i * 3 + 1] * 8192) + ',' + Math.round(g.pos[i * 3 + 2] * 8192);
          let j = at.get(k);
          if (j === undefined)
            at.set(k, j = i);
          one[i] = j;
          for (let a = 0; a < 3; a++)
            nn[j * 3 + a] += g.nrm[i * 3 + a];
        }
        for (let i = 0; i < N; i++)
          if (one[i] === i) {
            const l = Math.hypot(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]) || 1;
            for (let a = 0; a < 3; a++)
              nn[i * 3 + a] /= l;
          }
        this.finerW = { one, nn };
      }
      const { one, nn } = this.finerW, sum = new Float32Array(N), cnt = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        sum[one[i]] += (D[i * 4] + D[i * 4 + 1] / 255) / 255;
        cnt[one[i]]++;
      }
      for (let i = 0; i < N; i++)
        if (one[i] === i)
          sum[i] /= cnt[i];
      /* smoothed once with its neighbours: a drawn pattern can be finer than the corners are apart */
      const s2 = new Float32Array(N), c2 = new Float32Array(N), I = g.idx;
      for (let i = 0; i < I.length; i += 3) {
        const a = one[I[i]], b = one[I[i + 1]], e = one[I[i + 2]], s = sum[a] + sum[b] + sum[e];
        s2[a] += s;
        s2[b] += s;
        s2[e] += s;
        c2[a] += 3;
        c2[b] += 3;
        c2[e] += 3;
      }
      const pos = new Float32Array(N * 3), A = P.raise;
      let y0 = 1e9;
      for (let i = 0; i < N; i++) {
        const j = one[i], d = ((c2[j] ? s2[j] / c2[j] * .6 + sum[j] * .4 : sum[j]) - .5) * A;
        for (let a = 0; a < 3; a++)
          pos[i * 3 + a] = g.pos[i * 3 + a] + nn[j * 3 + a] * d;
        y0 = Math.min(y0, pos[i * 3 + 1]);
      }
      for (let i = 0; i < N; i++)
        pos[i * 3 + 1] -= y0;
      /* the way the raised surface faces: its own slopes where it is raised far more than the bumps already show */
      const fn = new Float32Array(N * 3), nrm = new Float32Array(N * 3);
      for (let i = 0; i < I.length; i += 3) {
        const a = I[i] * 3, b = I[i + 1] * 3, e = I[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[e] - pos[a], vy = pos[e + 1] - pos[a + 1], vz = pos[e + 2] - pos[a + 2];
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        for (const v of [one[I[i]] * 3, one[I[i + 1]] * 3, one[I[i + 2]] * 3]) {
          fn[v] += x;
          fn[v + 1] += y;
          fn[v + 2] += z;
        }
      }
      const bump = T ? (P.pomDepth || .05) * (P.tile || 1) : .03 * (m.bump || 0), k = clamp(1 - bump / Math.max(A, 1e-3), .25, 1) * (T ? .75 : .85);
      for (let i = 0; i < N; i++) {
        const j = one[i] * 3, l = Math.hypot(fn[j], fn[j + 1], fn[j + 2]) || 1, s = fn[j] * g.nrm[i * 3] + fn[j + 1] * g.nrm[i * 3 + 1] + fn[j + 2] * g.nrm[i * 3 + 2] < 0 ? -1 : 1;
        let q = 0;
        for (let a = 0; a < 3; a++) {
          nrm[i * 3 + a] = g.nrm[i * 3 + a] * (1 - k) + fn[j + a] / l * s * k;
          q += nrm[i * 3 + a] ** 2;
        }
        q = Math.sqrt(q) || 1;
        for (let a = 0; a < 3; a++)
          nrm[i * 3 + a] /= q;
      }
      return { ...g, pos, nrm, org: g.pos, wide: null, centre: g.centre, sym: false, sym0: g.sym };
    },
    /* ---------- shadows, the floor and the drawing itself ---------- */
    holeKey(P, m, MU, tex) {
      let k = was.holeKey.call(this, P, m, MU, tex);
      if (this.moving)
        k += '|mv' + this.mv[2] + '|' + this.spinA;
      if (this.raised)
        k += '|up' + this.raisedAt + '|' + this.spinA;
      if (m.dissolve > 0)
        k += '|di' + m.dissolve + '|' + m.disSize + '|' + this.spinA;
      return k;
    },
    holeShadow(P, m, MU, tex, C, M) {
      if (MU.uLkC[0] > 0)
        return was.holeShadow.call(this, P, m, MU, tex, C, M);
      let X = this.p.depth;
      if (m.dissolve > 0)
        X = this.lkProg('burn', () => PE_MAT_GLSL.head + 'in vec3 vP,vN,vO,vNo; in vec4 vT; in vec2 vUv; out vec4 o;\n' + PE_MAT_GLSL.noise + 'void main(){ if(clamp((mmF(vO*2.6*uPaC.a+5.,5)-.22)/.56,0.,1.)<uPa.x*1.08-.04) discard; o=vec4(1.); }', PE_MAT_GLSL.vs);
      if (!X)
        return false;
      use(X, { uVP: C.shM, uM: M, uMv: this.mv, uFast: Z, uPa: MU.uPa, uPaC: MU.uPaC });
      this.mesh.draw();
      return true;
    },
    roundFloor(m, MU) {
      return !this.moving && !this.raised && !this.goOn && !(m.dissolve > 0) && was.roundFloor.call(this, m, MU);
    },
    nearBox(P, C, w, h) {
      return this.goOn || this.moving ? null : was.nearBox.call(this, P, C, w, h);
    },
    drawShape(mesh, m, MU, cam, L, dst, o) {
      const scene = o.S === state[this.id].fx || this.mixing, mv = scene && !o.out && this.mv ? this.mv : Z, set = v => {
        for (const X of [this.p.back, this.p.depth])
          use(X, { uMv: v });
      }, on = mv[0] > 0 || mv[3] > 0;
      MU.uMv = mv;
      if (MU.uDeC)
        MU.uDeC[3] = o.scene ? 1 : 0;
      if (on)
        set(mv);
      const lay = was.drawShape.call(this, mesh, m, MU, cam, L, dst, o);
      if (on)
        set(Z);
      /* the ink line round a cartoon: the inside of a slightly bigger copy, which only shows past the outline */
      if (m.shade === 'Cartoon' && m.toonInk > 0 && !o.out && !o.over && !this.inThumb && !this.mixing) {
        const X = this.lkProg('ink', () => PE_MAT_GLSL.head + 'out vec4 o; void main(){ o=vec4(.012,.01,.014,1.); }', PE_MAT_GLSL.vs.replace('gl_Position=uVP*w;', 'w.xyz+=normalize(vN)*uInk; gl_Position=uVP*w;').replace('uniform vec4 uMv;', 'uniform vec4 uMv; uniform float uInk;'));
        if (X) {
          use(X, { uVP: cam.VP, uM: o.M || this.model(o.spin), uMv: mv, uInk: .026 * m.toonInk });
          gl.enable(gl.CULL_FACE);
          gl.cullFace(gl.FRONT);
          mesh.draw();
          gl.cullFace(gl.BACK);
        }
      }
      return lay;
    },
    dispose() {
      if (this.raised) {
        this.mesh = this.raisedOf;
        this.raised.dispose();
      }
      this.raised = this.raisedOf = this.finerOf = this.finerG = this.finerW = null;
      this.raisedK = '';
      if (this.hiP)
        gl.deleteProgram(this.hiP.p);
      this.hiP = null;
      return was.dispose.call(this);
    }
  });
  Object.assign(F0.presets, {
    'Cobbles that stand out': { material: 'Cobblestone', shape: 'Sphere', env: 'Overcast', raise: .16 },
    'Flag in the wind': { material: 'Denim', shape: 'Plane', env: 'Outdoor sun', move: 'Waves', moveAmt: .6 },
    'Burning away': { material: 'Oak', shape: 'Sphere', env: 'Night neon', dissolve: .45 },
    'Gold behind blinds': { material: 'Gold', shape: 'Knot', env: 'Outdoor sun', goKind: 'Blinds' }
  });
}
