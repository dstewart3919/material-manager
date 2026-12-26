/* =====================================================================
   MATKIT: the Material Manager's materials for other apps, under one name (PE_MATKIT; MatKit in split/matkit.js). v222.   @after engine/assets/pe_matbake_shared.js
   Puts the library (PE_MATLIB), the building facts (PE_MATINFO) and the baker (PE_MATBAKE) together, and reads the ready-made phone textures.

   MatKit.get(id) the look · MatKit.info(id) size, inside, breaking, places · MatKit.find({place, where, style}) · MatKit.sets / set(name) / setsFor({style})
   MatKit.bake(id, o) / bakeInto(gl, id, o) see pe_matbake_shared.js · MatKit.damages
   const pack = await MatKit.openPack('pack/')   the folder of small ready-made textures: pack.has(id), pack.ids, pack.info
   await pack.into(gl, id, {damage, amount, srgb}) -> the same as bakeInto, damage included, with nothing to generate: about 1.3 MB a material
   await pack.images(id) -> {color, nr, hm} as ImageBitmaps (nr: normal x, normal y, roughness; hm: height, occlusion, metal)
   ===================================================================== */
const PE_MATKIT = (() => {
  /* the pack's two number pictures as the baker's working textures: height, roughness, metal; normal and occlusion */
  const VS = '#version 300 es\nvoid main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }';
  const FS = `#version 300 es
precision highp float; uniform sampler2D uA,uB; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec3 a=texelFetch(uA,p,0).rgb,b=texelFetch(uB,p,0).rgb; vec2 n=a.xy*2.-1.; o0=vec4(b.r,b.r,a.b,b.b); o1=vec4(a.xy,sqrt(max(1.-dot(n,n),.02))*.5+.5,b.g); }`;
  const progs = new WeakMap();
  const prog = gl => {
    if (progs.has(gl) && gl.isProgram(progs.get(gl).p))
      return progs.get(gl);
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      gl.attachShader(p, o);
      gl.deleteShader(o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error('MatKit: ' + gl.getProgramInfoLog(p));
    const X = { p, a: gl.getUniformLocation(p, 'uA'), b: gl.getUniformLocation(p, 'uB'), vao: gl.createVertexArray() };
    progs.set(gl, X);
    return X;
  };
  const openPack = async (base = 'pack/', get = u => fetch(u)) => {
    const ask = async (u) => {
      const r = await get(u);
      if (r.ok === false)
        throw new Error('MatKit: ' + u + ' ' + r.status);
      return r;
    };
    base = base.replace(/\/?$/, '/');
    const info = await (await ask(base + 'pack.json')).json(), M = info.materials;
    /* the pictures are stored the right way up; a texture's first row is the bottom one */
    const bmp = async (u) => createImageBitmap(await (await ask(u)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const P = { info, ids: Object.keys(M), has: id => id in M,
      async images(id) {
        if (!M[id])
          throw new Error('MatKit: the pack has no ' + id);
        const [color, nr, hm] = await Promise.all(['c', 'n', 'h'].map(k => bmp(base + id + '.' + k + '.jpg')));
        return { color, nr, hm };
      },
      async into(gl, id, o = {}) {
        const S = await P.images(id), N = S.color.width, back = PE_MATBAKE.keep(gl), X = prog(gl);
        try {
          const up = bmp => {
            const t = PE_MATBAKE.texOf(gl, N);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
            return t;
          };
          const c = up(S.color), n = up(S.nr), h = up(S.hm), a = PE_MATBAKE.texOf(gl, N), b = PE_MATBAKE.texOf(gl, N);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, h);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, n);
          gl.useProgram(X.p);
          gl.uniform1i(X.a, 0);
          gl.uniform1i(X.b, 1);
          gl.deleteFramebuffer(PE_MATBAKE.draw(gl, X, N, [a, b]));
          gl.deleteTexture(n);
          gl.deleteTexture(h);
          return { ...PE_MATBAKE.finishInto(gl, id, [c, a, b], N, o), from: 'pack' };
        }
        finally {
          for (const k in S)
            S[k].close();
          back();
        }
      } };
    return P;
  };
  /* the parts are looked up when used, so it does not matter which of these files a build puts first */
  const K = { version: 222, openPack };
  for (const [k, f] of Object.entries({ lib: () => PE_MATLIB, facts: () => PE_MATINFO, baker: () => PE_MATBAKE, list: () => PE_MATLIB.list, insides: () => PE_MATINFO.insides, STYLES: () => PE_MATINFO.STYLES, PLACES: () => PE_MATINFO.PLACES, sets: () => PE_MATINFO.sets, damages: () => PE_MATBAKE.damages }))
    Object.defineProperty(K, k, { enumerable: true, get: f });
  for (const [k, f] of Object.entries({ get: id => PE_MATLIB.get(id), info: id => PE_MATINFO.get(id), find: q => PE_MATINFO.find(q), set: n => PE_MATINFO.set(n), setsFor: q => PE_MATINFO.setsFor(q), bake: (...a) => PE_MATBAKE.bake(...a), bakeInto: (...a) => PE_MATBAKE.bakeInto(...a), picture: (...a) => PE_MATBAKE.picture(...a), free: () => PE_MATBAKE.free() }))
    K[k] = f;
  return K;
})();
