/* =====================================================================
   Predator Engine · material manager · extras (material_manager/mm_extra.js): the settings behind mm_extra_glsl_shared.js. v224.
   @after engine/material_manager/mm_build.js
   patchy rainbow    opal, pearl, shells, oil and beetles have a film of uneven thickness, so their colours come in patches
   travelling light  the lines of force fields, grids, signs, veins and threads carry a moving pulse (part of "Glow moves")
   on top            snow, moss or dust on the sides that face up, on any material
   check views       plain clay, surface direction, and test squares that show a mirrored, turned or stretched texture
   All of them off gives the picture of v223.
   ===================================================================== */
{
  const F0 = MaterialManagerFX, S0 = Object.getOwnPropertyDescriptor(F0, 'schema').get, wasLook = F0.lookU, wasMat = F0.matU, wasSub = F0.lookSub;
  const VIEWS = ['Finished', 'Plain clay', 'Surface direction', 'Texture squares'], TOPS = ['Nothing', 'Snow', 'Moss', 'Dust'], Z = [0, 0, 0, 0];
  Object.defineProperty(F0, 'schema', { configurable: true, enumerable: true, get() {
      const S = S0.call(this);
      if (S.Finish && !S.Finish.lkTop)
        Object.assign(S.Finish, {
          lkTop: { v: TOPS[0], options: TOPS, label: 'Lying on top', keep: 1, norand: 1, title: 'Covers only the sides that face up.' },
          lkTopAmt: { v: .5, min: 0, max: 1, step: .05, label: 'How much of it', keep: 1, norand: 1 },
          lkPatch: { v: .7, min: 0, max: .95, step: .05, label: 'Patchy rainbow', keep: 1, norand: 1, title: 'Opal, pearl, shells, oil and beetles. 0: one even film.' },
          lkPulse: { v: true, label: 'Light travels along lines', keep: 1, norand: 1, title: 'Force fields, grids, signs, veins and threads. Needs "Glow moves".' },
          lkView: { v: VIEWS[0], options: VIEWS, label: 'Check view', norand: 1, title: 'Plain clay, surface direction, or squares with a letter F that show a mirrored or stretched texture.' }
        });
      return S;
    } });
  Object.assign(F0, {
    lookU(m) {
      const K = wasLook.call(this, m);
      if (K.uLkE)
        return K;
      const P = state[this.id].fx, src = this.record(P.material) || {}, nm = src.name || '', E = K.uLkE = [0, 0, 0, 0];
      if (P.lkPatch > 0 && m.film > 0)
        E[0] = /opal/i.test(nm) ? 1 + P.lkPatch : /pearl|abalone|oil slick|beetle|crude/i.test(nm) ? 2 + P.lkPatch : 0;
      E[2] = Math.max(0, TOPS.indexOf(P.lkTop));
      if (!(P.lkTopAmt > 0))
        E[2] = 0;
      E[3] = P.lkTopAmt;
      K.uLkD[3] = Math.max(0, VIEWS.indexOf(P.lkView));
      if (P.lkFlow !== false && P.lkPulse !== false && m.glow > 0) {
        const k = /fibre-optic/i.test(nm) ? 7 : /sign band/i.test(nm) ? 5 : /veins|mycelium/i.test(nm) && !/obsidian/i.test(nm) ? 6 : /force field|holographic grid|rune stone/i.test(nm) ? 4 : 0;
        if (k) {
          K.uLkC[1] = k;
          K.on[9] = true;
        }
      }
      if (K.uLkD[3])
        K.fuzz = null;
      K.xOn = [E[0] > 0, E[2] > 0, K.uLkD[3] > 0];
      K.key = [...K.on, ...K.xOn].map(v => v ? 1 : 0).join('');
      return K;
    },
    lookSub(m, sub) {
      wasSub.call(this, m, sub);
      const K = this.lookU(m);
      MM_EXTRA_GLSL.flags.forEach(([f, u], i) => sub(`#define ${f} (${u}>0.)`, `#define ${f} ${K.xOn[i]}`));
    },
    matU(m, t) {
      const U = wasMat.call(this, m, t);
      U.uLkE = this.inThumb ? Z : this.lookU(m).uLkE;
      return U;
    }
  });
}
