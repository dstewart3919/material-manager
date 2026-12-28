/* =====================================================================
   Predator Engine · material manager · the Material Manager mode (material_manager/material_manager.js): MaterialManagerFX. v220.
   The fourth top-level mode of FX Lab (beside Effects, Game Engine and WebGPU Engine): one shape, one material, a room to reflect, and the library to pick from.
   What is in it:
   the shape tool     sphere, torus, square (cube), pyramid, plane, cylinder, vase, cloth, knot, cone, gem (PE_SHAPES, pe_shapes.js)
   the library        946 known materials (PE_MATLIB, assets/pe_matlib_shared.js); a browser with a small rendered ball of each, drawn with its baked
   texture where it has one (a small set of maps is baked for the picture, one material at a time, and freed again);
   Previous / Next step through one group or all: two arrows on the screen itself, with where you are between them (tap that for the library); the shape has its own two arrows at the top of the view; every number of the chosen material is a slider, so it can be changed and saved
   as one of "My materials" (kept in this browser)
   the shader         PE_MAT_GLSL (pe_mat_glsl_shared.js): metal or not, roughness, clear coat, sheen, thin film, light under the surface, see-through
   with bending and tint, glow, 32 surface patterns; or the Parallax Texture Generator's tileable maps where the material has a match,
   drawn with that tool's parallax (occlusion or relief walk, self-shadow, puddles, rain) for relief that holds up close
   laying it on       flat patterns and textures repeat a whole number of times round a shape that meets itself (no seam), or are laid from three
   sides at once (no seam and no pinching at a sphere's poles); setting Texture: laid on the shape
   the rooms          seventeen surroundings (MM_ENV, mm_env.js and mm_sky.js), a key light with a soft shadow, a floor
   the shader list    every material shader found in the effects and the engine (MM_SHADER_CATALOG, mm_shader_catalog.js, written by tools/mm_shader_scan.cjs)
   It is an FX Lab effect (id material_manager), so the panel, presets, Preset JSON, embed links and the shared post chain work as for any effect.
   What else belongs to it, each file adding to this object in this order: mm_fast.js (speed), mm_phone.js, mm_sky.js (surroundings, focus, glow), mm_look.js (the
   finish), mm_tools.js (compare, undo, share ...), mm_export.js, mm_speed.js (more speed, and what is kept or let go).
   This is not the engine's material manager (assets/pe_material_mgr.js, MatMgr: named materials the engine's objects use); the library feeds that one
   through assets/pe_matlib.js.
   Passes a frame: shadow map (the shape) · the shape's back (only for see-through and subsurface materials) · backdrop, floor, shape · resolve.
   Baking a texture runs on worker threads, in the tool's own message protocol: rows in bands on up to four threads, then occlusion, normals and
   the height map's levels on one (setting Texture: bake on), with a main-thread option that runs the same code and gives the same maps.
   ===================================================================== */
