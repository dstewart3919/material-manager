/* =====================================================================
   Predator Engine · material manager · layers, second highlight, hair, eyes and blending (material_manager/mm_more.js): the settings behind mm_more_glsl_shared.js. v225.
   @after engine/material_manager/mm_extra.js
   top layer          a second see-through layer over any material: varnish, candy lacquer, ice, wax, frosted film. Its thickness and colour tint what lies under it
   second highlight   a wide shine under a sharp one, or the other way round (skin, hazy metal); a colour for reflections at the edges
   hair, eyes         surfaces with light sums of their own
   blend              any library material laid over any other, with its own texture, relief and shine. The shape is drawn twice while one is chosen
   All of these belong to the material: Save as mine keeps them. With none in use the picture is that of v224.
   ===================================================================== */
{
  const F0 = MaterialManagerFX, S0 = Object.getOwnPropertyDescriptor(F0, 'schema').get, was = {}, lin = PE_MATLIB.lin;
  for (const k of ['lookU', 'lookSub', 'matU', 'drawShape', 'texFor', 'build'])
    was[k] = F0[k];
  const SHADES = ['Normal', 'Hair', 'Eye', 'Thin leaf', 'Unlit'], HOW = ['Patches', 'Streaks running down', 'From the bottom up', 'Top sides', 'Speckle', 'Bands', 'Half and half'], NONE = 'None';
  const KEYS = ['layer', 'layColor', 'layThick', 'layRough', 'layMilk', 'layUneven', 'lob2', 'lobRough', 'edge', 'shade', 'mixWith', 'mixHow', 'mixAmt', 'mixSize', 'mixSoft'];
  F0.KEYS = [...F0.KEYS, ...KEYS];
  Object.defineProperty(F0, 'schema', { configurable: true, enumerable: true, get() {
      const S = S0.call(this);
      if (S['Top layer'])
        return S;
      const out = {}, add = {
        'Top layer': {
          layer: { v: 0, min: 0, max: 1, step: .01, label: 'Layer on top (how much is covered)', norand: 1, title: 'Varnish, lacquer, ice, wax. 0: none, 1: all over.' },
          layColor: { type: 'color', v: '#d08030', label: 'Layer colour' }, layThick: { v: .6, min: .02, max: 3, step: .02, label: 'Layer thickness', norand: 1 },
          layRough: { v: .05, min: 0, max: 1, step: .01, label: 'Layer roughness', norand: 1, title: 'A rough layer also blurs what is under it.' }, layMilk: { v: 0, min: 0, max: 1, step: .01, label: 'Milkiness', norand: 1 },
          layUneven: { v: .3, min: 0, max: 1, step: .01, label: 'Uneven thickness', norand: 1 }
        },
        'Blend with another': {
          mixWith: { v: NONE, options: [NONE, ...PE_MATLIB.list.map(m => m.name)], label: 'Second material', norand: 1, title: 'Laid over this one with its own texture, relief and shine. The shape is then drawn twice.' },
          mixHow: { v: HOW[0], options: HOW, label: 'Where', norand: 1 }, mixAmt: { v: .5, min: 0, max: 1, step: .01, label: 'How much of it', norand: 1 },
          mixSize: { v: 1, min: .2, max: 5, step: .05, label: 'Size (higher = finer)', norand: 1 }, mixSoft: { v: .15, min: 0, max: 1, step: .01, label: 'Soft edge', norand: 1 }
        }
      };
      Object.assign(S.Surface, {
        lob2: { v: 0, min: 0, max: 1, step: .01, label: 'Second highlight', norand: 1, title: 'A second shine with a roughness of its own.' }, lobRough: { v: .5, min: 0, max: 1, step: .01, label: 'Second highlight: roughness', norand: 1 },
        edge: { type: 'color', v: '#ffffff', label: 'Reflection colour at the edges' }, shade: { v: SHADES[0], options: SHADES, label: 'Kind of surface', norand: 1, title: 'Hair, eyes and thin leaves have light sums of their own; Unlit shows the plain colour. For an eye, Pattern amount is the pupil and Pattern variant 1 makes it a slit.' }
      });
      for (const k in S) {
        out[k] = S[k];
        if (k === 'Pattern')
          Object.assign(out, add);
      }
      this._schema = out;
      return out;
    } });
  Object.assign(F0, {
    /* the numbers for the shader. The kinds above belong to the material, so the small pictures in the library show them too */
    moreU(m) {
      const c = lin(m.layColor || '#ffffff'), e = lin(m.edge || '#ffffff'), P = state[this.id].fx, mix = this.mixing ? [1 + Math.max(0, HOW.indexOf(P.mixHow)), P.mixAmt, P.mixSize, P.mixSoft] : [0, 0, 1, 0];
      return { uLay: [m.layer || 0, m.layThick ?? .6, m.layRough ?? .05, m.layUneven ?? .3], uLayC: [c[0], c[1], c[2], m.layMilk || 0], uLob: [m.lob2 || 0, m.lobRough ?? .5, Math.max(0, SHADES.indexOf(m.shade)) || (m.shade && m.shade !== 'Normal' ? 5 : 0), this.mesh && ['torus', 'knot'].includes(this.mesh.geo.id) ? 1 : 0],
        uEdge: [e[0], e[1], e[2], /^#f{3,6}$/i.test(m.edge || '#ffffff') ? 0 : 1], uMix: mix };
    },
    lookU(m) {
      const K = was.lookU.call(this, m);
      if (!K.mOn) {
        const U = this.moreU(m);
        K.mOn = [U.uLay[0] > 0, U.uLob[0] > 0, U.uLob[2] > 0, U.uEdge[3] > 0, U.uMix[0] > 0];
        K.key += K.mOn.map(v => v ? 1 : 0).join('');
      }
      return K;
    },
    lookSub(m, sub) {
      was.lookSub.call(this, m, sub);
      const K = this.lookU(m);
      MM_MORE_GLSL.flags.forEach(([f, u], i) => sub(`#define ${f} (${u}>0.)`, `#define ${f} ${K.mOn[i]}`));
    },
    matU(m, t) {
      return Object.assign(was.matU.call(this, m, t), this.moreU(m));
    },
    /* a preset, a shared link or a saved scene arrives as a new set of settings, and the material's own numbers are then filled in: its blend is put back */
    build(P) {
      const keep = this.lastP !== undefined && P !== this.lastP && P.mixWith && P.mixWith !== NONE ? ['mixWith', 'mixHow', 'mixAmt', 'mixSize', 'mixSoft'].map(k => [k, P[k]]) : null;
      was.build.call(this, P);
      if (keep) {
        for (const [k, v] of keep)
          if (v !== undefined)
            P[k] = v;
        this.sigP = 1;
      }
    },
    /* ---------- the second material ---------- */
    /* its settings: the page's own, with the second material's numbers in place of the first one's. Kept until something changes */
    mixP(P) {
      const n = P.mixWith;
      if (!n || n === NONE || !(P.mixAmt > 0) || this.inThumb)
        return null;
      const rec = this.record(n);
      if (!rec)
        return null;
      if (!this.mxP || this.mxP.of !== P || this.mxP.n !== n) {
        const Q = Object.create(P);
        this.fill(Q, n);
        for (const k of ['mixWith', 'mixHow', 'mixAmt', 'mixSize', 'mixSoft'])
          delete Q[k];
        this.mxP = { of: P, n, Q, rec };
      }
      return this.mxP;
    },
    /* does f with the second material in the first one's place; what belongs to the first (its texture's state) is put back afterwards */
    asMix(X, f) {
      const St = state[this.id], P = St.fx, k0 = this.autoKey, r0 = this.autoRes, s0 = this.shown2, A = this.mxA || [];
      St.fx = X.Q;
      this.mixing = true;
      this.autoKey = A[0];
      this.autoRes = A[1];
      try {
        return f();
      }
      finally {
        this.mxA = [this.autoKey, this.autoRes];
        this.autoKey = k0;
        this.autoRes = r0;
        this.shown2 = s0;
        this.mixing = false;
        St.fx = P;
      }
    },
    texFor(P, viewH) {
      const T = was.texFor.call(this, P, viewH), X = this.mixing || P !== state[this.id].fx ? null : this.mixP(P);
      if (X) {
        const t2 = this.asMix(X, () => was.texFor.call(this, X.Q, viewH));
        if (t2 !== this.mxT) {
          this.mxT = t2;
          this.sigP = 1;
        }
        /* a second material that moves by itself keeps the picture alive */
        if (this.mxMove)
          this.sigP = 1;
      }
      else
        this.mxMove = 0;
      return T;
    },
    drawShape(mesh, m, MU, cam, L, dst, o) {
      const lay = was.drawShape.call(this, mesh, m, MU, cam, L, dst, o), P = state[this.id].fx, X = this.mixing || o.out || o.S !== P ? null : this.mixP(P);
      if (!X)
        return lay;
      const fit1 = this.fitNow;
      this.asMix(X, () => {
        const Q = X.Q, k = this.sigV ? this.cF : null;
        /* worked out again when the first material's numbers are: they share the clock and the finish */
        if (this.mxC !== k || !this.mxM || this.mxM.n !== X.n) {
          this.mxC = k;
          const m2 = this.current(Q, X.n);
          this.mxM = { n: X.n, m: m2, MU: this.matU(m2, MU.uPatP[3]) };
        }
        const m2 = this.mxM.m, U2 = this.mxM.MU, T = this.mxT, pid = (PE_MAT_PATTERNS[m2.pattern] || PE_MAT_PATTERNS.none).id;
        U2.uPatP[3] = MU.uPatP[3];
        this.mxMove = (!T && (pid === 19 || ((pid === 16 || pid === 30) && m2.glow > 0))) || U2.uLkC[1] > 0 ? 1 : 0;
        /* the picture's fourth channel says how much is the surface's own light (for the glow): all of the second material counts as its strongest */
        const g = m2.glow > 0 && !(U2.uEmit[3] > .5) ? Math.max(U2.uEmit[0], U2.uEmit[1], U2.uEmit[2]) : 0;
        was.drawShape.call(this, mesh, m2, U2, cam, L, dst, { ...o, tex: T, S: Q, rec: X.rec, main: 0, over: 1 + g });
      });
      this.fitNow = this.fitNow && fit1;
      return lay;
    }
  });
  Object.assign(F0.presets, {
    'Moss over old brick': { material: 'Red brick', shape: 'Square (cube)', env: 'Forest clearing', mixWith: 'Moss', mixHow: HOW[0], mixAmt: .45 },
    'Rust breaking through paint': { material: 'Car paint (metallic)', shape: 'Sphere', env: 'Overcast', mixWith: 'Weathering steel (Corten)', mixHow: HOW[1], mixAmt: .4 },
    'Two materials side by side': { material: 'Gold', shape: 'Sphere', env: 'Studio soft boxes', mixWith: 'Copper', mixHow: HOW[6], mixAmt: .5, mixSoft: 0 }
  });
}
