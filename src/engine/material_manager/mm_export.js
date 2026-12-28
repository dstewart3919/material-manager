/* =====================================================================
   Predator Engine · material manager · export (material_manager/mm_export.js): a material on its shape, for other 3D programs. v218.
   @after engine/material_manager/mm_tools.js
   Makes a .zip in the browser, with nothing sent anywhere:
   model.glb             the shape with the material on it (glTF 2.0: Blender, three.js, Godot, Unreal and most others open it)
   maps/*.png            colour, normal, roughness, ambient occlusion and height for a baked texture; colour, roughness and metal for a drawn pattern
   material.json         every number, by its plain name
   three.js.txt          the same material as three.js code
   READ ME.txt           what is in it and what glTF cannot carry
   A pattern that is drawn in space has no picture of its own, so it is drawn once into the shape's unfolded surface; on a shape whose sides share texture
   coordinates the sides are laid out next to each other first (atlas).
   ===================================================================== */
{
  const F0 = MaterialManagerFX, TE = new TextEncoder();
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++)
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c;
    }
    return b => {
      let c = 0xffffffff;
      for (let i = 0; i < b.length; i++)
        c = t[(c ^ b[i]) & 255] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
  })();
  /* files: [name, bytes]. Stored, not squeezed: pictures already are */
  function zip(files) {
    const out = [], dir = [], d = new Date(), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    let at = 0;
    for (const [name, b] of files) {
      const n = TE.encode(name), c = CRC(b), h = new DataView(new ArrayBuffer(30)), g = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true);
      g.setUint32(0, 0x02014b50, true);
      g.setUint16(4, 20, true);
      for (const [v, o] of [[h, 4], [g, 6]]) {
        v.setUint16(o, 20, true);
        v.setUint16(o + 2, 0x800, true);
        v.setUint16(o + 6, tm, true);
        v.setUint16(o + 8, dt, true);
        v.setUint32(o + 10, c, true);
        v.setUint32(o + 14, b.length, true);
        v.setUint32(o + 18, b.length, true);
        v.setUint16(o + 22, n.length, true);
      }
      g.setUint32(42, at, true);
      out.push(new Uint8Array(h.buffer), n, b);
      dir.push(new Uint8Array(g.buffer), n);
      at += 30 + n.length + b.length;
    }
    const e = new DataView(new ArrayBuffer(22)), ds = dir.reduce((a, b) => a + b.length, 0);
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, files.length, true);
    e.setUint16(10, files.length, true);
    e.setUint32(12, ds, true);
    e.setUint32(16, at, true);
    return new Blob([...out, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }
  const png = async (N, px) => {
    /* written out here where the browser can squeeze a stream: its own canvas-to-file waits for an idle moment, up to a second for each picture */
    if (typeof CompressionStream !== 'undefined') {
      try {
        const row = N * 3 + 1, raw = new Uint8Array(row * N);
        for (let y = 0; y < N; y++) {
          const o = y * row, a = y * N * 4;
          /* each value is stored as its difference from the pixel to the left, which squeezes better */
          raw[o] = 1;
          for (let x = 0; x < N; x++)
            for (let c = 0; c < 3; c++)
              raw[o + 1 + x * 3 + c] = px[a + x * 4 + c] - (x ? px[a + x * 4 - 4 + c] : 0);
        }
        const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()), parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])];
        const chunk = (t, b) => {
          const q = new Uint8Array(12 + b.length), v = new DataView(q.buffer);
          v.setUint32(0, b.length);
          q.set(TE.encode(t), 4);
          q.set(b, 8);
          v.setUint32(8 + b.length, CRC(q.subarray(4, 8 + b.length)));
          parts.push(q);
        }, h = new DataView(new ArrayBuffer(13));
        h.setUint32(0, N);
        h.setUint32(4, N);
        h.setUint8(8, 8);
        h.setUint8(9, 2);
        chunk('IHDR', new Uint8Array(h.buffer));
        chunk('IDAT', z);
        chunk('IEND', new Uint8Array(0));
        return new Uint8Array(await new Blob(parts).arrayBuffer());
      }
      catch (e) { }
    }
    const c = document.createElement('canvas');
    c.width = c.height = N;
    c.getContext('2d').putImageData(new ImageData(px, N, N), 0, 0);
    return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer());
  };
  const enc = v => Math.round(Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2) * 255), b8 = v => Math.round(Math.min(1, Math.max(0, v)) * 255);
  Object.assign(F0, {
    /* the two file makers, for mm_build.js */
    zipOf: zip, pngOf: png,
    /* the maps of a baked texture, the right way up for a picture file. orm: occlusion, roughness and metal in one, as glTF wants them */
    async mapsOfTexture(P, m, rec, N) {
      const job = { id: rec.ptg, P: { ...PTG.defaults(rec.ptg), ...(rec.ptgP || {}) }, seed: P.texSeed, res: N };
      let M;
      try {
        M = await this.bakeMaps(job, this.noWorker || typeof Worker === 'undefined');
      }
      catch (e) {
        M = await this.bakeMaps(job, true);
      }
      const n = N * N, avg = [0, 0, 0];
      for (let i = 0; i < n; i++)
        for (let c = 0; c < 3; c++)
          avg[c] += Math.pow(M.alb[i * 3 + c], 2.2) / n;
      const tint = this.texU(P, { avg, res: N, cav: 0 }).uTint, met = m.ptgMetal >= 0 ? m.ptgMetal : m.metal, R = {};
      const lit = m.glow > 0 && m.emitMask, em = PE_MATLIB.lin(m.emit || '#ffffff'), ss = (a, b, x) => {
        const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      for (const k of ['colour', 'normal', 'roughness', 'occlusion', 'height', 'orm', ...(lit ? ['glow'] : [])])
        R[k] = new Uint8ClampedArray(n * 4);
      for (let i = 0; i < n; i++) {
        const o = i * 4, occ = b8(1 - Math.min(1, M.occ[i] * 2.2 * P.aoK)), ro = b8(M.r[i]), h = b8(M.h[i]);
        for (let c = 0; c < 3; c++) {
          R.colour[o + c] = enc(Math.pow(M.alb[i * 3 + c], 2.2) * tint[c]);
          R.normal[o + c] = M.nrm[o + c];
          R.roughness[o + c] = ro;
          R.occlusion[o + c] = occ;
          R.height[o + c] = h;
        }
        if (lit) {
          /* a lava texture glows where its own colour is red-hot, as in the shader */
          const q = [0, 1, 2].map(c => Math.pow(M.alb[i * 3 + c], 2.2) * tint[c]), hot = M.lit ? M.lit[i] : ss(.03, .15, q[0] - q[2] * 2);
          for (let c = 0; c < 3; c++)
            R.glow[o + c] = enc(q[c] * hot * (M.lit ? em[c] : 1));
        }
        R.orm[o] = occ;
        R.orm[o + 1] = ro;
        R.orm[o + 2] = b8(M.met ? M.met[i] : met);
        for (const k in R)
          R[k][o + 3] = 255;
      }
      return R;
    },
    /* a texture coordinate for every vertex with no two parts on top of each other */
    atlasOf(g) {
      const uv = new Float32Array(g.verts * 2), F = g.faces || [0], n = Math.ceil(Math.sqrt(F.length)), pad = .012;
      F.forEach((a, f) => {
        const b = f + 1 < F.length ? F[f + 1] : g.verts;
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let i = a; i < b; i++) {
          x0 = Math.min(x0, g.uv[i * 2]);
          x1 = Math.max(x1, g.uv[i * 2]);
          y0 = Math.min(y0, g.uv[i * 2 + 1]);
          y1 = Math.max(y1, g.uv[i * 2 + 1]);
        }
        const s = 1 / n, p = F.length > 1 ? pad : 0;
        for (let i = a; i < b; i++) {
          uv[i * 2] = (f % n) * s + p * s + (g.uv[i * 2] - x0) / (x1 - x0) * s * (1 - 2 * p);
          uv[i * 2 + 1] = Math.floor(f / n) * s + p * s + (g.uv[i * 2 + 1] - y0) / (y1 - y0) * s * (1 - 2 * p);
        }
      });
      return uv;
    },
    /* a drawn pattern, painted once into the unfolded surface */
    async mapsOfPattern(P, m, g, uv, N) {
      const G = PE_MAT_GLSL, pat = PE_MAT_PATTERNS[m.pattern], MU = this.matU(m, 0), lay = this.layOf(P, this.record(P.material), g, null), src = G.fs.slice(0, G.fs.indexOf('uniform sampler2D uTAlb'));
      const fs = src.replace('uniform int uPat;', `const int uPat=${pat.id};`) + 'uniform int uWhat; void main(){ MMPat pt=' + (pat.uv ? 'mmPat2(vUv*uMap.xy,.5)' : 'mmPattern(vO)') + `; if(uWhat==0) o=vec4(pow(clamp(mix(uBase,uBase2,pt.m)*pt.v,0.,1.),vec3(1./2.2)),1.);
        else if(uWhat==1) o=vec4(1.,clamp(mix(uSurf.y,uSurf2.x,pt.m),0.,1.),mix(uSurf.x,uSurf2.y,pt.m),1.); else o=vec4(vec3(clamp(uEmit.a<.5?1.:uEmit.a<1.5?pt.e:1.-pt.m,0.,1.)),1.); }`;
      const vs = G.vs.replace('void main(){', 'void main(){ vec2 at=aT.xy;').replace('gl_Position=uVP*w;', 'gl_Position=vec4(at*2.-1.,0.,1.);');
      const X = program(fs, vs), tan = new Float32Array(g.verts * 4);
      for (let i = 0; i < g.verts; i++) {
        tan[i * 4] = uv[i * 2];
        tan[i * 4 + 1] = uv[i * 2 + 1];
      }
      const mesh = PE_SHAPES.upload(gl, { ...g, tan }), tex = gl.createTexture(), fb = gl.createFramebuffer(), R = {};
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      for (const [k, w] of [['colour', 0], ['orm', 1], ...(m.glow > 0 && m.emitMask ? [['glow', 2]] : [])]) {
        target({ fb, w: N, h: N });
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        use(X, { ...MU, uM: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), uVP: new Float32Array(16), uMap: lay.uMap, uPatR: lay.uPatR, uFast: [0, 0, 0, 0], uFast2: [0, 0, 0, 0], uWhat: { i: w } });
        mesh.draw();
        const px = new Uint8Array(N * N * 4), q = new Uint8ClampedArray(N * N * 4);
        gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let y = 0; y < N; y++)
          q.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4);
        /* spread the edges outwards a few pixels, so that no gap shows where two parts meet */
        for (let r = 0; r < 5; r++) {
          const s = q.slice();
          for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++) {
              const i = (y * N + x) * 4;
              if (s[i + 3])
                continue;
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const X2 = x + dx, Y2 = y + dy, j = (Y2 * N + X2) * 4;
                if (X2 >= 0 && Y2 >= 0 && X2 < N && Y2 < N && s[j + 3]) {
                  q[i] = s[j];
                  q[i + 1] = s[j + 1];
                  q[i + 2] = s[j + 2];
                  q[i + 3] = 255;
                  break;
                }
              }
            }
        }
        for (let i = 3; i < q.length; i += 4)
          q[i] = 255;
        R[k] = q;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb);
      gl.deleteTexture(tex);
      gl.deleteProgram(X.p);
      mesh.dispose();
      gl.bindVertexArray(quadVAO);
      return R;
    },
    /* glTF's words for the material */
    gltfMat(m, tex) {
      const L = PE_MATLIB.lin, X = {}, r3 = c => c.map(v => +v.toFixed(5)), M = { name: m.name, pbrMetallicRoughness: { baseColorFactor: [...(tex.colour != null ? [1, 1, 1] : r3(L(m.color))), 1], metallicFactor: tex.orm != null ? 1 : m.metal, roughnessFactor: tex.orm != null ? 1 : m.rough }, extensions: X };
      if (tex.colour != null)
        M.pbrMetallicRoughness.baseColorTexture = { index: tex.colour };
      if (tex.orm != null)
        M.pbrMetallicRoughness.metallicRoughnessTexture = { index: tex.orm };
      if (tex.ao)
        M.occlusionTexture = { index: tex.orm };
      if (tex.normal != null)
        M.normalTexture = { index: tex.normal };
      X.KHR_materials_ior = { ior: m.ior };
      if (m.spec !== 1)
        X.KHR_materials_specular = { specularFactor: Math.min(1, m.spec) };
      if (m.coat > 0)
        X.KHR_materials_clearcoat = { clearcoatFactor: m.coat, clearcoatRoughnessFactor: m.coatRough };
      if (m.sheen > 0)
        X.KHR_materials_sheen = { sheenColorFactor: r3(L(m.sheenColor).map(v => v * m.sheen)), sheenRoughnessFactor: .5 };
      if (m.trans > 0) {
        X.KHR_materials_transmission = { transmissionFactor: m.trans };
        if (!m.thin)
          X.KHR_materials_volume = { thicknessFactor: 1.2, attenuationColor: r3(L(m.absorb || '#ffffff')), attenuationDistance: m.depth };
        if (m.disp > 0)
          X.KHR_materials_dispersion = { dispersion: m.disp };
      }
      if (m.film > 0)
        X.KHR_materials_iridescence = { iridescenceFactor: m.film, iridescenceIor: 1.33, iridescenceThicknessMinimum: m.filmNm, iridescenceThicknessMaximum: m.filmNm };
      if (m.aniso)
        X.KHR_materials_anisotropy = { anisotropyStrength: Math.abs(m.aniso), anisotropyRotation: m.aniso < 0 ? 1.5708 : 0 };
      if (m.glow > 0) {
        M.emissiveFactor = r3(L(m.emit));
        X.KHR_materials_emissive_strength = { emissiveStrength: m.glow };
        if (tex.glow != null) {
          M.emissiveTexture = { index: tex.glow };
          if (tex.ao) {
            M.emissiveFactor = [1, 1, 1];
            X.KHR_materials_emissive_strength.emissiveStrength = +this.hotGlow(m).toFixed(3);
          }
        }
      }
      return M;
    },
    hotGlow(m) {
      return PE_MATLIB.lin(m.emit).reduce((a, v) => a + v, 0) * .5 * m.glow * 3;
    },
    glb(g, uv, m, pics, repeat) {
      const bin = [], views = [], acc = [];
      let at = 0;
      const put = (b, tg) => {
        const p = (4 - b.length % 4) % 4;
        views.push({ buffer: 0, byteOffset: at, byteLength: b.length, ...(tg ? { target: tg } : {}) });
        bin.push(b, new Uint8Array(p));
        at += b.length + p;
        return views.length - 1;
      }, raw = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength), mm = (a, k, f) => Array.from({ length: k }, (_, c) => {
        let v = a[c];
        for (let i = c; i < a.length; i += k)
          v = f(v, a[i]);
        return v;
      });
      const T = new Float32Array(g.verts * 2), tan = new Float32Array(g.tan);
      for (let i = 0; i < g.verts; i++) {
        T[i * 2] = uv[i * 2];
        T[i * 2 + 1] = 1 - uv[i * 2 + 1];
        const l = Math.hypot(tan[i * 4], tan[i * 4 + 1], tan[i * 4 + 2]) || 1;
        for (let c = 0; c < 3; c++)
          tan[i * 4 + c] /= l;
      }
      const attr = (a, k) => {
        acc.push({ bufferView: put(raw(a), 34962), componentType: 5126, count: a.length / k, type: ['', '', 'VEC2', 'VEC3', 'VEC4'][k], ...(k === 3 ? { min: mm(a, 3, Math.min), max: mm(a, 3, Math.max) } : {}) });
        return acc.length - 1;
      };
      const A = { POSITION: attr(g.pos, 3), NORMAL: attr(g.nrm, 3), TEXCOORD_0: attr(T, 2), TANGENT: attr(tan, 4) };
      acc.push({ bufferView: put(raw(g.idx), 34963), componentType: g.idx instanceof Uint32Array ? 5125 : 5123, count: g.idx.length, type: 'SCALAR' });
      const ind = acc.length - 1, images = [], textures = [], tex = { ao: pics.ao };
      for (const k of ['colour', 'orm', 'normal', 'glow'])
        if (pics[k]) {
          images.push({ bufferView: put(pics[k]), mimeType: 'image/png', name: k });
          textures.push({ sampler: 0, source: images.length - 1 });
          tex[k] = textures.length - 1;
        }
      const M = this.gltfMat(m, tex);
      if (g.twoSided)
        M.doubleSided = true;
      const w = repeat ? 10497 : 33071, J = { asset: { version: '2.0', generator: 'Material Manager' }, extensionsUsed: Object.keys(M.extensions), scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: m.name }], meshes: [{ name: g.id, primitives: [{ attributes: A, indices: ind, material: 0 }] }],
        materials: [M], accessors: acc, bufferViews: views, buffers: [{ byteLength: at }], ...(images.length ? { images, textures, samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: w, wrapT: w }] } : {}) };
      let js = TE.encode(JSON.stringify(J));
      if (js.length % 4) {
        const q = new Uint8Array(js.length + 4 - js.length % 4).fill(32);
        q.set(js);
        js = q;
      }
      const out = new Uint8Array(28 + js.length + at), v = new DataView(out.buffer);
      v.setUint32(0, 0x46546c67, true);
      v.setUint32(4, 2, true);
      v.setUint32(8, out.length, true);
      v.setUint32(12, js.length, true);
      v.setUint32(16, 0x4e4f534a, true);
      out.set(js, 20);
      v.setUint32(20 + js.length, at, true);
      v.setUint32(24 + js.length, 0x004e4942, true);
      let o = 28 + js.length;
      for (const b of bin) {
        out.set(b, o);
        o += b.length;
      }
      return out;
    },
    threeCode(m, has, rep) {
      const q = v => JSON.stringify(v), T = [], t = (k, f, srgb) => has.includes(f) && T.push(`  ${k}: map('maps/${f}.png'${srgb ? ', true' : ''}),`);
      t('map', 'colour', 1);
      t('normalMap', 'normal');
      t('roughnessMap', 'roughness');
      t('metalnessMap', 'metal');
      t('aoMap', 'occlusion');
      t('emissiveMap', 'glow');
      const tx = has.includes('colour');
      return `// ${m.name}\nimport * as THREE from 'three';\n\nconst loader = new THREE.TextureLoader();\nconst map = (file, colour) => {\n  const t = loader.load(file);\n  t.wrapS = t.wrapT = THREE.RepeatWrapping;\n  t.repeat.set(${+rep[0].toFixed(3)}, ${+rep[1].toFixed(3)});\n  if (colour) t.colorSpace = THREE.SRGBColorSpace;\n  return t;\n};\n\nexport const material = new THREE.MeshPhysicalMaterial({\n  name: ${q(m.name)},\n  color: ${q(tx ? '#ffffff' : m.color)},\n` +
        `  metalness: ${has.includes('metal') ? 1 : m.metal},\n  roughness: ${has.includes('roughness') ? 1 : m.rough},\n  ior: ${Math.min(2.333, m.ior)},\n${m.spec !== 1 ? `  specularIntensity: ${Math.min(1, m.spec)},\n` : ''}${m.coat > 0 ? `  clearcoat: ${m.coat},\n  clearcoatRoughness: ${m.coatRough},\n` : ''}${m.sheen > 0 ? `  sheen: ${m.sheen},\n  sheenColor: ${q(m.sheenColor)},\n  sheenRoughness: 0.5,\n` : ''}` +
        `${m.trans > 0 ? `  transmission: ${m.trans},\n  thickness: ${m.thin ? 0 : 1.2},\n  attenuationColor: ${q(m.absorb || '#ffffff')},\n  attenuationDistance: ${m.depth},\n${m.disp > 0 ? `  dispersion: ${m.disp},\n` : ''}` : ''}${m.film > 0 ? `  iridescence: ${m.film},\n  iridescenceIOR: 1.33,\n  iridescenceThicknessRange: [${m.filmNm}, ${m.filmNm}],\n` : ''}${m.aniso ? `  anisotropy: ${Math.abs(m.aniso)},\n  anisotropyRotation: ${m.aniso < 0 ? 1.5708 : 0},\n` : ''}` +
        `${m.glow > 0 ? `  emissive: ${q(has.includes('glow') && has.includes('normal') ? '#ffffff' : m.emit)},\n  emissiveIntensity: ${has.includes('glow') && has.includes('normal') ? +this.hotGlow(m).toFixed(2) : m.glow},\n` : ''}${T.join('\n')}${T.length ? '\n' : ''}});\n`;
    },
    /* everything, as one .zip. N: how many pixels across the maps are */
    async exportZip(N) {
      const P = state[this.id].fx, m = this.current(P), rec = this.record(P.material) || {}, g = this.mesh.geo, T = !!this.texFor(P, 600), F = [], has = [], pics = {}, D = PE_MATLIB.defaults;
      for (const k in D)
        if (m[k] == null)
          m[k] = D[k];
      let uv = g.uv, rep = [1, 1], R = {};
      if (T) {
        R = await this.mapsOfTexture(P, m, rec, N);
        /* laid from three sides has no counterpart in glTF: the shape's own coordinates are used, with whole repeats */
        rep = this.layOf({ ...P, mapping: 'Texture coordinates, whole repeats' }, rec, g, { res: N }).rep;
        uv = new Float32Array(g.uv.length);
        for (let i = 0; i < uv.length; i++)
          uv[i] = g.uv[i] * rep[i & 1];
        pics.ao = 1;
      }
      else if (m.pattern !== 'none' && (m.amount > 0 || m.color2 !== m.color)) {
        uv = this.atlasOf(g);
        R = await this.mapsOfPattern(P, m, g, uv, N);
        for (const [k, c] of [['roughness', 1], ['metal', 2]]) {
          const q = R[k] = new Uint8ClampedArray(R.orm.length);
          for (let i = 0; i < q.length; i += 4) {
            q[i] = q[i + 1] = q[i + 2] = R.orm[i + c];
            q[i + 3] = 255;
          }
        }
      }
      for (const k in R) {
        const b = await png(N, R[k]);
        if (['colour', 'orm', 'normal', 'glow'].includes(k))
          pics[k] = b;
        if (k !== 'orm') {
          F.push(['maps/' + k + '.png', b]);
          has.push(k);
        }
      }
      F.unshift(['model.glb', this.glb(g, uv, m, pics, T)]);
      const plain = { name: m.name, shape: P.shape, surface: {}, touch: { densityKgPerM3: m.density, friction: m.friction, bounce: m.bounce, hit: m.hit } };
      for (const k of this.KEYS)
        if (!['density', 'friction', 'bounce', 'hit'].includes(k))
          plain.surface[k] = m[k];
      F.push(['material.json', TE.encode(JSON.stringify(plain, null, 2))], ['three.js.txt', TE.encode(this.threeCode(m, has, rep))]);
      const no = [];
      if (m.sss > 0)
        no.push('Light under the surface (skin, wax, marble): the model has the surface colour only.');
      if (!T && m.bump > 0 && has.length)
        no.push('The bumps of the drawn pattern: colour, roughness and metal are there, the relief is not.');
      if (m.glow > 0 && m.emitMask && !R.glow)
        no.push('Where the glow shows: the whole surface glows in the model.');
      if (m.layer > 0)
        no.push('The top layer: the model has the material under it.');
      if (P.mixWith && P.mixWith !== 'None')
        no.push('The second material: the model has the first one only.');
      if (m.shade && !['Normal', 'Unlit'].includes(m.shade))
        no.push('Hair, eye, leaf, cartoon, cloud and room shading: the model has the plain colour.');
      if (m.strands > 0)
        no.push('Hair strands.');
      if ((m.move && m.move !== 'Still') || m.raise > 0)
        no.push('Moving and raised surface: the model has the plain shape.');
      if (m.heat > 0 || m.rim > 0 || m.dissolve > 0 || m.retro > 0 || (m.decal && m.decal !== 'None'))
        no.push('Heat, rim glow, burning, sign film and decals.');
      no.push('The Finish settings (worn edges, fingerprints, fuzz, holes, glints).');
      F.push(['READ ME.txt', TE.encode(`${m.name}, on the ${P.shape.toLowerCase()}\nMade with Material Manager\n\nmodel.glb      the shape with its material. In Blender: File, Import, glTF 2.0. Units are metres, Y is up.\n${has.length ? 'maps           ' + has.join(', ') + ', ' + N + ' pixels square' + (T ? '; they repeat without a seam. In Unity or Unreal, switch off sRGB for all but colour. The normal map is the OpenGL kind (green is up); Unreal wants green turned over.' : '; laid out for this shape only.') + '\n' : ''}material.json  every number\nthree.js.txt   the material as three.js code\n\nNot carried over:\n- ${no.join('\n- ')}\n`)]);
      return { blob: zip(F), files: F.map(f => [f[0], f[1].length]), no };
    },
    openExport() {
      const P = state[this.id].fx, md = fxModal('mmExport', 'Export', `<p class="cr">A zip with the 3D model (.glb), its texture maps, and the same material as three.js code. Opens in Blender, Unity, Unreal, Godot and three.js.</p>
<div class="btns" role="group" aria-label="Size of the maps">${[512, 1024, 2048].filter(n => n < 2048 || !this.lowMem()).map(n => `<button class="btn${n === 1024 ? ' on' : ''}" data-n="${n}">Maps ${n} px</button>`).join('')}</div>
<div class="btns"><button class="btn pri" data-a="go">Make the zip</button></div><p class="cr" role="status"></p>`);
      const st = md.querySelector('[role=status]'), go = md.querySelector('[data-a=go]');
      let N = 1024, Z = null;
      const reset = () => {
        Z = null;
        go.textContent = 'Make the zip';
      };
      md.querySelectorAll('[data-n]').forEach(b => {
        b.onclick = () => {
          N = +b.dataset.n;
          md.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b));
          reset();
          st.textContent = '';
        };
      });
      go.onclick = async () => {
        if (go.disabled)
          return;
        go.disabled = true;
        try {
          if (!Z) {
            st.textContent = 'Making it…';
            await new Promise(r => setTimeout(r, 30));
            /* the view waits: drawing it at the same time made this several times slower */
            const held = FXHost.held();
            FXHost.hold(true);
            try {
              Z = await this.exportZip(N);
            }
            finally {
              FXHost.hold(held);
            }
            this.wake = 3;
            go.textContent = 'Save the zip';
            st.textContent = `${P.material}: ${Z.files.length} files, ${(Z.blob.size / 1e6).toFixed(1)} MB. Not carried over: ${Z.no.map(x => x.split(/[:(]/)[0].trim().toLowerCase()).join('; ')}.`;
          }
          else
            st.textContent = await this.saveFile(this.fileName('zip'), Z.blob);
        }
        catch (e) {
          reset();
          st.textContent = 'That did not work: ' + (e && e.message || e);
        }
        go.disabled = false;
      };
    }
  });
}
