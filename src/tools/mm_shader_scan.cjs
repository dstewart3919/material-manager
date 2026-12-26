#!/usr/bin/env node
/* Material Manager · shader scan (tools/mm_shader_scan.cjs). Finds every piece of shader text in the FX Lab sources (the page shell, fxr_lib.js, new_effects*.js,
   the engine and the WebGPU engine), works out which of them shade a surface (a material), and says what each one does.
   Run from the folder that holds tools/ (src/):
     NODE_PATH=/opt/npm-tools/node_modules node tools/mm_shader_scan.cjs            writes engine/material_manager/mm_shader_catalog.js and ../docs/materials/shader-inventory.md
     NODE_PATH=/opt/npm-tools/node_modules node tools/mm_shader_scan.cjs --json F   also writes every shader found (material or not) to the file F
   How it decides: the source is parsed (acorn); every string or template with shader code in it is read; a fragment shader that names at least two lighting ideas
   (a normal against a light, Fresnel, roughness, a specular lobe, reflection, refraction, an environment map and so on) is a material shader. A shared piece of
   shader text (a "chunk") with a named lighting function counts too. Nothing here runs a shader: it reads text only. */
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const walk = require('acorn-walk');
const ROOT = path.dirname(__dirname);
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
/* ---- the sources, as [label, text, first line] ---- */
function sources() {
  const out = [];
  const h = rd('index.html');
  const M = '/* =====================================================================\n   ';
  const s0 = h.indexOf('<script>\n\'use strict\';') + 9;
  const a = h.indexOf(M + 'FXR — shared render library');
  const b = h.indexOf(M + 'EFFECT 1 — Fluid');
  const c = h.indexOf(M + '75–77 — NVIDIA particle-smoke');
  const d = h.indexOf(M + 'REGISTRY + STATE');
  const e = h.lastIndexOf('</script>');
  const ln = i => h.slice(0, i).split('\n').length;
  out.push(['index.html (core)', h.slice(s0, a), ln(s0)]);
  out.push(['index.html (effects 1 to 74)', h.slice(b, c), ln(b)]);
  out.push(['index.html (registry and UI)', h.slice(d, e), ln(d)]);
  out.push(['fxr_lib.js', rd('fxr_lib.js'), 1]);
  for (const f of fs.readdirSync(ROOT).filter(f => /^(new_effects\w+|sprite_lib|\w+_data|\w+_tex)\.js$/.test(f)).sort((x, y) => parseInt(x.replace(/\D+/, '')) - parseInt(y.replace(/\D+/, '')) || x.localeCompare(y)))
    out.push([f, rd(f), 1]);
  for (const m of JSON.parse(rd('engine/manifest.json')))
    if (fs.existsSync(path.join(ROOT, m.file)))
      out.push([m.file, rd(m.file), 1, m.system]);
  for (const m of JSON.parse(rd('engine-gpu/manifest.json')))
    out.push([m.file, rd(m.file), 1, 'webgpu']);
  return out;
}
/* ---- what makes text a shader, and a material shader ---- */
const GLSL = /\b(void\s+main\s*\(|gl_FragColor|gl_Position|@fragment|@vertex|\b(?:vec[234]|float|mat[234])\s+\w+\s*\([^)]*\)\s*\{)/;
const FEATURES = [
  ['ggx', /ggx|D_GGX|distribution_?ggx|NDF|trowbridge/i, 'GGX specular'],
  ['brdf', /\bF0\b|\bf0\b|schlick|fresnelSchlick|geometrySmith|V_Smith|visibility/i, 'Schlick Fresnel / Smith'],
  ['fresnel', /fresnel|\bfres\b|\bfre\b|rim\b|pow\(\s*1\.?0?\s*-\s*(?:max\()?\s*(?:abs\()?\s*dot\(/i, 'Fresnel or rim'],
  ['rough', /rough|gloss|shininess/i, 'roughness or gloss'],
  ['metal', /metal/i, 'metalness'],
  ['spec', /spec(?:ular)?\b|pow\(\s*max\(\s*dot\(\s*\w*[nNhH]\w*\s*,\s*\w*[hH]\w*\s*\)|blinn|phong/i, 'specular lobe'],
  ['diffuse', /NdotL|ndl\b|ndotl|lambert|diffuse|dot\(\s*[nN]\w*\s*,\s*-?\s*(?:u?[lL]\w*|sun\w*|uSun\w*|ld|lightDir\w*)\s*\)/, 'diffuse light'],
  ['albedo', /albedo|baseColor|base_color|\balb\b/i, 'base colour'],
  ['normalmap', /normalMap|tangent|TBN|perturbNormal|bump|dFdx\(|height.*normal|uNormal/i, 'bump or normal map'],
  ['reflect', /reflect\(/, 'reflection'],
  ['refract', /refract\(|\bior\b|IOR/, 'refraction'],
  ['env', /samplerCube|envMap|uEnv|skyColor\(|sky\(|irradiance|prefilter|sphericalHarm|\bSH\b|matcap/i, 'environment light'],
  ['sss', /subsurface|\bsss\b|translucen|wrap\s*\)|thickness|scatter/i, 'subsurface or translucency'],
  ['clearcoat', /clearcoat|clear_coat|coat\b/i, 'clear coat'],
  ['sheen', /sheen|velvet|charlie/i, 'cloth sheen'],
  ['aniso', /anisotrop|\baniso\b/i, 'anisotropy'],
  ['irid', /iridescen|thin.?film|interference/i, 'thin film'],
  ['emissive', /emissi|\bglow\b|blackbody|incandescen/i, 'emission'],
  ['shadow', /shadow/i, 'shadows'],
  ['ao', /\bao\b|occlusion/i, 'ambient occlusion'],
  ['parallax', /parallax|\bpom\b|heightScale/i, 'parallax'],
  ['triplanar', /triplanar/i, 'triplanar'],
  ['toon', /toon|\bcel\b|ramp|posterize/i, 'toon ramp'],
  ['dissolve', /dissolve|burn\s*edge|uCut\b|threshold/i, 'dissolve'],
  ['holo', /hologram|scanline/i, 'hologram'],
  ['caustic', /caustic/i, 'caustics'],
  ['water', /\bwater|\bfoam|wave/i, 'water'],
  ['lava', /lava|magma|molten|crust/i, 'lava'],
  ['ice', /\bice\b|frost|snow/i, 'ice or snow'],
  ['terrain', /splat|\blayer|biome|slope/i, 'terrain layers']
];
const LIGHT = new Set(['ggx', 'brdf', 'fresnel', 'rough', 'metal', 'spec', 'diffuse', 'albedo', 'normalmap', 'reflect', 'refract', 'env', 'sss', 'clearcoat', 'sheen', 'aniso', 'irid']);
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
function classify(text) {
  const t = strip(text);
  const feats = FEATURES.filter(f => f[1].test(t)).map(f => f[0]);
  const light = feats.filter(f => LIGHT.has(f)).length;
  const isV = /gl_Position|@vertex/.test(t);
  const isF = /gl_FragColor|out\s+vec4|layout\s*\(\s*location|\bo\s*=\s*vec4|@fragment|fragColor|outColor/.test(t) || (/void\s+main/.test(t) && !isV);
  const hasMain = /void\s+main\s*\(|@fragment|@vertex/.test(t);
  let stage = isF && isV ? 'both' : isF ? 'fragment' : isV ? 'vertex' : 'chunk';
  if (!hasMain)
    stage = 'chunk';
  const fnames = [...t.matchAll(/\b(?:vec[234]|float|mat[234]|void)\s+(\w+)\s*\(/g)].map(m => m[1]).filter(n => n !== 'main');
  const lightFn = fnames.filter(n => /brdf|pbr|ggx|light|shade|fresnel|spec|diffus|lambert|phong|env|sky|reflect|refract|sss|material|surface|irid|sheen|coat/i.test(n));
  let material = false;
  if (stage === 'fragment' || stage === 'both')
    material = light >= 2 && (feats.includes('diffuse') || feats.includes('spec') || feats.includes('ggx') || feats.includes('fresnel') || feats.includes('reflect') || feats.includes('refract') || feats.includes('env'));
  else if (stage === 'chunk')
    material = light >= 2 && lightFn.length > 0;
  const uniforms = [...new Set([...t.matchAll(/uniform\s+(?:lowp|mediump|highp)?\s*\w+\s+([^;]+);/g)].flatMap(m => m[1].split(',').map(x => x.trim().replace(/\[.*$/, ''))))];
  return { feats, light, stage, material, fnames: [...new Set(fnames)].slice(0, 40), lightFn: [...new Set(lightFn)], uniforms };
}
/* ---- walk one source ---- */
function nameOf(n) {
  if (!n)
    return '';
  if (n.type === 'Identifier')
    return n.name;
  if (n.type === 'Literal')
    return String(n.value);
  if (n.type === 'ThisExpression')
    return 'this';
  if (n.type === 'MemberExpression')
    return nameOf(n.object) + '.' + (n.computed ? '[' + nameOf(n.property) + ']' : nameOf(n.property));
  if (n.type === 'PrivateIdentifier')
    return '#' + n.name;
  return '';
}
function scanSource([label, text, line0, system]) {
  let ast;
  const found = [];
  try {
    ast = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'script', locations: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, allowHashBang: true });
  } catch (e) {
    return { label, error: e.message, found };
  }
  /* top-level effect objects: const X = { id:'..', name:'..' } and things made by a factory call */
  const idName = o => {
    if (!o || o.type !== 'ObjectExpression')
      return null;
    let id = null;
    let name = null;
    for (const p of o.properties) {
      if (p.type !== 'Property')
        continue;
      const k = nameOf(p.key);
      if (k === 'id' && p.value.type === 'Literal')
        id = p.value.value;
      if (k === 'name' && p.value.type === 'Literal')
        name = p.value.value;
    }
    return id && name ? { id, name } : null;
  };
  const seen = new Set();
  const visit = (node, anc) => {
    let raw = null;
    let includes = [];
    if (node.type === 'TemplateLiteral') {
      raw = node.quasis.map((q, i) => q.value.cooked + (node.expressions[i] ? '${' + text.slice(node.expressions[i].start, node.expressions[i].end) + '}' : '')).join('');
      includes = node.expressions.map(x => text.slice(x.start, x.end)).filter(x => x.length < 60);
    } else if (node.type === 'Literal' && typeof node.value === 'string')
      raw = node.value;
    if (raw == null || raw.length < 60 || !GLSL.test(raw))
      return;
    /* a template inside a template that was already taken is part of it */
    for (const a of anc)
      if (seen.has(a))
        return;
    seen.add(node);
    const chain = [];
    let eff = null;
    let top = '';
    for (let i = anc.length - 1; i >= 0; i--) {
      const a = anc[i];
      if (a === node)
        continue;
      if (a.type === 'VariableDeclarator')
        chain.push(nameOf(a.id));
      else if (a.type === 'Property' || a.type === 'MethodDefinition' || a.type === 'PropertyDefinition')
        chain.push(nameOf(a.key));
      else if (a.type === 'AssignmentExpression')
        chain.push(nameOf(a.left));
      else if (a.type === 'FunctionDeclaration' || a.type === 'ClassDeclaration')
        chain.push(nameOf(a.id));
      else if (a.type === 'CallExpression') {
        const c = nameOf(a.callee);
        if (c && !/^(frag|program|geProgram|geProgramLater|compile)$/.test(c) && c.length < 40)
          chain.push(c + '()');
      }
      if (!eff && a.type === 'ObjectExpression')
        eff = idName(a);
      if (i === 1 && (a.type === 'VariableDeclaration' || a.type === 'FunctionDeclaration' || a.type === 'ClassDeclaration' || a.type === 'ExpressionStatement'))
        top = a.type === 'VariableDeclaration' ? a.declarations.map(d => nameOf(d.id)).join(',') : a.type === 'ExpressionStatement' ? (a.expression.type === 'AssignmentExpression' ? nameOf(a.expression.left) : a.expression.type === 'CallExpression' ? nameOf(a.expression.callee) + '()' : '') : nameOf(a.id);
    }
    const c = classify(raw);
    found.push({ file: label, system: system || '', line: line0 + node.loc.start.line - 1, len: raw.length, top, chain: chain.filter(Boolean).slice(0, 6), effect: eff, includes: [...new Set(includes)].slice(0, 12), ...c, head: strip(raw).replace(/\s+/g, ' ').slice(0, 160) });
  };
  walk.fullAncestor(ast, visit);
  return { label, found };
}
/* ---- from the raw list to the catalogue: which are material shaders, what family, what to call them ---- */
const FAMILIES = [
  ['pbr', 'Physically based (GGX, metal and roughness)', 'A measured-style surface: a GGX highlight, metalness and roughness, usually an environment map. The nearest relatives of the Material Manager\'s own shader.'],
  ['glass', 'Glass, crystal and refraction', 'Light bends through the object: refraction, often with reflection on top and a tint inside.'],
  ['water', 'Water and other liquids', 'A liquid surface: Fresnel reflection, refraction or depth tint, waves, foam.'],
  ['lava', 'Lava, fire and surfaces that glow', 'A dark crust with glowing cracks, molten rock, embers: the surface gives off light.'],
  ['ice', 'Ice, frost and snow', 'Frozen surfaces: cracks, frost creeping over an object, snow cover.'],
  ['soft', 'Soft, see-into and cloth (subsurface, jelly, sheen, coat)', 'Light goes into the body or catches fibres: skin-like scattering, jelly, velvet sheen, a clear coat.'],
  ['plant', 'Plants, bark and leaves', 'Leaves that let light through, bark, grass, baked plant sprites.'],
  ['terrain', 'Ground, rock, roads and props', 'The world\'s solid things: layered ground textures, rocks, roads, buildings, placed objects.'],
  ['fx', 'Surface effects on an object', 'An effect drawn on a shape\'s surface rather than a material in the usual sense: shields, dissolve, hologram, electricity, corruption. Each is a piece of shader text the object-effect framework drops into its own shader.'],
  ['lit', 'Classic lit surfaces (diffuse and a highlight)', 'A simple lighting model: a diffuse term, often a Blinn-Phong highlight or a Fresnel rim. Mostly the scenery behind an effect.'],
  ['piece', 'Shared lighting pieces', 'Shader text other shaders are built from: light loops, shadow lookups, the reflection maths, emissive maps.']
];
/* shader constants that sit outside their effect's object: which effect they belong to */
const ALIAS = [[/^SB_/, 'Soft-Body Drop'], [/^SC_/, 'Silk Cocoons'], [/^GC_/, 'Glow Cube'], [/^NS_/, 'Neural Sphere'], [/^RS_/, 'Rune Shield'], [/^WJ_/, 'Jelly Blue Whale'], [/^CS_GLSL/, 'Cloud Surfing'],
  [/^BRW/, 'Burrow (Codevember #27)'], [/^BOLT/, 'Bolt (Codevember #21)'], [/^SHATTER/, 'Shatter (Codevember #2)'], [/^CVK$/, 'FX Lab mesh renderer'], [/^CVA$/, 'Codevember compatibility layer'],
  [/^RL_COMMON/, 'Reflection Lab'], [/^QKR$/, 'three.quarks renderer'], [/^stageBG$/, 'Spell stage backdrop']];
const PORT_FILES = /^new_effects(44|45|46|47|47x|48|50|52|53|56)\.js$/;
function dayNames() {
  const out = {}, rd2 = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', f), 'utf8'));
  try {
    for (const d of rd2('cvdays.json'))
      out['CVD' + d.day] = d.tag + ' ' + d.name;
  } catch (e) { }
  for (const [f, pre] of [['coll_g26.json', 'G26D'], ['coll_c22.json', 'C22D'], ['coll_g23.json', 'G23D']])
    try {
      for (const d of rd2(f).days || [])
        out[pre + d.day] = d.tag + ' ' + d.name;
    } catch (e) { }
  return out;
}
function catalogue(all) {
  const DN = dayNames(), items = [], seen = new Map();
  const title = s => s.replace(/_/g, ' ').replace(/\b(fs|FS)\b/g, '').trim();
  for (const x of all) {
    const chain = x.chain.join(' '), label = (x.file + ' ' + x.top + ' ' + chain + ' ' + (x.effect ? x.effect.name : '')).toLowerCase(), eng = x.file.startsWith('engine');
    const fxChunk = x.stage === 'chunk' && x.chain[0] === 'glsl' && /objectFX\(\)|OrbFx|GE_ORBFX/.test(chain);
    const piece = x.stage === 'chunk' && !fxChunk && (x.material || (x.light >= 2 && x.len > 300) || /^GE_(LAMP|SPOT|CLUST|EM|TEM|PROBE|FXC|RT_SHADE|SEASUN)|LIT_GLSL|RL_COMMON|rockMetalGLSL|^brdf$/.test(x.top + ' ' + x.chain[0]));
    if (!(x.material && x.stage !== 'chunk') && !fxChunk && !piece)
      continue;
    const F = x.feats, has = k => F.includes(k);
    let fam = 'lit';
    if (fxChunk)
      fam = 'fx';
    else if (piece)
      fam = 'piece';
    else if (/lava|magma|volcano|ember|fire orb|molten/.test(label) && (has('lava') || has('emissive')))
      fam = 'lava';
    else if (/(^|[^a-z])ice([^a-z]|$)|frost|snow|freeze|glacier/.test(label))
      fam = 'ice';
    else if (has('ggx') && has('metal'))
      fam = 'pbr';
    else if (/water|ocean|\bsea|wave|fluid|falls|faucet|liquid|flip|ink|tank/.test(label) && (has('fresnel') || has('reflect') || has('refract')))
      fam = 'water';
    else if (/plant|leaf|leaves|bark|tree|grass|veg|moss|kelp|feather/.test(label))
      fam = 'plant';
    else if (has('refract'))
      fam = 'glass';
    else if ((has('sss') || has('sheen') || has('clearcoat')) && !has('metal'))
      fam = 'soft';
    else if (has('ggx') || (has('brdf') && has('rough')) || (has('rough') && has('metal')))
      fam = 'pbr';
    else if (eng && /terrain|roads|rocks|props|planet|interiors|holes|stream|entities|vehicles|net|living|models|player/.test(x.file))
      fam = 'terrain';
    /* a name a person can find: the effect, or the day of a ported set, or the engine system and its program */
    const day = (x.top.match(/^(CVD|G26D|C22D|G23D)\d+/) || [])[0], key = x.chain.find(c => !/^(this\.p|init|main|draw|glsl|objectFX\(\)|methods|prog|program|pr|progs|build)$|\(\)$/.test(c) && c !== x.top && !(x.effect && c === x.top)) || '';
    let n;
    if (x.effect)
      n = x.effect.name + (key && !fxChunk ? ' · ' + title(key.replace(/^this\.(p\.)?/, '')) : '');
    else if (day)
      n = (DN[day] || day) + (x.chain[0] ? ' · ' + title(x.chain[0]) : '');
    else if (eng)
      n = x.file.replace(/^engine(-gpu)?\//, '').replace(/\.js$/, '') + ' · ' + title((x.top || x.chain[0] || '').replace(/^GE_PROG\./, '').replace(/^Predator\.part\(\)$/, x.chain[0] || '') || x.chain[0] || 'shader');
    else {
      const t0 = x.top || x.chain[0] || 'shader', al = ALIAS.find(q => q[0].test(t0));
      n = (al ? al[1] + ' · ' : '') + title(t0) + (x.chain[0] && x.chain[0] !== x.top ? ' · ' + title(x.chain[0]) : '');
    }
    const names = Object.fromEntries(FEATURES.map(f => [f[0], f[2]]));
    const d = F.filter(f => LIGHT.has(f) || ['emissive', 'shadow', 'ao', 'parallax', 'triplanar', 'toon', 'dissolve', 'holo', 'caustic'].includes(f)).map(f => names[f]).join(', ');
    const kind = eng ? 'engine' : PORT_FILES.test(x.file) ? 'port' : 'effect';
    /* the same text used in several places (a ported set repeats its shared shaders in every day) is listed once */
    const sig = x.len + '|' + x.head.slice(0, 90);
    const prev = seen.get(sig);
    if (prev) {
      prev.also++;
      continue;
    }
    const it = { n: n.replace(/\s+/g, ' ').slice(0, 90), f: fam, d, w: x.file + ':' + x.line, k: kind, also: 0, len: x.len };
    seen.set(sig, it);
    items.push(it);
  }
  const order = { engine: 0, effect: 1, port: 2 };
  items.sort((a, b) => FAMILIES.findIndex(f => f[0] === a.f) - FAMILIES.findIndex(f => f[0] === b.f) || order[a.k] - order[b.k] || a.n.localeCompare(b.n));
  return items;
}
function writeOut(all, items) {
  const by = k => items.filter(i => i.k === k).length, frag = all.filter(x => x.stage === 'fragment' || x.stage === 'both').length;
  const summary = `${all.length} pieces of shader text were read (${frag} fragment shaders). ${items.length} of them shade a surface: ${by('engine')} in the engine, ${by('effect')} in the effects, ${by('port')} in the ported demo sets and their renderer. The rest are particles, simulations, screen passes, skies and vertex shaders.`;
  const cat = { generated: 'tools/mm_shader_scan.cjs', total: all.length, summary, families: FAMILIES.map(([id, name, note]) => ({ id, name, note })),
    items: items.map(i => ({ n: i.n, f: i.f, d: i.d + (i.also ? ` (used ${i.also + 1} times)` : ''), w: i.w, k: i.k })) };
  const js = `/* =====================================================================
   Predator Engine · material manager · every material shader found (material_manager/mm_shader_catalog.js): MM_SHADER_CATALOG. v207.
   GENERATED by tools/mm_shader_scan.cjs from the effect and engine sources; do not edit, run the tool again. No system in here: a list only.
   items: n name · f family · d what it does · w file:line · k engine | effect | port. The Material Manager's "Shaders found" button shows it.
   ===================================================================== */
const MM_SHADER_CATALOG = ${JSON.stringify(cat, null, 0).replace(/\},\{"n"/g, '},\n{"n"').replace(/"items":\[/, '"items":[\n').replace(/"families":\[/, '"families":[\n').replace(/\},\{"id"/g, '},\n{"id"')};
`;
  fs.writeFileSync(path.join(ROOT, 'engine/material_manager/mm_shader_catalog.js'), js);
  const md = ['# Material shaders in FX Lab and the Predator Engine', '', 'Generated by `src/tools/mm_shader_scan.cjs` (run it again after adding effects or systems). The same list is in the Material Manager under **Shaders found**.', '', summary, '',
    'How a shader is judged: the source is parsed, every string with shader code in it is read, and a fragment shader that names at least two lighting ideas (a normal against a light, Fresnel, roughness, a highlight, reflection, refraction, an environment map) counts as a material shader. Pieces of shared shader text with lighting in them, and the surface snippets of the object effects, are listed too.', '',
    '| Family | Engine | Effects | Ports | All |', '|---|---:|---:|---:|---:|'];
  for (const [id, name] of FAMILIES) {
    const its = items.filter(i => i.f === id);
    md.push(`| ${name} | ${its.filter(i => i.k === 'engine').length} | ${its.filter(i => i.k === 'effect').length} | ${its.filter(i => i.k === 'port').length} | ${its.length} |`);
  }
  md.push(`| **Total** | ${by('engine')} | ${by('effect')} | ${by('port')} | ${items.length} |`, '');
  for (const [id, name, note] of FAMILIES) {
    const its = items.filter(i => i.f === id);
    if (!its.length)
      continue;
    md.push(`## ${name} (${its.length})`, '', note, '');
    for (const [k, t] of [['engine', 'Engine'], ['effect', 'Effects'], ['port', 'Ported demo sets and their renderer']]) {
      const sub = its.filter(i => i.k === k);
      if (!sub.length)
        continue;
      md.push(`### ${t}`, '', '| Shader | What it does | Where |', '|---|---|---|');
      for (const i of sub)
        md.push(`| ${i.n.replace(/\|/g, '/')} | ${i.d}${i.also ? ` (used ${i.also + 1} times)` : ''} | \`${i.w}\` |`);
      md.push('');
    }
  }
  fs.mkdirSync(path.join(ROOT, '../docs/materials'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, '../docs/materials/shader-inventory.md'), md.join('\n'));
  return summary;
}
if (require.main === module) {
  const all = [];
  const errs = [];
  for (const s of sources()) {
    if (/mm_shader_catalog\.js$/.test(s[0]))
      continue;
    const r = scanSource(s);
    if (r.error)
      errs.push(r.label + ': ' + r.error);
    all.push(...r.found);
  }
  const ji = process.argv.indexOf('--json');
  if (ji > 0)
    fs.writeFileSync(process.argv[ji + 1], JSON.stringify(all));
  const items = catalogue(all);
  console.log(writeOut(all, items));
  for (const [id, name] of FAMILIES)
    console.log('  ' + String(items.filter(i => i.f === id).length).padStart(4) + '  ' + name);
  if (errs.length)
    console.log('could not parse: ' + errs.join('; '));
}
module.exports = { sources, scanSource, classify, catalogue, FEATURES, FAMILIES };