/* metal under a baked texture: one number for all of it, or -1 where the texture has its own metal and glow maps (pe_ptg_rig_shared.js) */
const PTG_MET = m => m.ptg && typeof PTG !== 'undefined' && PTG.rig && PTG.rig.has(m.ptg) ? -1 : m.ptgMetal >= 0 ? m.ptgMetal : m.metal;
const MaterialManagerFX = {
  id: 'material_manager', name: 'Material Manager', tag: '946 known materials · shape tool · every material shader',
  blurb: 'Pick a shape and a material. The library holds 946 materials, each with its look (colour, metal, roughness, how it bends and tints light, coat, sheen, glow, pattern) and its feel (density, friction, bounce). Every number is a slider: change one and save it as your own. Drag to orbit, pinch or scroll to zoom.',
  postDefaults: { renderScale: 1, bloom: .3, bloomThresh: 1.6, vignette: .15, grain: 0, tonemap: 'PBR Neutral' },
  MASKS: ['All over', 'In the cracks', 'Where the second colour is not'],
  HITS: ['metal', 'concrete', 'wood', 'glass', 'plastic', 'rubber', 'ceramic', 'cloth', 'flesh', 'dirt', 'water', 'ice', 'snow', 'lava'],
  /* the fields a material is made of (the same names as the library's) */
  KEYS: ['color', 'metal', 'rough', 'ior', 'spec', 'coat', 'coatRough', 'sheen', 'sheenColor', 'aniso', 'film', 'filmNm', 'sss', 'sssColor', 'trans', 'absorb', 'depth', 'disp', 'thin', 'emit', 'glow', 'emitMask',
    'pattern', 'scale', 'amount', 'variant', 'bump', 'color2', 'rough2', 'metal2', 'density', 'friction', 'bounce', 'hit'],
  CUSTOM_KEY: 'fxlab.materials.mine',
  custom: [],
  thumbs: new Map(),
  thumbQ: [],
  thumbTQ: [],
  thumbR: [],
  autoFit: true,
  spinA: .35,
  /* ---------- the panel: built when first read, so it does not matter which of the manager's files loads first ---------- */
  get schema() {
    if (this._schema)
      return this._schema;
    const L = PE_MATLIB, m = L.get(0), names = L.list.map(x => x.name);
    try {
      this.custom = JSON.parse(localStorage.getItem(this.CUSTOM_KEY) || '[]').filter(c => c && c.name && !names.includes(c.name));
    }
    catch (e) {
      this.custom = [];
    }
    this._schema = {
      Material: {
        material: { v: m.name, options: [...names, ...this.custom.map(c => c.name)], label: 'Material', rebuild: 1 },
        group: { v: 'All', options: ['All', 'Favourites', ...L.groups], label: 'Group for Next / Previous' },
        _note: 'Library opens all 946 with a picture of each. Changing a slider below changes this copy only; Save as mine keeps it.'
      },
      Shape: {
        shape: { v: PE_SHAPES.names[0], options: PE_SHAPES.names, label: 'Shape', rebuild: 1, keep: 1 },
        detail: { v: 'Medium', options: ['Low', 'Medium', 'High'], label: 'Shape detail', rebuild: 1, keep: 1 },
        spin: { v: .12, min: -1.5, max: 1.5, step: .01, label: 'Spin (turns a second)', keep: 1, norand: 1 }
      },
      Surface: {
        color: { type: 'color', v: m.color, label: 'Colour' }, metal: [m.metal, 0, 1, .01, 'Metal'], rough: [m.rough, 0, 1, .01, 'Roughness'],
        ior: [m.ior, 1, 2.6, .001, 'Index of refraction', 'How strongly a non-metal reflects, and how much a clear one bends light. Water 1.33, glass 1.52, diamond 2.42.'],
        spec: [m.spec, 0, 2, .01, 'Reflection level'], coat: [m.coat, 0, 1, .01, 'Clear coat'], coatRough: [m.coatRough, 0, 1, .01, 'Clear coat roughness'],
        sheen: [m.sheen, 0, 1, .01, 'Cloth sheen'], sheenColor: { type: 'color', v: m.sheenColor, label: 'Sheen colour' },
        aniso: [m.aniso, -1, 1, .01, 'Brushed (stretched highlight)'], film: [m.film, 0, 1, .01, 'Thin film rainbow'], filmNm: [m.filmNm, 100, 1200, 5, 'Film thickness (nm)']
      },
      'Light inside': {
        sss: [m.sss, 0, 1, .01, 'Light under the surface'], sssColor: { type: 'color', v: m.sssColor, label: 'Colour under the surface' },
        trans: [m.trans, 0, 1, .01, 'See-through'], absorb: { type: 'color', v: m.absorb, label: 'Tint inside' }, depth: [m.depth, .05, 5, .05, 'Tint depth (m)', 'How far light travels inside before it takes on the tint colour.'],
        disp: [m.disp, 0, 2, .01, 'Colour split (gems)'], thin: { v: !!m.thin, label: 'Thin shell (bubble)' },
        emit: { type: 'color', v: m.emit, label: 'Glow colour' }, glow: [m.glow, 0, 20, .1, 'Glow strength'], emitMask: { v: this.MASKS[m.emitMask], options: this.MASKS, label: 'Glow where' }
      },
      Pattern: {
        pattern: { v: m.pattern, options: Object.keys(PE_MAT_PATTERNS), label: 'Pattern' },
        scale: [m.scale, .1, 6, .01, 'Pattern size (higher = finer)'], amount: [m.amount, 0, 1, .01, 'Pattern amount'], variant: [m.variant, 0, 8, 1, 'Pattern variant'],
        bump: [m.bump, 0, 2, .01, 'Bump'], color2: { type: 'color', v: m.color2 || m.color, label: 'Second colour' }, rough2: [m.rough2 < 0 ? m.rough : m.rough2, 0, 1, .01, 'Second colour: roughness'], metal2: [m.metal2 < 0 ? m.metal : m.metal2, 0, 1, .01, 'Second colour: metal']
      },
      Texture: {
        texFrom: { v: 'Auto', options: ['Auto', 'Shader pattern', 'Baked texture'], label: 'Surface from', norand: 1, title: 'Auto: the Parallax Texture Generator texture where the material has a good match, the shader pattern otherwise.' },
        mapping: { v: 'Auto', options: ['Auto', 'Texture coordinates, whole repeats', 'From three sides', 'Texture coordinates, any repeat'], label: 'Laid on the shape', norand: 1,
          title: 'Whole repeats: no seam where the surface meets itself. From three sides: no seam and no pinching at the poles, for surfaces without a direction. Auto picks. Any repeat is the old way and can show a seam.' },
        texSize: { v: 'Auto', options: ['Auto', '256', '512', '1024', '2048'], label: 'Texture size', norand: 1, title: 'Auto: 512, and 1024 once the camera is close enough to need it.' },
        tile: { v: 1.2, min: .2, max: 4, step: .05, label: 'Tile size (m)', norand: 1 },
        parallax: { v: .04, min: 0, max: .15, step: .001, label: 'Parallax depth (of a tile)', norand: 1 },
        pomMethod: { v: 'Occlusion', options: ['Occlusion', 'Relief', 'Steep', 'Offset', 'Normal map only'], label: 'Parallax method', norand: 1 },
        pomSteps: { v: 'Medium (8 to 48)', options: ['Low (6 to 24)', 'Medium (8 to 48)', 'High (16 to 96)'], label: 'Parallax steps', norand: 1 },
        selfShadow: { v: true, label: 'Relief shadows itself', norand: 1 }, pomSoft: { v: .5, min: 0, max: 1, step: .01, label: 'Self-shadow softness', norand: 1 },
        pomFade: { v: 4.5, min: 1, max: 9, step: .1, label: 'Relief fades out at mip level', norand: 1 },
        nrmK: { v: 1, min: 0, max: 3, step: .05, label: 'Normal strength', norand: 1 }, aoK: { v: 1, min: 0, max: 3, step: .05, label: 'Occlusion strength', norand: 1 },
        cavity: { v: true, label: 'Crevice shading in the colour', norand: 1 },
        tint: { v: 0, min: 0, max: 1, step: .01, label: 'Tint to the material\u2019s colour', norand: 1, title: 'Pulls the texture\u2019s overall colour to the Colour above, keeping its detail.' },
        puddle: { v: 0, min: 0, max: .6, step: .01, label: 'Puddle water level', norand: 1 }, wet: { v: 0, min: 0, max: 1, step: .01, label: 'Rain wetness', norand: 1 },
        grain: { v: .5, min: 0, max: 1, step: .01, label: 'Fine grain close up', norand: 1 },
        texSeed: { v: 7, min: 1, max: 9999, step: 1, label: 'Texture seed', norand: 1 },
        texThread: { v: 'Worker threads', options: ['Worker threads', 'Main thread'], label: 'Bake on', norand: 1 },
        _note: 'Baked textures come from the Parallax Texture Generator library bundled with FX Lab: tileable colour, height, roughness, normal and occlusion maps, drawn with that tool\u2019s parallax. Zoom right in to see the relief.'
      },
      'Touch and hit': {
        density: { v: m.density, min: 10, max: 22000, step: 10, label: 'Density (kg/m³)', norand: 1 }, friction: { v: m.friction, min: 0, max: 1.5, step: .01, label: 'Friction', norand: 1 }, bounce: { v: m.bounce, min: 0, max: 1, step: .01, label: 'Bounce', norand: 1 },
        hit: { v: m.hit, options: this.HITS, label: 'Hit class' },
        _note: 'These do not change the picture. They travel with the material for physics (the Roll Pit core reads friction, bounce and density) and for hit effects and sounds.'
      },
      Lighting: {
        env: { v: MM_ENV.names[0], options: MM_ENV.names, label: 'Room', rebuild: 1, keep: 1 }, envRot: { v: 0, min: -180, max: 180, step: 1, label: 'Turn the room°', keep: 1, norand: 1 },
        envI: { v: 1, min: 0, max: 4, step: .01, label: 'Room brightness', keep: 1, norand: 1 }, keyI: { v: 1, min: 0, max: 4, step: .01, label: 'Key light', keep: 1, norand: 1 },
        shadows: { v: true, label: 'Shadow', keep: 1 }, shadowSoft: { v: 1, min: .2, max: 4, step: .05, label: 'Shadow softness', keep: 1, norand: 1 },
        backdrop: { v: 'Room, blurred', options: ['Room, blurred', 'Room, sharp', 'Room, very soft', 'Plain'], label: 'Backdrop', keep: 1 },
        focus: { v: .2, min: 0, max: 1, step: .01, label: 'Background blur', keep: 1, norand: 1 }, glowBloom: { v: 1, min: 0, max: 3, step: .05, label: 'Glow of lit materials', keep: 1, norand: 1 },
        gndRefl: { v: true, label: 'Floor in reflections', keep: 1, norand: 1 }, gndGlow: { v: true, label: 'Glow lights the floor', keep: 1, norand: 1 },
        skyHi: { v: true, label: 'Sharper reflections', rebuild: 1, keep: 1, norand: 1 }, bgColor: { type: 'color', v: '#1c1e23', label: 'Plain backdrop colour', keep: 1 },
        floor: { v: true, label: 'Floor', keep: 1 }
      },
      View: {
        orbit: { v: .6, min: -6.3, max: 6.3, step: .01, label: 'Orbit', keep: 1, norand: 1 }, tilt: { v: .3, min: -.05, max: 1.45, step: .01, label: 'Height angle', keep: 1, norand: 1 },
        camDist: { v: 5.4, min: .5, max: 14, step: .05, label: 'Distance', keep: 1, norand: 1 }, fov: { v: 32, min: 15, max: 70, step: 1, label: 'Field of view°', keep: 1, norand: 1 },
        msaa: { v: true, label: 'Smooth edges (4x)', keep: 1 }, navOn: { v: true, label: 'Previous / Next on screen', keep: 1, norand: 1 },
        shapeOn: { v: true, label: 'Shape arrows on screen', keep: 1, norand: 1 }
      },
      Speed: {
        spAuto: { v: true, label: 'Automatic quality', keep: 1, norand: 1 },
        spCap: { v: 'Full', options: ['Full', '60', '30'], label: 'Frames a second', keep: 1, norand: 1 },
        spTex: { v: true, label: 'Quick textures first', keep: 1, norand: 1 },
        spSplit: { v: true, label: 'Big shader only if needed', keep: 1, norand: 1 },
        spConvex: { v: true, label: 'No needless shadow reads', keep: 1, norand: 1 },
        spTrue: { v: true, label: 'Finer materials', keep: 1, norand: 1 },
        spFine: { v: true, label: 'Smoother fine patterns', keep: 1, norand: 1 },
        spStill: { v: true, label: 'Draw only on change', keep: 1, norand: 1 },
        spFit: { v: true, label: 'Shader per material', keep: 1, norand: 1 },
        spBg: { v: true, label: 'Shaders in background', keep: 1, norand: 1 },
        spPre: { v: true, label: 'Depth first', keep: 1, norand: 1 },
        spShKeep: { v: true, label: 'Reuse shadow map', keep: 1, norand: 1 },
        spShFast: { v: true, label: 'Shadow: probes first', keep: 1, norand: 1 },
        spBgLast: { v: true, label: 'Backdrop drawn last', keep: 1, norand: 1 },
        spLite: { v: false, label: 'Lighter colour buffer', keep: 1, norand: 1 },
        spNoise: { v: true, label: 'Noise by size on screen', keep: 1, norand: 1 },
        spMove: { v: '75%', options: ['Full', '75%', '50%'], label: 'Size while dragging', keep: 1, norand: 1 },
        spCone: { v: false, label: 'Relief: cone map', keep: 1, norand: 1 },
        spPomSh: { v: true, label: 'Relief shadow: faster', keep: 1, norand: 1 },
        spPack: { v: true, label: 'Packed maps', keep: 1, norand: 1 },
        spSteps: { v: true, label: 'Relief steps by size', keep: 1, norand: 1 },
        spKeep: { v: true, label: 'Keep baked textures', keep: 1, norand: 1 },
        spThumbs: { v: true, label: 'Keep library pictures', keep: 1, norand: 1 },
        spLib: { v: true, label: 'Pause behind library', keep: 1, norand: 1 },
        spSlow: { v: true, label: 'Big textures bit by bit', keep: 1, norand: 1 },
        spReuse: { v: true, label: 'Reuse per-frame work', keep: 1, norand: 1 },
        _note: 'Each of these does less work for the same picture, or very nearly; turn one off and that part works as it did before. Two start off: the lighter colour buffer ' +
          '(it shifts nearly every pixel by one level) and the cone map (measured: it saves no relief steps; it applies to textures baked after it is turned on). ' +
          'Turning Keep baked textures off also forgets the kept ones.'
      }
    };
    return this._schema;
  },
  presets: {
    'Brushed steel sphere': { material: 'Steel (brushed)', shape: 'Sphere', env: 'Studio soft boxes' },
    'Gold torus': { material: 'Gold', shape: 'Torus', env: 'Studio soft boxes' },
    'Glass pyramid outdoors': { material: 'Window glass', shape: 'Pyramid', env: 'Outdoor sun' },
    'Marble cube': { material: 'Marble', shape: 'Square (cube)', env: 'Studio soft boxes' },
    'Red brick swatch': { material: 'Red brick', shape: 'Plane', env: 'Overcast' },
    'Car paint at sunset': { material: 'Car paint (metallic)', shape: 'Sphere', env: 'Sunset' },
    'Chrome under neon': { material: 'Chrome', shape: 'Torus', env: 'Night neon' },
    'Diamond': { material: 'Diamond', shape: 'Pyramid', env: 'Studio soft boxes' },
    'Lava at night': { material: 'Lava', shape: 'Sphere', env: 'Night neon' },
    'Velvet': { material: 'Velvet', shape: 'Torus', env: 'Studio soft boxes' }
  },
  get buttons() {
    const M = MaterialManagerFX;
    /* Previous and Next are on the screen (nav), so they can be used with the panel shut; with that turned off they are put back here (panelSync) */
    return [['Library (946)', () => M.openLibrary(), 'pri'], ['Shaders found', () => M.openCatalog()],
      ['Save as mine', () => M.saveMine()], ['Material JSON', () => M.openJson()], ['Reset view', () => M.resetView()]];
  },
  /* ---------- set-up ---------- */
  init() {
    const G = PE_MAT_GLSL;
    this.p = this.progs(G);
    this.fxaa = frag(`uniform sampler2D uSrc;uniform vec2 uTx;
      void main(){ vec3 m=texture(uSrc,vUv).rgb, a=texture(uSrc,vUv+vec2(-uTx.x,-uTx.y)).rgb, b=texture(uSrc,vUv+vec2(uTx.x,-uTx.y)).rgb, c=texture(uSrc,vUv+vec2(-uTx.x,uTx.y)).rgb,
        d=texture(uSrc,vUv+uTx).rgb; vec3 W=vec3(.299,.587,.114); float lm=dot(m/(1.+m),W), la=dot(a/(1.+a),W), lb=dot(b/(1.+b),W), lc=dot(c/(1.+c),W), ld=dot(d/(1.+d),W);
        float mn=min(lm,min(min(la,lb),min(lc,ld))), mx=max(lm,max(max(la,lb),max(lc,ld))); vec2 dir=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld));
        float rd=1./(min(abs(dir.x),abs(dir.y))+max((la+lb+lc+ld)*.03125,.0078)); dir=clamp(dir*rd,-8.,8.)*uTx;
        vec3 r1=.5*(texture(uSrc,vUv+dir*(1./3.-.5)).rgb+texture(uSrc,vUv+dir*(2./3.-.5)).rgb), r2=r1*.5+.25*(texture(uSrc,vUv-dir*.5).rgb+texture(uSrc,vUv+dir*.5).rgb);
        float l2=dot(r2/(1.+r2),W); o=vec4(l2<mn||l2>mx?r1:r2,texture(uSrc,vUv).a); }`);
    /* a square for the floor */
    this.quad = gl.createVertexArray();
    gl.bindVertexArray(this.quad);
    this.quadB = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadB);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(quadVAO);
    /* one-pixel stand-ins, so every sampler always has a texture of its own kind */
    this.white = this.tex8(1, new Uint8Array([255, 255, 255, 255]), false);
    this.flat = this.tex8(1, new Uint8Array([128, 128, 255, 255]), false);
    /* the key light's shadow map */
    const S = this.SH = 1024, st = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, st);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const sf = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, sf);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.sh = { tex: st, fb: sf, w: S, h: S };
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.bakes = new Map();
    this.time = 0;
    this.css();
    this.layoutWatch();
  },
  tex8(n, data, srgb, repeat) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    const big = n > 1;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, big ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (big) {
      gl.generateMipmap(gl.TEXTURE_2D);
      if (this.aniso)
        gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return { tex: t };
  },
  /* called on entering the mode, on a resize, after a preset or Reset, and when Material, Shape, Shape detail or Room changes */
  build(P) {
    const first = this.lastP === undefined, fresh = P !== this.lastP;
    this.lastP = P;
    /* a new settings object after the first means a preset or Reset: the material's own numbers go in. The first time, saved changes are kept. */
    if (!first && (fresh || P.material !== this.curMat))
      this.apply(P, P.material);
    this.curMat = P.material;
    const sid = PE_SHAPES.idOf(P.shape), det = this.detailOf ? this.detailOf(P) : ['Low', 'Medium', 'High'].indexOf(P.detail), rnd = P.lkEdge !== false, key = sid + det + rnd;
    if (!this.mesh || this.meshKey !== key) {
      if (this.meshFor)
        this.mesh = this.meshFor(sid, det < 0 ? 1 : det, rnd);
      else {
        if (this.mesh)
          this.mesh.dispose();
        this.mesh = PE_SHAPES.upload(gl, PE_SHAPES.make(sid, det < 0 ? 1 : det, rnd));
      }
      this.meshKey = key;
    }
    if (!this.env || this.env.name !== P.env || this.env.S !== this.roomSize(P)) {
      const first1 = !this.env;
      if (this.env)
        this.env.dispose();
      this.env = MM_ENV.build(P.env, this.roomSize(P));
      if (first1) {
        this.thumbFill();
        this.thumbLoad();
      }
    }
    this.info(P);
    /* on a narrow screen the fourth mode button starts off the edge: bring it into view once on entering */
    if (!this.shown && typeof cur !== 'undefined' && cur === this) {
      this.shown = 1;
      setTimeout(() => {
        const c = document.querySelector('#chips .modesw .chip.on');
        if (c && c.scrollIntoView)
          c.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      }, 60);
    }
  },
  dispose() {
    this.shown = 0;
    this.tsFree();
    for (const k of ['rt', 'backT', 'ms', 'bgT']) {
      if (this[k])
        this[k].dispose();
      this[k] = null;
    }
    if (this.el)
      this.el.hidden = true;
    if (this.navEl)
      this.navEl.hidden = this.shapeEl.hidden = true;
    for (const id of ['mmSky', 'mmLib', 'mmCat', 'mmJson', 'mmSave']) {
      const m = document.getElementById(id);
      if (m)
        m.hidden = true;
    }
  },
  /* ---------- the library: records, stepping, applying, saving ---------- */
  record(name) {
    return PE_MATLIB.get(name) || this.custom.find(c => c.name === name) || null;
  },
  names() {
    return [...PE_MATLIB.list.map(m => m.name), ...this.custom.map(c => c.name)];
  },
  /* the material's numbers into the settings (and the sliders) */
  apply(P, name) {
    if (!this.fill(P, name))
      return;
    this.curMat = name;
    if (typeof cur !== 'undefined' && cur === this) {
      refresh([...this.KEYS, 'material', 'parallax', 'tile', 'tint', 'puddle']);
      save();
    }
    this.info(P);
  },
  /* the numbers alone, into any set of settings (also used for a second material: mm_more.js) */
  fill(P, name) {
    const m = this.record(name);
    if (!m)
      return false;
    const D = PE_MATLIB.defaults;
    for (const k of this.KEYS) {
      let v = m[k] ?? D[k];
      if (k === 'emitMask')
        v = typeof v === 'number' ? this.MASKS[v] : v;
      else if (k === 'thin')
        v = !!v;
      else if (k === 'rough2' && v < 0)
        v = m.rough;
      else if (k === 'metal2' && v < 0)
        v = m.metal ?? D.metal;
      else if (k === 'color2' && !v)
        v = m.color;
      P[k] = v;
    }
    /* the texture's own look, as the Parallax Texture Generator sets it when a preset is picked: relief depth and the size of one tile */
    const meta = m.ptg && typeof PTG !== 'undefined' && PTG.META.find(q => q.id === m.ptg);
    if (meta && meta.look) {
      P.parallax = Math.min(.15, meta.look.depth);
      P.tile = meta.look.tile;
    }
    P.tint = m.ptgTint || 0;
    P.puddle = m.ptgPuddle || 0;
    P.material = name;
    return true;
  },
  pick(name) {
    const P = state[this.id].fx;
    this.apply(P, name);
  },
  /* the next or the previous shape, as picking it in the panel would */
  shapeStep(d) {
    const P = state[this.id].fx, n = PE_SHAPES.names, i = Math.max(0, n.indexOf(P.shape));
    P.shape = n[(i + d + n.length) % n.length];
    refresh(['shape']);
    save();
    this.build(P);
  },
  step(d) {
    const P = state[this.id].fx, pool = this.poolOf(P);
    if (!pool.length)
      return;
    const i = pool.indexOf(P.material);
    this.pick(pool[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + pool.length) % pool.length]);
  },
  /* the settings as a library record */
  current(P, name) {
    const o = { name: name || P.material, group: (this.record(P.material) || {}).group || 'My materials' };
    for (const k of this.KEYS)
      o[k] = k === 'emitMask' ? Math.max(0, this.MASKS.indexOf(P[k])) : k === 'thin' ? (P[k] ? 1 : 0) : P[k];
    const src = this.record(P.material);
    if (src && src.ptg)
      for (const k of ['ptg', 'ptgP', 'ptgIso', 'ptgAuto', 'ptgMetal', 'ptgTint', 'ptgPuddle'])
        if (src[k] != null)
          o[k] = src[k];
    return o;
  },
  /* asks for a name in a small box (no browser prompt: those are blocked inside embedded pages), then keeps the current numbers under it */
  saveMine() {
    const P = state[this.id].fx, base = P.material.replace(/ \(mine.*\)$/, '');
    const md = fxModal('mmSave', 'Save as one of my materials', `<p class="blurb">Keeps every number of the material as it is now, under a name of its own, in this browser. It appears in the library under My materials.</p>
<input type="text" maxlength="60" style="width:100%;background:#0a0b10;color:#fff;border:1px solid var(--line);border-radius:8px;padding:9px;font:14px Inter,system-ui,sans-serif;box-sizing:border-box">
<div class="btns"><button class="btn pri" data-a="save">Save</button></div>`);
    const inp = md.querySelector('input');
    inp.value = base + ' (mine)';
    const go = () => {
      md.hidden = true;
      this.keepMine(inp.value);
    };
    md.querySelector('[data-a=save]').onclick = go;
    inp.onkeydown = e => {
      if (e.key === 'Enter')
        go();
    };
  },
  keepMine(name) {
    const P = state[this.id].fx;
    name = String(name || '').trim().slice(0, 60);
    if (!name)
      return;
    if (PE_MATLIB.index(name) >= 0)
      name += ' (mine)';
    const rec = { ...this.current(P, name), group: 'My materials', id: 'mine.' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_') };
    this.custom = this.custom.filter(c => c.name !== name).concat([rec]);
    this.storeMine();
    P.material = name;
    this.curMat = name;
    buildPanel();
    save();
    this.info(P);
  },
  storeMine() {
    try {
      localStorage.setItem(this.CUSTOM_KEY, JSON.stringify(this.custom));
    }
    catch (e) { }
    this.defs.material.options = this.names();
  },
  removeMine(name) {
    this.custom = this.custom.filter(c => c.name !== name);
    this.storeMine();
    this.thumbs.delete(name);
    const P = state[this.id].fx;
    if (P.material === name)
      this.pick(PE_MATLIB.list[0].name);
    buildPanel();
  },
  resetView() {
    const P = state[this.id].fx, d = this.defs;
    for (const k of ['orbit', 'tilt', 'fov', 'envRot'])
      P[k] = d[k].v;
    this.autoFit = true;
    refresh(['orbit', 'tilt', 'fov', 'envRot']);
    save();
  },
  /* ---------- uniforms ---------- */
  matU(m, t) {
    const lin = PE_MATLIB.lin, pat = PE_MAT_PATTERNS[m.pattern] || PE_MAT_PATTERNS.none, mask = typeof m.emitMask === 'number' ? m.emitMask : Math.max(0, this.MASKS.indexOf(m.emitMask));
    const f0 = Math.pow((m.ior - 1) / (m.ior + 1), 2), sh = lin(m.sheenColor || '#ffffff'), em = lin(m.emit || '#000000'), ab = lin(m.absorb || '#ffffff'), ss = lin(m.sssColor || '#ffffff');
    return {
      uBase: lin(m.color), uBase2: lin(m.color2 || m.color), uSurf: [m.metal, m.rough, f0, m.spec], uSurf2: [m.rough2 < 0 ? m.rough : m.rough2, m.metal2 < 0 ? m.metal : m.metal2, PTG_MET(m), 0],
      uCoat: [m.coat, m.coatRough, 0, 0], uSheen: [sh[0] * m.sheen, sh[1] * m.sheen, sh[2] * m.sheen, .5], uSss: [ss[0], ss[1], ss[2], m.sss],
      uTrans: [m.trans, m.ior, m.depth, m.disp], uAbsorb: [ab[0], ab[1], ab[2], m.thin ? 1 : 0], uEmit: [em[0] * m.glow, em[1] * m.glow, em[2] * m.glow, mask],
      uFx: [m.aniso, m.film, m.filmNm, m.bump], uPat: { i: pat.id }, uPatP: [m.scale, m.amount, m.variant, t], uPatF: pat.f
    };
  },
  /* how flat things (a baked texture, or one of the five flat patterns) are laid on a shape. S: {mapping, tile (m), scale (pattern size)}.
     Gives the repeats along u and v, the tiles in a metre, whether it is laid from three sides, and where the pattern's cells wrap. */
  layOf(S, rec, geo, tex) {
    /* a texture has a size in metres; a pattern keeps the repeats it has always had on each shape (geo.base at pattern size 1) */
    const sc = Math.max(S.scale || 1, .01), tile = tex ? Math.max(S.tile || 1, .05) : geo.size[0] / (geo.base[0] * sc), mode = S.mapping || 'Auto';
    const tri = mode === 'From three sides' || (mode === 'Auto' && !!tex && !!(rec && rec.ptgIso) && (geo.id === 'sphere' || geo.sym));
    const raw = tex ? [geo.size[0] / tile, geo.size[1] / tile] : [geo.base[0] * sc, geo.base[1] * sc];
    const rep = mode === 'Texture coordinates, any repeat' ? raw : PE_SHAPES.repeats(geo, null, [1, 1], raw);
    return { tri, rep, uMap: [rep[0], rep[1], 1 / tile, tri ? 1 : 0], uPatR: tri ? [64, 64] : [Math.ceil(rep[0] - 1e-4), Math.ceil(rep[1] - 1e-4)] };
  },
  /* the baked maps' settings as the shader takes them (the same numbers as the Parallax Texture Generator's own viewer) */
  texU(P, T) {
    const st = { 'Low (6 to 24)': [6, 24], 'High (16 to 96)': [16, 96] }[P.pomSteps] || [8, 48];
    const me = Math.max(0, ['Normal map only', 'Offset', 'Steep', 'Occlusion', 'Relief'].indexOf(P.pomMethod || 'Occlusion'));
    const c = PE_MATLIB.lin(P.color), k = P.tint || 0, tint = [0, 1, 2].map(i => 1 + (clamp(c[i] / Math.max(T.avg[i], .004), .1, 10) - 1) * k);
    return { uTex: [P.parallax, P.nrmK, T.res, P.pomFade], uPom: [me, st[0], st[1], P.selfShadow ? 4 + 36 * (1 - P.pomSoft) ** 2 : 0], uWet: [P.puddle, P.wet, P.grain, P.aoK],
      uCav: P.cavity ? T.cav * (1 - .7 * (P.sss || 0)) : 0, uTint: tint };
  },
  lightU(P) {
    const E = this.env, a = P.envRot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = E.keyDir;
    /* the room is turned by turning the lookups one way and the key light the other */
    const kd = [k[0] * c + k[2] * s, k[1], -k[0] * s + k[2] * c];
    return { kd, U: { uEnvLod: E.maxLod, uEnvI: P.envI, uEnvR: [c, s], uKeyD: kd, uKeyC: E.keyCol.map(v => v * P.keyI), uKeySpec: E.keySpec } };
  },
  /* cube maps and the shadow map sit on their own texture units, away from the ones use() hands out */
  bindLight(Pg, sh) {
    const E = this.env;
    if (Pg.u.uEnv != null) {
      gl.activeTexture(gl.TEXTURE0 + 8);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, E.env);
      gl.uniform1i(Pg.u.uEnv, 8);
    }
    if (Pg.u.uIrr != null) {
      gl.activeTexture(gl.TEXTURE0 + 9);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, E.irr);
      gl.uniform1i(Pg.u.uIrr, 9);
    }
    if (Pg.u.uSh != null) {
      gl.activeTexture(gl.TEXTURE0 + 10);
      gl.bindTexture(gl.TEXTURE_2D, this.sh.tex);
      gl.uniform1i(Pg.u.uSh, 10);
    }
    gl.activeTexture(gl.TEXTURE0);
  },
  /* ---------- camera ---------- */
  /* the part of the canvas the panel and the top bar leave free (fractions, y down) */
  freeRect() {
    const Lc = this.layoutNow(), cv = Lc.cv, W = cv.width || 1, H = cv.height || 1, emb = typeof EMBED !== 'undefined' && EMBED;
    let x0 = 0, y0 = emb ? 0 : Math.min(.3, 104 / H), x1 = 1, y1 = 1; /* the top bar and the read-out under it */
    if (!emb && Lc.pr) {
      const pr = Lc.pr;
      if (pr.width > 0) {
        if (pr.top > cv.top + 20 && pr.width > W * .8)
          y1 = Math.min(y1, (pr.top - cv.top) / H);
        else if (pr.left > cv.left + 20)
          x1 = Math.min(x1, (pr.left - cv.left) / W);
      }
    }
    if (y1 - y0 < .2) {
      y0 = 0;
      y1 = 1;
    }
    return { x0, y0, x1, y1 };
  },
  inv4(m) {
    const a = m, o = new Float32Array(16);
    const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6];
    const b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    d = d ? 1 / d : 0;
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d;
    o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d;
    o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d;
    o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d;
    o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d;
    o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d;
    o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d;
    o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d;
    o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d;
    o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d;
    o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d;
    o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d;
    o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    return o;
  },
  camera(P, w, h) {
    const g = this.mesh.geo, c = [0, g.centre[1], 0], f = this.free = this.freeRect(), fov = P.fov * Math.PI / 180, asp = w / h, tn = Math.tan(fov / 2);
    if (this.autoFit) {
      /* far enough that the whole shape shows inside the free part of the screen */
      const need = clamp(1.3 * (g.radius + (this.fitPad || 0)) * Math.max(1 / (tn * (f.y1 - f.y0)), 1 / (tn * asp * (f.x1 - f.x0))), 2.2, 14);
      if (Math.abs(need - P.camDist) > .02) {
        P.camDist = Math.round(need * 20) / 20;
        if (typeof cur !== 'undefined' && cur === this)
          refresh(['camDist']);
      }
    }
    /* never inside the shape */
    if (P.camDist < g.near) {
      P.camDist = g.near;
      if (typeof cur !== 'undefined' && cur === this)
        refresh(['camDist']);
    }
    const el = P.tilt, az = P.orbit, dir = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], eye = c.map((v, k) => v + dir[k] * P.camDist);
    const VP = M4.mul(M4.persp(fov, asp, .03, 90), M4.look(eye, c, [0, 1, 0])), sx = (f.x0 + f.x1) - 1, sy = 1 - (f.y0 + f.y1);
    for (let k = 0; k < 4; k++) {
      VP[k * 4] += sx * VP[k * 4 + 3];
      VP[k * 4 + 1] += sy * VP[k * 4 + 3];
    }
    return { eye, VP, IVP: this.inv4(VP), c, r: g.radius + (this.fitPad || 0) };
  },
  model(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  },
  /* ---------- the frame ---------- */
  update(dt, t, P) {
    this.time = t;
    /* 17: behind the open library the shape stops turning, so the scene need not be drawn and the frames go to the small pictures */
    if (P.spLib === false || !this.libOpen())
      this.spinA += dt * P.spin * Math.PI * 2;
  },
  /* the shape with a material: back (when the material lets light through), then the picture into dst */
  drawShape(mesh, m, MU, cam, L, dst, o) {
    const M = o.M || this.model(o.spin), needBack = m.trans > 0 || m.sss > 0, holes = MU.uLkC && MU.uLkC[0] > 0, two = mesh.geo.twoSided || holes || m.dissolve > 0, F = this.F || {};
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    if (o.back && needBack) {
      /* the back is read from outside the shape's box too: all of it is drawn */
      if (this.scOn)
        gl.disable(gl.SCISSOR_TEST);
      target(o.back);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      use(this.p.back, { uVP: cam.VP, uM: M, uEye: cam.eye });
      /* a cloud fills the whole shape: its far side, not the first wall behind */
      if (m.shade === 'Cloud') {
        gl.clearDepth(0);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.clearDepth(1);
        gl.depthFunc(gl.GREATER);
      }
      mesh.draw();
      gl.depthFunc(gl.LESS);
      if (this.scOn)
        gl.enable(gl.SCISSOR_TEST);
    }
    target(dst);
    if (two)
      gl.disable(gl.CULL_FACE);
    else {
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
    }
    const T = o.tex, lay = this.layOf(o.S || m, o.rec || m, mesh.geo, T), Z = this.noTexU || (this.noTexU = { uTex: [0, 1, 1, 9], uPom: [0, 2, 2, 0], uWet: [0, 0, 0, 1], uCav: 0, uTint: [1, 1, 1] });
    const TU = T ? this.texU(o.S, T) : Z, I0 = this.I0 || (this.I0 = { i: 0 }), I1 = this.I1 || (this.I1 = { i: 1 }), Z4 = this.Z4 || (this.Z4 = [0, 0, 0, 0]);
    /* 2: the shader fitted to this material, once it has been built; until then the one for all */
    const prog = this.fit(m, T, lay.tri, o) || this.p.mat;
    if (!o.out)
      this.fitNow = prog !== this.p.mat;
    /* 3: a shape that covers itself (the torus) has its depth laid down first, so each pixel is shaded once */
    const pre = F.pre && !o.over && !o.out && !holes && !(m.dissolve > 0) && ['torus', 'vase', 'knot'].includes(mesh.geo.id);
    if (pre) {
      gl.colorMask(false, false, false, false);
      use(this.p.depth, { uVP: cam.VP, uM: M });
      mesh.draw();
      gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.LEQUAL);
    }
    const U = o.out ? {} : this.cU || (this.cU = {}), bk = o.back && needBack;
    Object.assign(U, MU, L.U, TU);
    U.uVP = cam.VP;
    U.uM = M;
    U.uEye = cam.eye;
    U.uRes = [dst.w, dst.h];
    U.uShM = o.shM;
    U.uShP = o.shP;
    U.uMap = lay.uMap;
    U.uPatR = lay.uPatR;
    U.uTexOn = T ? I1 : I0;
    U.uTAlb = T ? T.alb : this.white;
    U.uTNrm = T ? T.nrm : this.flat;
    U.uTOrh = T ? T.orh : this.white;
    U.uTH = T ? T.hgt : this.white;
    /* 11: the cone map, where this set of maps has one */
    U.uTCone = T && T.cone ? T.cone : this.white;
    U.uCone = T && T.coneU ? T.coneU : Z4;
    U.uFast = F.uFast ? (T && T.cone && F.cone ? F.uFastC : F.uFast) : Z4;
    U.uFast2 = F.uFast2 || Z4;
    U.uBack = bk ? o.back.T[0] : this.white;
    U.uBackOn = bk ? I1 : I0;
    U.uOut = o.out ? I1 : I0;
    U.uExpo = o.expo || 1;
    U.uScene = o.scene || this.white;
    use(prog, U);
    this.bindLight(prog);
    /* a shape with holes: their edges are smoothed by the 4x samples (what is behind shows through part of a pixel) */
    const a2c = holes && o.msaa && !o.over;
    /* a second material over the first (mm_more.js): mixed in where it covers, at the same depth */
    if (o.over) {
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendColor(0, 0, 0, Math.min(1, o.over));
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.CONSTANT_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
    if (a2c)
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    mesh.draw();
    if (a2c)
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (o.over) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
    if (pre || o.over)
      gl.depthFunc(gl.LESS);
    return lay;
  },
  drawBg(cam, L, bgMode, bgC, blur) {
    const F = this.F;
    use(this.p.bg, { uIVP: cam.IVP, uEye: cam.eye, uBgMode: { i: bgMode }, uBgC: bgC, uBgBlur: blur, ...L.U, uFast: F.uFast, uFast2: F.uFast2 });
    this.bindLight(this.p.bg);
    gl.bindVertexArray(quadVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  },
  drawFloor(cam, L, C, m, bgMode, blur) {
    const F = this.F, E = this.env, ctr = cam.c;
    /* a see-through shape throws a paler shadow */
    use(this.p.floor, { uVP: cam.VP, uEye: cam.eye, uObj: [ctr[0], ctr[1], ctr[2], cam.r], uSize: 30, uFloorC: E.floor, uFloorP: [E.fade || 22, blur, .6, 1 - .7 * m.trans * (1 - m.metal)], uBgMode: { i: bgMode }, uBgC: C.bgC, ...L.U,
      uShM: C.shM, uShP: C.shP, uFast: F.uFast, uFast2: F.uFast2 });
    this.bindLight(this.p.floor);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  },
  render(out, P, t) {
    /* 19: until the shaders have been built (in the background), a plain frame */
    if (!this.ready())
      return this.blank(out);
    if (!this.mesh || !this.env)
      this.build(P);
    const F = this.fast(P), pch0 = this.pChanged(P), pch = pch0 || !F.reuse, now = performance.now();
    this.thumbStep(P);
    this.navPlace(P);
    /* 10: fewer pixels while the view is being dragged, all of them again a moment after it stops */
    const drag = now - (this.mvAt || -1e9) < 220 && !this.held(), qs = this.quality(now, drag), mv = Math.min(drag ? F.move : 1, qs), msaa = P.msaa && this.qNow < 3;
    const w = mv < 1 ? Math.max(8, Math.round(out.w * mv)) : out.w, h = mv < 1 ? Math.max(8, Math.round(out.h * mv)) : out.h;
    const TS = this.tset(mv < 1 ? 'lo' : 'hi', w, h, msaa, F.lite), ms = msaa ? TS.ms : null, rt = TS.rt, dst = ms || rt, lay0 = this.layoutNow();
    /* 20: the camera, the light, the material's numbers and the shadow's view are worked out again only when something they depend on has changed */
    let C = this.cF;
    if (pch || !C || C.lay !== lay0 || C.w !== out.w || C.h !== out.h || C.mesh !== this.mesh || C.env !== this.env) {
      const cam = this.camera(P, out.w, out.h), L = this.lightU(P), m = this.current(P), E = this.env;
      const up = Math.abs(L.kd[1]) > .95 ? [0, 0, 1] : [0, 1, 0], R = cam.r * 1.25, ctr = cam.c;
      const LV = M4.look(ctr.map((v, k) => v + L.kd[k] * 7), ctr, up), shM = M4.mul(FXR.refl.ortho(-R, R, -R, R, .5, 14), LV), shOn = P.shadows ? 1 : 0;
      C = this.cF = { lay: lay0, w: out.w, h: out.h, mesh: this.mesh, env: E, cam, L, m, MU: this.matU(m, t), shM, shP: [shOn, 1 / this.SH, E.keySoft * P.shadowSoft * 2.2, .012], shOn, bgC: hex2lin(P.bgColor),
        rec: this.record(P.material) };
    }
    const cam = C.cam, L = C.L, m = C.m, MU = C.MU, shOn = C.shOn;
    MU.uPatP[3] = t;
    const tex = this.texFor(P, out.h);
    if (tex !== this.infoTex) {
      this.infoTex = tex;
      this.info(P);
    }
    /* 1 and 17: when nothing that shows has changed for two frames, nothing is drawn and the picture on the screen stays. Only two patterns move by
       themselves (ripples, and the glow in cracks). A frame is still drawn every two seconds, in case the browser has let go of the picture. */
    const pid = (PE_MAT_PATTERNS[m.pattern] || PE_MAT_PATTERNS.none).id, anim = (!tex && (pid === 19 || ((pid === 16 || pid === 30) && m.glow > 0))) || MU.uLkC[1] > 0;
    this.animWas = anim;
    if (!this.shapeReady(P, C, tex, TS.backT, now)) {
      if (!this.drawnAt)
        return this.blank(out);
      this.sigP = 1;
      this.stillNow = 1;
      return;
    }
    const ch = (this.sigP ? 1 : 0) | pch0 | this.sigChanged(out, t, anim, tex, mv, TS, lay0);
    this.sigP = 0;
    this.quiet = ch ? 0 : (this.quiet || 0) + 1;
    if ((F.still || (F.lib && this.libOpen())) && this.quiet >= 2 && !this.held() && !(this.wake > 0) && now - (this.drawnAt || 0) < 2000) {
      this.stillNow = 1;
      return;
    }
    this.stillNow = 0;
    this.drawnAt = now;
    if (this.wake > 0)
      this.wake--;
    const M = this.model(this.spinA);
    /* the key light's view of the shape, into the shadow map. 4: only when that view, the shape or its turn has changed (a ball looks the same turned) */
    if (shOn) {
      const a = this.mesh.geo.id === 'sphere' || this.mesh.geo.sym ? 0 : this.spinA, K = this.shK || (this.shK = new Float64Array(16));
      const hk = this.holeKey(P, m, MU, tex);
      let same = F.shKeep && this.shMesh === this.mesh && this.shA === a && this.shHole === hk;
      for (let i = 0; same && i < 16; i++)
        same = K[i] === C.shM[i];
      if (!same) {
        K.set(C.shM);
        this.shMesh = this.mesh;
        this.shA = a;
        this.shHole = hk;
        target(this.sh);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LESS);
        gl.depthMask(true);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(2, 4);
        if (!hk || !this.holeShadow(P, m, MU, tex, C, M)) {
          use(this.p.depth, { uVP: C.shM, uM: M });
          this.mesh.draw();
          if (hk)
            this.shHole = 'wait';
        }
        gl.disable(gl.POLYGON_OFFSET_FILL);
      }
    }
    const bgMode = this.skyMode(P), blur = .42, floorOn = P.floor && cam.eye[1] > .02;
    const O = { spin: this.spinA, M, back: TS.backT, shM: C.shM, shP: C.shP, tex, S: P, rec: C.rec, msaa: !!ms, main: 1 };
    this.before(P, C, MU, tex, O, w, h);
    /* v219 (mm_speed.js): the floor and the backdrop laid down apart, and kept while they do not change; only the shape's part of the screen has four samples */
    let lay = this.under ? this.under(P, C, MU, O, ms, rt, w, h, bgMode, blur, floorOn) : null;
    const laid = !!lay;
    if (!laid) {
      target(dst);
      gl.disable(gl.BLEND);
    }
    if (laid) { }
    else if (F.bgLast) {
      /* 7: the shape, then the floor, then the backdrop at the far end of the depth range: nothing is shaded and then covered */
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      lay = this.drawShape(this.mesh, m, MU, cam, L, dst, O);
      gl.disable(gl.CULL_FACE);
      if (floorOn)
        this.drawFloor(cam, L, C, m, bgMode, blur);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      gl.depthRange(1, 1);
      this.drawBg(cam, L, bgMode, C.bgC, blur);
      gl.depthRange(0, 1);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
    }
    else {
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      this.drawBg(cam, L, bgMode, C.bgC, blur);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (floorOn)
        this.drawFloor(cam, L, C, m, bgMode, blur);
      lay = this.drawShape(this.mesh, m, MU, cam, L, dst, O);
    }
    const flat = tex || (PE_MAT_PATTERNS[P.pattern] || {}).uv;
    this.layNow = flat ? (lay.tri ? 'from three sides' : `${+lay.rep[0].toFixed(2)} by ${+lay.rep[1].toFixed(2)} repeats`) : '';
    /* to the effect's target (stretched back up when fewer pixels were drawn) */
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    if (laid)
      this.finalBlit(P, rt, out);
    else if (ms) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.fb);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.fb);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      this.finalBlit(P, rt, out);
    }
    else {
      pass(this.fxaa, { uSrc: rt.T[0], uTx: [1 / w, 1 / h] }, out);
    }
    gl.bindVertexArray(quadVAO);
    gl.cullFace(gl.BACK);
    this.stat = `${this.mesh.geo.tris} triangles · ${2 + shOn + (m.trans > 0 || m.sss > 0 ? 1 : 0)} passes · ${ms ? 'MSAA ' + ms.n + 'x' : 'FXAA'}${tex ? ' · baked ' + tex.res + ' px' : ''}${this.layNow ? ' · ' + this.layNow : ''}` +
      `${this.fitNow ? ' · fitted shader' : ''}${tex && tex.cone && F.cone ? ' · cone map' : ''}${mv < 1 ? ' · ' + Math.round(mv * 100) + '% while ' + (drag ? 'dragging' : 'moving') : ''}`;
  },
  hud() {
    return this.stat || '';
  },
  /* where the key light is on screen (the shared post chain's light rays start there) */
  light(P) {
    if (!this.env || !this.mesh || !(state[this.id].post.rays > 0))
      return [.5, .5];
    const L = this.lightU(P), g = this.mesh.geo, VP = this.camera(P, rw, rh).VP, q = M4.xf(VP, [L.kd[0] * 40, g.centre[1] + L.kd[1] * 40, L.kd[2] * 40, 1]);
    return q[3] > 0 ? [q[0] / q[3] * .5 + .5, q[1] / q[3] * .5 + .5] : [.5, 1.4];
  },
  pointer(e, P) {
    if (e.first)
      return;
    this.mvAt = performance.now();
    P.orbit -= e.dx * 4.5;
    if (P.orbit > 6.3)
      P.orbit -= Math.PI * 2;
    if (P.orbit < -6.3)
      P.orbit += Math.PI * 2;
    P.tilt = clamp(P.tilt - e.dy * 2.4, -.05, 1.45);
    return ['orbit', 'tilt'];
  },
  zoom(f, P) {
    this.autoFit = false;
    this.mvAt = performance.now();
    P.camDist = clamp(P.camDist * f, this.mesh ? this.mesh.geo.near : 2.2, 14);
    return ['camDist'];
  },
  /* ---------- baked textures: the Parallax Texture Generator library, spoken to in its own message protocol ---------- */
  /* which texture this material shows now, or null for the shader pattern. While a finer one is being built, the nearest size already there. */
  texFor(P, viewH) {
    this.shown2 = null;
    const rec = this.record(P.material);
    if (P.texFrom === 'Shader pattern' || typeof PTG === 'undefined' || typeof PTG_MAKE === 'undefined' || !rec || !rec.ptg || (P.texFrom === 'Auto' && rec.ptgAuto === 0))
      return null;
    const base = rec.ptg + '|' + JSON.stringify(rec.ptgP || {}) + '|' + P.texSeed;
    let res = +P.texSize || 0;
    if (!res) {
      /* Auto: 512, then 1024 once one texel of the 512 would cover more than about a pixel and a half */
      if (this.autoKey !== base) {
        this.autoKey = base;
        this.autoRes = this.F && this.F.quick && !this.bakes.has(base + '@512') && !this.bakes.has(base + '@1024') ? 256 : 512;
      }
      if (this.autoRes === 256 && this.bakes.has(base + '@256'))
        this.autoRes = 512;
      const d = Math.max(.15, P.camDist - this.mesh.geo.near + .3), px = 2 * d * Math.tan(P.fov * Math.PI / 360) / Math.max(viewH || 600, 1);
      if (this.autoRes === 512 && P.tile / 512 > px * 1.6)
        this.autoRes = 1024;
      res = this.autoRes;
    }
    const key = base + '@' + res, now = performance.now();
    let B = this.bakes.get(key);
    if (!B && !this.bakeNow && this.bakeErrKey !== key)
      this.bake({ key, base, id: rec.ptg, P: { ...PTG.defaults(rec.ptg), ...(rec.ptgP || {}) }, seed: P.texSeed, res, main: P.texThread === 'Main thread' });
    if (!B)
      for (const b of this.bakes.values())
        if (b.base === base && (!B || Math.abs(b.res - res) < Math.abs(B.res - res)))
          B = b;
    if (B)
      B.used = now;
    this.shown2 = B || null;
    return B || null;
  },
  /* the library's catalogue: which biome a texture belongs to and how much crevice shading that biome bakes into the colour */
  ptgInfo() {
    if (!this.ptgCat) {
      const r = this.ptgLocal({ type: 'meta', id: 0 }), bio = {};
      for (const [name, ids] of r.biomes || [])
        for (const id of ids)
          bio[id] = name;
      this.ptgCat = { bio, cavity: r.cavity || {} };
    }
    return this.ptgCat;
  },
  /* the library on this thread: the same code the workers run, given a stand-in for the worker's own message port */
  ptgLocal(msg) {
    if (!this.ptgHere) {
      const port = {}, out = [];
      PTG_ALL.make(port, m => out.push(m));
      this.ptgHere = { port, out };
    }
    const H = this.ptgHere;
    H.out.length = 0;
    H.port.onmessage({ data: msg });
    const r = H.out.pop();
    if (!r || r.error)
      throw new Error(r ? r.error : 'the texture library gave no answer');
    return r;
  },
  /* up to four worker threads, each running the library (as the Parallax Texture Generator does) */
  ptgPool() {
    if (this.wk)
      return this.wk;
    const n = Math.max(1, Math.min(this.lowMem() ? 2 : 4, (navigator.hardwareConcurrency || 2) - 1));
    /* the texture library, and after it the last step of a bake (mm_fast.js: MM_FIN), which answers messages of its own type */
    const fin = `;(function(){const F=(${MM_FIN.toString()})(),o=self.onmessage;self.onmessage=function(e){const q=e.data;if(!q||q.type!=='mmFin')return o.call(self,e);` +
      `try{const r=F.fin(q);r.id=q.id;const t=[r.a.buffer,r.n.buffer,r.o.buffer];if(r.cone)t.push(r.cone.buffer);postMessage(r,t);}catch(err){postMessage({id:q.id,error:String(err&&err.message||err)});}};})();`;
    const url = URL.createObjectURL(new Blob([PTG_ALL.src() + fin], { type: 'text/javascript' }));
    const W = this.wk = { list: [], waits: new Map(), id: 0 };
    const fail = () => {
      /* a page that may not start workers: everything waiting is told, and is then done on this thread with the same result */
      this.noWorker = 1;
      const all = [...W.waits.values()];
      W.waits.clear();
      all.forEach(c => c.rej(new Error('worker')));
    };
    for (let i = 0; i < n; i++) {
      const w = new Worker(url);
      w.onmessage = e => {
        const c = W.waits.get(e.data.id);
        if (!c)
          return;
        W.waits.delete(e.data.id);
        if (e.data.error)
          c.rej(new Error(e.data.error));
        else
          c.res(e.data);
      };
      w.onerror = fail;
      W.list.push(w);
    }
    return W;
  },
  ptgCall(w, msg, hand) {
    const W = this.wk;
    return new Promise((res, rej) => {
      msg.id = ++W.id;
      W.waits.set(msg.id, { res, rej });
      w.postMessage(msg, hand || []);
    });
  },
  /* one set of maps: rows in bands (in parallel on the workers), heights stretched to the full range, then occlusion, normals and the height levels */
  async bakeMaps(job, main) {
    const N = job.res, gen = (y0, y1) => ({ type: 'gen', preset: job.id, P: job.P, seed: job.seed, N, y0, y1 });
    let parts, threads = 0;
    if (main) {
      parts = [];
      const step = Math.ceil(N / (N <= 256 ? 1 : 4));
      for (let y0 = 0; y0 < N; y0 += step) {
        await new Promise(r => setTimeout(r, 0));
        parts.push([y0, this.ptgLocal(gen(y0, Math.min(N, y0 + step)))]);
      }
    }
    else {
      const W = this.ptgPool(), k = N <= 128 ? 1 : W.list.length, step = Math.ceil(N / k), bands = [];
      for (let y0 = 0; y0 < N; y0 += step)
        bands.push([y0, Math.min(N, y0 + step)]);
      threads = bands.length;
      parts = await Promise.all(bands.map(async ([y0, y1], j) => [y0, await this.ptgCall(W.list[j], gen(y0, y1))]));
    }
    const alb = new Float32Array(N * N * 3), h = new Float32Array(N * N), r = new Float32Array(N * N), rig = PTG.rig.has(job.id), met = rig ? new Float32Array(N * N) : null, lit = rig ? new Float32Array(N * N) : null;
    for (const [y0, d] of parts) {
      if (rig) {
        met.set(d.m, y0 * N);
        lit.set(d.e, y0 * N);
      }
      alb.set(d.alb, y0 * N * 3);
      h.set(d.h, y0 * N);
      r.set(d.r, y0 * N);
    }
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < h.length; i++) {
      if (h[i] < lo)
        lo = h[i];
      if (h[i] > hi)
        hi = h[i];
    }
    /* as the tool does, the heights are stretched to use the whole range; but not by more than 8 times, so that a polished slab
       (marble, granite, terrazzo), whose heights barely differ, stays nearly flat instead of turning into deep relief */
    const k = hi > lo ? Math.min(1 / (hi - lo), 8) : 1;
    for (let i = 0; i < h.length; i++)
      h[i] = (h[i] - lo) * k;
    const pm = { type: 'post', h, N, D: PTG.rig.depth(job.id), nup: false };
    if (main)
      await new Promise(r2 => setTimeout(r2, 0));
    const post = main ? this.ptgLocal(pm) : await this.ptgCall(this.wk.list[0], pm);
    return { alb, r, occ: PTG.rig.shade(job.id, post.occ), nrm: post.nrm, mips: post.mips, threads, h, met, lit };
  },
  async bake(job) {
    const t0 = performance.now(), F = this.F || {};
    this.bakeNow = job;
    this.bakeErr = '';
    this.info();
    let main = job.main || this.noWorker || typeof Worker === 'undefined';
    try {
      /* 15: a set kept from an earlier visit is not baked again */
      const sk = F.keep ? 'bake|' + this.storeVer() + '|' + job.key : '';
      let K = sk ? await MM_STORE.get(sk) : null, threads = 0;
      const kept = !!(K && K.a && K.mips);
      if (!kept) {
        let M = null;
        try {
          M = await this.bakeMaps(job, main);
        }
        catch (e) {
          if (main)
            throw e;
          /* workers could not be used here: from now on the same work is done on this thread */
          main = true;
          this.noWorker = 1;
          M = await this.bakeMaps(job, true);
        }
        threads = M.threads;
        /* 11, 13: the bytes for the GPU and the cone map, on the worker when there is one */
        K = await this.finish(job.res, M, main, !!F.cone);
        K.rig = M.met ? 1 : 0;
        if (sk)
          MM_STORE.put(sk, { a: K.a, n: K.n, o: K.rig ? K.o : undefined, mips: K.mips, cone: K.cone, coneM: K.coneM, coneK: K.coneK, coneS: K.coneS, avg: K.avg }, job.res * job.res * 11);
      }
      /* 18: a big set goes to the GPU one texture a frame */
      const tx = F.slow && job.res >= 1024 ? await this.sendSlow(job.res, K) : this.sendNow(job.res, K);
      const cat = this.ptgInfo(), B = { ...tx, res: job.res, id: job.id, base: job.base, cav: cat.cavity[cat.bio[job.id]] || 0, ms: Math.round(performance.now() - t0), used: performance.now(), kept,
        where: main ? 'the main thread' : threads + (threads === 1 ? ' worker thread' : ' worker threads') };
      this.bakes.set(job.key, B);
      /* speed before memory: keep what was baked, until it adds up to more than about one 2048 and one 1024 set; then the least recently shown goes */
      const live = [...this.bakes.entries()].sort((a, b) => b[1].used - a[1].used);
      let texels = 0;
      for (const [k, b] of live) {
        texels += b.res * b.res;
        if (texels > (this.lowMem() ? 2.4e6 : 5.6e6) && k !== job.key) {
          this.texFree(b);
          this.bakes.delete(k);
        }
      }
    }
    catch (e) {
      this.bakeErr = String(e && e.message || e);
      this.bakeErrKey = job.key;
    }
    this.bakeNow = null;
    this.info();
  },
  /* the library's arrays as textures, at once (the small pictures use this; a bake goes through finish and send in mm_fast.js, the same bytes) */
  upload(N, M) {
    return this.sendNow(N, Object.assign(this.finL().fin({ N, alb: M.alb, r: M.r, occ: M.occ, nrm: M.nrm, met: M.met, lit: M.lit }), { mips: M.mips }));
  },
  /* ---------- the read-out, the library browser, the shader list ---------- */
  css() {
    if (document.getElementById('mmCss'))
      return;
    const st = document.createElement('style');
    st.id = 'mmCss';
    st.textContent = `#mmInfo{position:fixed;left:12px;top:50px;z-index:2;max-width:min(430px,calc(100vw - 24px));font:11px/1.45 'JetBrains Mono',monospace;color:#cfcbc5;text-shadow:0 1px 4px #000;pointer-events:none}
#mmInfo b{font:600 14px Inter,system-ui,sans-serif;color:#fff}#mmInfo i{color:var(--acc);font-style:normal}
.embed #mmInfo,.embed .mmBar,.mmBar[hidden]{display:none}
#mmInfo.mmS b{display:flex;align-items:center;min-height:52px;margin-right:var(--mms,0px)}#mmInfo.mmS b+br{display:none}
.mmBar{position:fixed;z-index:3;display:flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:#111218d9;border:1px solid var(--line);box-shadow:0 4px 18px #0008;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#mmNav{transform:translateX(-50%)}
#mmNav button[data-fav]{min-width:44px;font-size:20px;color:#cfcbc5}#mmNav button[data-fav].on{color:var(--acc)}#mmNav button[data-lib]{min-width:78px}#mmNav{touch-action:none}
#mmNav button[data-sky]{min-width:44px;color:#cfcbc5;padding:0;display:flex;align-items:center;justify-content:center}
#mmSky .mmc img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:8px;display:block;margin:0 0 6px}#mmSky .mmc{padding:6px}#mmSky .mmc.on{border-color:var(--acc)}
.mmFoc{display:flex;align-items:center;gap:12px;margin:4px 0 14px;color:#cfcbc5}.mmFoc input{flex:1;height:32px;accent-color:var(--acc)}
#mmInfo b{pointer-events:auto;touch-action:none}
#mmFind{width:100%;box-sizing:border-box;margin:0 0 12px;padding:11px 14px;border-radius:10px;border:1px solid var(--line);background:#0c0d12;color:#fff;font:500 16px Inter,system-ui,sans-serif}
#mmNone{margin:6px 2px;color:#a9a59f;font-size:13px}#mmNone:empty{display:none}
#mmLost{position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);z-index:20;max-width:300px;padding:16px 18px;border-radius:14px;border:1px solid var(--line);background:#111218;color:#fff;font:600 14px/1.45 Inter,system-ui,sans-serif}
.mmBar button{appearance:none;-webkit-appearance:none;border:0;background:none;color:#fff;font:600 24px/1 Inter,system-ui,sans-serif;min-width:48px;height:44px;border-radius:999px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;padding:0 0 3px}
.mmBar button[data-lib],.mmBar span{font:600 12px/1 'JetBrains Mono',monospace;color:#cfcbc5;white-space:nowrap;text-align:center}
.mmBar button[data-lib]{min-width:84px;padding:0 8px}.mmBar span{min-width:72px;padding:0 2px}
@media (hover:hover){.mmBar button:hover{background:#ffffff14}}
.mmBar button:active{background:var(--acc);color:#140900}
.mmBar button:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
#mmLib .box,#mmCat .box{width:min(880px,100%)}
.mmg{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px;position:sticky;top:-16px;background:#111218;padding:8px 0;z-index:1}
.mmg .btn{flex:none}
@media (max-width:720px){.mmg{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.mmg::-webkit-scrollbar{display:none}}
.mmgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.mmc{background:#191a21;border:1px solid var(--line);border-radius:10px;padding:6px 4px 5px;color:#d8dbe2;font:11px/1.25 Inter,system-ui,sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;position:relative}
.mmc.on{border-color:var(--acc)}.mmc .sw{width:72px;height:72px;border-radius:50%;display:block;overflow:hidden}.mmc .sw img{width:100%;height:100%;display:block}
.mmc small{color:var(--mut);font-size:10px}.mmc .x{position:absolute;right:3px;top:1px;color:#f99;font-size:14px;padding:2px 5px}
#mmCat details{border-top:1px solid var(--line);padding:4px 0}#mmCat summary{cursor:pointer;color:var(--acc);font-weight:600;padding:5px 0}
#mmCat .it{margin:5px 0;padding-left:8px;border-left:2px solid #ffffff18}#mmCat .it b{color:#fff}#mmCat .it small{display:block;color:var(--mut);font:10px 'JetBrains Mono',monospace}`;
    document.head.append(st);
  },
  info(P) {
    if (typeof cur === 'undefined' || cur !== this || typeof document === 'undefined')
      return;
    P = P || state[this.id].fx;
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.id = 'mmInfo';
      document.body.append(this.el);
    }
    this.el.hidden = false;
    const m = this.record(P.material) || {}, i = PE_MATLIB.index(P.material), n = v => Number(v).toLocaleString('en-US');
    const what = P.metal > .5 ? 'metal' : P.trans > .5 ? `clear · bends light ${(+P.ior).toFixed(3)}` : `ior ${(+P.ior).toFixed(2)}`;
    let tx = '';
    const B = this.shown2;
    if (P.texFrom !== 'Shader pattern' && m.ptg && !(P.texFrom === 'Auto' && m.ptgAuto === 0)) {
      const J = this.bakeNow;
      if (typeof PTG === 'undefined')
        tx = P.texFrom === 'Baked texture' ? '<br><i>baked textures need the texture library, which is not on this page: shader pattern shown</i>' : '';
      else if (B) {
        const lay = this.mesh ? this.layOf(P, m, this.mesh.geo, B) : null, how = !lay ? '' : lay.tri ? ' · laid from three sides' : ` · ${+lay.rep[0].toFixed(2)} by ${+lay.rep[1].toFixed(2)} repeats`;
        tx = `<br><i>texture "${B.id}" ${B.res} px${how} · ${B.kept ? 'kept from an earlier visit' : B.ms + ' ms on ' + B.where}${J ? ' · building ' + J.res + ' px…' : ''}</i>`;
      }
      else if (this.bakeErr)
        tx = '<br><i>texture failed: ' + this.bakeErr + '</i>';
      else
        tx = '<br><i>building the texture…</i>';
    }
    else if (P.texFrom === 'Baked texture')
      tx = '<br><i>no baked texture for this one: shader pattern shown</i>';
    this.el.innerHTML = `<b>${i >= 0 ? (i + 1) + ' · ' : ''}${P.material}</b><br>${m.group || 'My materials'} · ${what} · roughness ${(+P.rough).toFixed(2)}${P.pattern !== 'none' ? ' · ' + P.pattern : ''}<br>` +
      `${n(P.density)} kg/m³ · friction ${(+P.friction).toFixed(2)} · bounce ${(+P.bounce).toFixed(2)} · hit: ${P.hit}${tx}`;
    this.nav(P);
  },
  /* the quick controls on the screen. Bottom: previous, where this material is among the ones being stepped through, next. Top right: the shape, with an
     arrow each side. Made once; the words are brought up to date whenever the read-out is. */
  nav(P) {
    if (!this.navEl) {
      const bar = (id, html, act) => {
        const d = document.createElement('div');
        d.id = id;
        d.className = 'mmBar';
        d.innerHTML = html;
        d.addEventListener('click', e => {
          const b = e.target.closest('button');
          if (b)
            act(b);
        });
        /* a press on the controls is not the start of a drag on the view behind them */
        d.addEventListener('pointerdown', e => e.stopPropagation());
        document.body.append(d);
        return d;
      };
      const arrow = (d, what) => `<button type="button" data-d="${d}" aria-label="${what}" title="${what}">${d < 0 ? '\u2039' : '\u203a'}</button>`;
      this.navEl = bar('mmNav', arrow(-1, 'Previous material') + '<button type="button" data-lib aria-label="Open the library" title="Open the library"></button>' + arrow(1, 'Next material'), b => {
        if (b.dataset.d)
          this.step(+b.dataset.d);
        else
          this.openLibrary();
      });
      this.shapeEl = bar('mmShape', arrow(-1, 'Previous shape') + '<span aria-live="polite"></span>' + arrow(1, 'Next shape'), b => this.shapeStep(+b.dataset.d));
    }
    const pool = this.poolOf(P), i = pool.indexOf(P.material);
    this.navEl.querySelector('[data-lib]').textContent = (i < 0 ? '\u2013' : i + 1) + ' / ' + pool.length;
    this.navEl.hidden = P.navOn === false;
    this.shapeEl.hidden = P.shapeOn === false;
  },
  /* where they sit, each frame. Previous / Next: centred at the bottom of the part of the view the panel leaves free, above the status line and the Tweak
     button. The shape arrows: at its top right, on the line of the material's name, which keeps clear of them where the two could meet (a phone). */
  navPlace(P) {
    const d = this.navEl, s = this.shapeEl;
    if (!d)
      return;
    const navOn = P.navOn !== false, shapeOn = P.shapeOn !== false;
    if (d.hidden === navOn)
      d.hidden = !navOn;
    if (s.hidden === shapeOn)
      s.hidden = !shapeOn;
    this.panelSync(navOn, shapeOn);
    const Lc = this.layoutNow(), cv = Lc.cv, f = this.free || { x0: 0, x1: 1, y1: 1 };
    if (navOn) {
      const x = Math.round(cv.left + (f.x0 + f.x1) / 2 * cv.width), b = Math.round(Lc.vh - (cv.top + f.y1 * cv.height) + (f.y1 > .995 ? 56 : 10));
      const css = `left:${x}px;bottom:${b}px`;
      if (css !== this.navCss) {
        this.navCss = css;
        d.style.cssText = css;
      }
    }
    let room = 0;
    if (shapeOn) {
      const nm = P.shape.replace(/\s*\(.*\)$/, '');
      if (nm !== this.shapeNm) {
        this.shapeNm = nm;
        s.querySelector('span').textContent = nm;
        s.title = 'Shape: ' + P.shape;
        this.shapeW = 0;
      }
      if (!this.shapeW)
        this.shapeW = s.offsetWidth;
      const vw = Lc.vw, r = Math.round(vw - (cv.left + f.x1 * cv.width) + 12), css = `right:${r}px;top:${Math.round(cv.top + 50)}px`;
      if (css !== this.shapeCss) {
        this.shapeCss = css;
        s.style.cssText = css;
      }
      /* the read-out is at most 430 px wide from 12 px in: what of that would run under the arrows is kept off its first line */
      room = Math.max(0, Math.round(20 + Math.min(430, vw - 24) - (vw - r - this.shapeW)));
    }
    if (room !== this.infoRoom && this.el) {
      this.infoRoom = room;
      this.el.classList.toggle('mmS', room > 0);
      this.el.style.setProperty('--mms', room + 'px');
    }
  },
  /* what is on the screen is not in the panel as well: the Shape row is hidden there while the shape arrows show, and Previous / Next are panel
     buttons again while theirs are turned off. Looked up again only when the panel has been rebuilt. */
  panelSync(navOn, shapeOn) {
    if (typeof panel === 'undefined')
      return;
    const head = panel.firstElementChild;
    if (head !== this.panelHead) {
      this.panelHead = head;
      this.shapeRow = [...panel.querySelectorAll('.row')].find(r => r.firstElementChild && r.firstElementChild.textContent === 'Shape') || null;
      this.pn = null;
    }
    const row = this.shapeRow, want = shapeOn ? 'none' : '';
    if (row && row.style.display !== want)
      row.style.display = want;
    const have = !!(this.pn && this.pn[0].isConnected);
    if (have !== navOn)
      return;
    if (have) {
      this.pn.forEach(b => b.remove());
      this.pn = null;
      return;
    }
    const lib = panel.querySelector('.fxbtns .btn');
    if (!lib)
      return;
    this.pn = [['\u2039 Previous', -1], ['Next \u203a', 1]].map(([t, dir]) => {
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = t;
      b.onclick = () => this.step(dir);
      return b;
    });
    lib.after(...this.pn);
  },
  swatch(m) {
    const c = m.trans > .5 ? (m.absorb && m.absorb !== '#ffffff' ? m.absorb : '#cfe6ee') : m.glow > 0 ? m.emit : m.color;
    return `background:radial-gradient(circle at 34% 28%,#ffffff${m.metal > .5 || m.rough < .3 ? 'cc' : '55'} 0,#ffffff00 ${m.rough < .3 ? 22 : 45}%),radial-gradient(circle at 50% 45%,${c} 30%,#000 130%)`;
  },
  openLibrary(group) {
    const P = state[this.id].fx, L = PE_MATLIB;
    this.libGroup = group || this.libGroup || 'All';
    const groups = ['All', 'Favourites', 'Recent', ...L.groups, ...(this.custom.length ? ['My materials'] : [])];
    const all = [...L.list.map((m, i) => ({ ...L.defaults, ...m, rank: i + 1 })), ...this.custom.map(c => ({ ...L.defaults, ...c, mine: 1 }))];
    const show = all.filter(m => this.inPool(m, this.libGroup));
    if (this.libGroup === 'Recent')
      show.sort((a, b) => this.recent.indexOf(a.name) - this.recent.indexOf(b.name));
    const html = `<div class="mmg"><button class="btn pri" data-x>Close</button>${groups.map(g => `<button class="btn${g === this.libGroup ? ' on' : ''}" data-g="${g}">${g}${g === 'All' ? ' (' + all.length + ')' : ''}</button>`).join('')}</div>
<div class="mmgrid">${show.map(m => `<button class="mmc${m.name === P.material ? ' on' : ''}" data-m="${m.name.replace(/"/g, '&quot;')}"><span class="sw" style="${this.swatch(m)}">${this.thumbs.has(m.name) ? `<img src="${this.thumbs.get(m.name)}" alt="">` : ''}</span><span>${m.name}</span><small>${m.rank ? '#' + m.rank + ' · ' : ''}${m.group}</small>${m.mine ? '<span class="x" data-del="1" title="Remove">×</span>' : ''}</button>`).join('')}</div>`;
    const md = fxModal('mmLib', 'Material library · ' + L.list.length + ' known materials', html);
    md.querySelector('.body').onclick = e => {
      const g = e.target.closest('[data-g]'), c = e.target.closest('[data-m]');
      if (g)
        return this.openLibrary(g.dataset.g);
      if (!c)
        return;
      if (e.target.dataset.del) {
        this.removeMine(c.dataset.m);
        return this.openLibrary();
      }
      this.pick(c.dataset.m);
      md.hidden = true;
    };
    this.thumbWatch(md, show.map(m => m.name));
  },
  /* does this material show a baked texture when nothing is asked for (Surface from: Auto)? */
  autoTex(m) {
    return !!(m && m.ptg && m.ptgAuto !== 0 && typeof PTG !== 'undefined' && typeof PTG_MAKE !== 'undefined');
  },
  /* the texture settings a material starts with (what picking it puts in the panel), for drawing it without the panel */
  texS(m) {
    const meta = PTG.META.find(q => q.id === m.ptg), look = (meta && meta.look) || {};
    return { mapping: 'Auto', scale: m.scale, tile: look.tile || 1, parallax: Math.min(.15, look.depth || 0), nrmK: 1, pomFade: 4.5, pomMethod: 'Occlusion', pomSteps: 'Low (6 to 24)', selfShadow: true, pomSoft: .5,
      puddle: m.ptgPuddle || 0, wet: 0, grain: 0, aoK: 1, cavity: true, tint: m.ptgTint || 0, color: m.color, sss: m.sss };
  },
  /* a 128 px set of maps for each waiting picture, one at a time so the view's own bakes are not held up; handed to thumbStep to draw */
  async thumbBakes() {
    if (this.thumbBusy)
      return;
    this.thumbBusy = 1;
    try {
      while (this.thumbTQ.length) {
        const name = this.thumbTQ.shift(), m = this.record(name);
        this.thumbDoing = name;
        if (!m || this.thumbs.has(name))
          continue;
        const job = { id: m.ptg, P: { ...PTG.defaults(m.ptg), ...(m.ptgP || {}) }, seed: 7, res: 128 };
        let M = null;
        try {
          M = await this.bakeMaps(job, this.noWorker || typeof Worker === 'undefined');
        }
        catch (e) {
          try {
            this.noWorker = 1;
            M = await this.bakeMaps(job, true);
          }
          catch (e2) {
            M = null;
          }
        }
        this.thumbR.push([name, M]);
        this.thumbDoing = null;
      }
    }
    finally {
      this.thumbBusy = 0;
    }
  },
  /* small rendered balls for the browser: a few a frame while it is open, kept until the room changes */
  thumbFill() {
    const md = typeof document !== 'undefined' && document.getElementById('mmLib');
    if (md && !md.hidden)
      this.thumbQueue([...md.querySelectorAll('[data-m]')].map(b => b.dataset.m));
  },
  thumbStep(P) {
    if (!this.thumbQ.length && !this.thumbR.length && !this.thumbTQ.length)
      return;
    const md = document.getElementById('mmLib');
    if (!md || md.hidden) {
      this.thumbQ = [];
      this.thumbTQ = [];
      this.thumbR = [];
      return;
    }
    if (!this.thumbQ.length && !this.thumbR.length)
      return;
    const S = 144;
    if (!this.tb) {
      const tex = gl.createTexture(), fb = gl.createFramebuffer(), db = gl.createRenderbuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindRenderbuffer(gl.RENDERBUFFER, db);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, S, S);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.tb = { fb, w: S, h: S, tex, back: FXR.gbuffer(S, S, [{ filter: gl.NEAREST }]), ball: PE_SHAPES.upload(gl, PE_SHAPES.make('sphere', 1)), px: new Uint8Array(S * S * 4),
        cv: Object.assign(document.createElement('canvas'), { width: S, height: S }) };
      this.tb.cx = this.tb.cv.getContext('2d');
    }
    const T = this.tb, L = this.lightU({ ...P, envRot: 0 }), eye = [1.9, 2.25, 3.35], c = [0, 1, 0];
    const VP = M4.mul(M4.persp(.52, 1, .1, 30), M4.look(eye, c, [0, 1, 0])), cam = { eye, VP, IVP: null, c, r: 1 };
    /* 17: twice as many a frame while the scene behind is not being drawn */
    for (let k = 0; k < (this.F && this.F.lib ? 6 : 3) && (this.thumbQ.length || this.thumbR.length); k++) {
      /* a baked one that is ready goes first; one whose bake failed is drawn from its pattern */
      const ready = this.thumbR.shift(), name = ready ? ready[0] : this.thumbQ.shift(), m0 = this.record(name);
      if (!m0)
        continue;
      const m = { ...PE_MATLIB.defaults, ...m0 };
      let B = null;
      if (ready && ready[1]) {
        const cat = this.ptgInfo();
        B = { ...this.upload(128, ready[1]), res: 128, cav: cat.cavity[cat.bio[m.ptg]] || 0 };
      }
      target(T);
      gl.clearColor(.067, .07, .094, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      this.drawShape(T.ball, m, this.matU(m, 0), cam, L, T, { spin: .5, back: T.back, shM: VP, shP: [0, 0, 0, 0], out: 1, expo: P.envI > 0 ? 1.05 : 1, tex: B, S: B ? this.texS(m) : null });
      if (B)
        this.texFree(B);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb);
      gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, T.px);
      const im = T.cx.createImageData(S, S);
      for (let y = 0; y < S; y++)
        im.data.set(T.px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
      T.cx.putImageData(im, 0, 0);
      const url = T.cv.toDataURL('image/jpeg', .86);
      this.thumbs.set(name, url);
      this.thumbSave();
      const b = [...md.querySelectorAll('[data-m]')].find(x => x.dataset.m === name);
      if (b)
        b.querySelector('.sw').innerHTML = `<img src="${url}" alt="">`;
    }
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  },
  openCatalog() {
    const C = typeof MM_SHADER_CATALOG !== 'undefined' ? MM_SHADER_CATALOG : null;
    if (!C)
      return fxModal('mmCat', 'Material shaders', '<p>The shader list has not been generated (tools/mm_shader_scan.cjs).</p>');
    const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const html = `<p class="blurb">${esc(C.summary)}</p>` + C.families.map(F => {
      const its = C.items.filter(i => i.f === F.id);
      return its.length ? `<details><summary>${esc(F.name)} (${its.length})</summary><p class="blurb">${esc(F.note)}</p>${its.map(i => `<div class="it"><b>${esc(i.n)}</b> ${esc(i.d)}<small>${esc(i.w)}</small></div>`).join('')}</details>` : '';
    }).join('');
    fxModal('mmCat', `Material shaders found · ${C.items.length} of ${C.total} shader texts`, html);
  },
  openJson() {
    const P = state[this.id].fx, r = this.current(P), id = (this.record(P.material) || {}).id || 'mine.' + P.material.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const eng = PE_MATLIB.toEngine(r), txt = JSON.stringify({ id, ...r }, null, 1);
    const md = fxModal('mmJson', 'Material · ' + P.material, `<p class="blurb">The material as the library stores it. Paste one back and press Apply to load it.</p><textarea spellcheck="false" style="min-height:230px"></textarea>
<div class="btns"><button class="btn" data-a="apply">Apply</button><button class="btn" data-a="copy">Copy</button></div>
<p class="blurb" style="margin-top:12px">In the Game Engine the library's materials are known by id (GE.addObject({material:'${id}'})). The same material in the engine's own form:</p><textarea spellcheck="false" readonly style="min-height:90px"></textarea>`);
    const ta = md.querySelectorAll('textarea');
    ta[0].value = txt;
    ta[1].value = `MatMgr.define('${id}', ${JSON.stringify(eng)});`;
    md.querySelector('.body').onclick = async (e) => {
      const a = e.target.dataset && e.target.dataset.a;
      if (a === 'copy') {
        try {
          await navigator.clipboard.writeText(ta[0].value);
        }
        catch (err) {
          ta[0].select();
        }
      }
      if (a === 'apply') {
        try {
          const j = JSON.parse(ta[0].value);
          for (const k of this.KEYS)
            if (k in j)
              P[k] = k === 'emitMask' ? (typeof j[k] === 'number' ? this.MASKS[j[k]] || this.MASKS[0] : j[k]) : k === 'thin' ? !!j[k] : j[k];
          refresh(this.KEYS);
          save();
          this.info(P);
          md.hidden = true;
        }
        catch (err) {
          ta[0].value = 'Not valid JSON: ' + err.message + '\n\n' + ta[0].value;
        }
      }
    };
  }
};
CREDITS[0][1].push(['Material Manager', 'A shape tool (sphere, torus, cube, pyramid, plane), a library of 946 known materials and one material shader (GGX reflection, clear coat, sheen, thin film, light under the surface, two-surface refraction with Beer–Lambert tint, 21 solid patterns), five lighting rooms prefiltered on the GPU, and the Parallax Texture Generator\u2019s tileable maps drawn with that tool\u2019s parallax occlusion mapping (occlusion and relief walks, self-shadow, puddles), laid without a seam. Written for FX Lab. Metal reflectances, indices of refraction and densities are typical published values; the split-sum environment approximation is after Karis (2013, 2014) and the cloth sheen after Estevez and Kulla (2017).', '', 'Material Manager']);
