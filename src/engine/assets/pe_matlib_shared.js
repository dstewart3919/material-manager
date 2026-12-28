/* =====================================================================
   Predator Engine · assets · the material library (assets/pe_matlib_shared.js): PE_MATLIB. v226.  @after engine/assets/pe_material_mgr.js
   Nine hundred and forty-six known materials. The first hundred are in order of how common they are; 101 to 300 and then 301 to 946 are by family (roads and paving, walls and
   roofs, metals, stone, wood and so on), the more common of each first. Every texture of the Parallax Texture Generator has a material here.
   For each: what it looks like (colour, metal or not, roughness, how it bends and tints light,
   clear coat, cloth sheen, light under the surface, glow, a surface pattern) and what it is like to touch and hit (density, friction, bounce, hit sound class).
   No system in here and nothing runs at load beyond building the table: the engine's material manager, the Material Manager mode, a tool or a worker can read it.
   A material (every field has a default, PE_MATLIB.defaults):
   id 'group.name' · name · group · color '#rrggbb' (what you see: the base colour; for a metal, the colour of its reflection)
   metal 0..1 · rough 0..1 · ior (index of refraction; sets how strongly a non-metal reflects, and how much a clear one bends light) · spec 0..1
   coat, coatRough   a clear layer on top (car paint, varnish, lacquer)        sheen, sheenColor   the soft edge glow of cloth
   sss, sssColor     light that goes in and comes out nearby (skin, wax, milk, marble, snow)
   trans 0..1, absorb '#rrggbb', depth, disp, thin   see-through: how much, the colour light takes on after `depth` metres inside, colour fringes, a thin shell
   emit '#rrggbb', glow, emitMask (0 all over, 1 in the pattern's cracks, 2 where the second colour is not)   light the material gives off
   aniso -1..1       highlights stretched along the brushing        film 0..1, filmNm   a thin film's rainbow (soap bubble, pearl)
   pattern, scale, amount, variant, bump, color2, rough2, metal2   the surface pattern (engine/material_manager/pe_mat_glsl_shared.js lists them) and its second colour
   ptg               the matching texture of the Parallax Texture Generator library (PTG), when there is one: tileable colour, height, roughness, normal and
   occlusion maps for close-up relief. ptgP: the texture's own settings where they differ from its defaults (which brick, which wood).
   ptgIso 1: the texture has no direction or grid, so it can be laid from three sides without a visible join (round shapes).
   ptgAuto 0: the match is there to choose but is not used unasked. ptgMetal: metal 0..1 under the texture when not the material's own.
   ptgTint 0..1: how far the texture's overall colour is pulled to the material's (where the nearest texture is the wrong colour).
   ptgPuddle 0..0.6: water standing in the texture's low parts, for surfaces that are partly water (a pond, wet mud, melting snow).
   density kg/m3 · friction · bounce (restitution) · frictionRule, bounceRule (how two materials combine, as in the Roll Pit physics core) · hit (impact class)
   Numbers are typical published values (reflectance of metals, index of refraction, density); friction and bounce are typical game values, not measurements.
   PE_MATLIB.list / groups / defaults           PE_MATLIB.get(id or name) -> the material with every field filled, or null
   PE_MATLIB.inGroup(group)                     PE_MATLIB.lin(hex) -> [r,g,b] linear
   PE_MATLIB.toEngine(m)   the engine's named-material form {color, rough, metal, mirror, emissive, params}     PE_MATLIB.phys(m)   the physics core's form
   ===================================================================== */
const PE_MATLIB = (() => {
  const G = { M: 'Metal', S: 'Stone and masonry', W: 'Wood', P: 'Plastic and rubber', C: 'Glass and gems', L: 'Liquid, ice and snow', F: 'Fabric and leather', N: 'Ground and plants', O: 'Organic', X: 'Paint and special', R: 'Roads and paving',
    B: 'Walls and roofs', I: 'Interior finishes', A: 'Skin and creatures', V: 'Vehicles and armour', K: 'Spacecraft', T: 'Rig and hull detail' };
  const defaults = { metal: 0, rough: .5, ior: 1.5, spec: 1, coat: 0, coatRough: .06, sheen: 0, sheenColor: '#ffffff', sss: 0, sssColor: '#ffffff', trans: 0, absorb: '#ffffff', depth: 1, disp: 0, thin: 0,
    emit: '#000000', glow: 0, emitMask: 0, aniso: 0, film: 0, filmNm: 380, pattern: 'none', scale: 1, amount: .5, variant: 0, bump: .5, color2: '#808080', rough2: -1, metal2: -1, ptg: '', ptgP: null, ptgIso: 0, ptgAuto: 1, ptgMetal: -1, ptgTint: 0, ptgPuddle: 0,
    layer: 0, layColor: '#d08030', layThick: .6, layRough: .05, layMilk: 0, layUneven: .3, lob2: 0, lobRough: .5, edge: '#ffffff', shade: 'Normal', mixWith: 'None', mixHow: 'Patches', mixAmt: .5, mixSize: 1, mixSoft: .15, move: 'Still', moveAmt: .5, moveSpeed: 1, raise: 0, dissolve: 0, disColor: '#ff7a18', disSize: 1, heat: 0, rim: 0, rimColor: '#40b0ff', micro: 0, retro: 0, backOn: false, backColor: '#c8402a', noRepeat: false, decal: 'None', decColor: '#f2c21a', decSize: 1, decWear: .15, toonSteps: 3, toonInk: .5, roomsLit: .55, strands: 0, strLen: .35, strCurl: .2, strDroop: .7, strWide: 1,
    density: 1000, friction: .5, bounce: .3, frictionRule: 'average', bounceRule: 'average', hit: 'concrete' };
  const list = [];
  const M = (id, name, g, color, o) => list.push({ id, name, group: G[g], color, ...o });
  /* ---- 1 to 20: what most things are made of ---- */
  M('metal.steel', 'Steel (brushed)', 'M', '#c4c6c7', { metal: 1, rough: .34, aniso: .55, pattern: 'brushed', amount: .5, bump: .3, density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  M('stone.concrete', 'Concrete', 'S', '#a09e98', { rough: .9, pattern: 'speckle', color2: '#6c6a66', amount: .3, bump: .55, ptg: 'formwork', density: 2400, friction: .9, bounce: .15 });
  M('wood.oak', 'Oak', 'W', '#b98f5a', { rough: .62, pattern: 'wood', color2: '#7d5b36', amount: .65, bump: .35, ptg: 'floorboards', density: 750, friction: .6, bounce: .3, hit: 'wood' });
  M('glass.window', 'Window glass', 'C', '#ffffff', { rough: 0, ior: 1.52, trans: 1, absorb: '#f1f9f5', depth: 2, density: 2500, friction: .4, bounce: .6, hit: 'glass' });
  M('plastic.abs', 'Plastic, glossy (ABS)', 'P', '#c9242b', { rough: .22, ior: 1.53, density: 1050, friction: .45, bounce: .5, hit: 'plastic' });
  M('metal.aluminium', 'Aluminium (brushed)', 'M', '#f5f6f6', { metal: 1, rough: .3, aniso: .5, pattern: 'brushed', amount: .4, bump: .25, density: 2700, friction: .45, bounce: .35, hit: 'metal' });
  M('stone.brick', 'Red brick', 'S', '#9a4b36', { rough: .92, pattern: 'brick', color2: '#b7b0a2', rough2: .96, bump: .8, ptg: 'brickwall', density: 1900, friction: .8, bounce: .15 });
  M('rubber.tyre', 'Rubber (tyre)', 'P', '#1c1c1d', { rough: .82, ior: 1.52, pattern: 'pitted', amount: .2, scale: 1.5, bump: .3, ptg: 'tyre', density: 1150, friction: 1, bounce: .7, hit: 'rubber' });
  M('liquid.water', 'Water', 'L', '#ffffff', { rough: 0, ior: 1.333, trans: 1, absorb: '#e3f5f9', depth: 2, pattern: 'ripples', bump: .25, density: 1000, friction: .05, bounce: 0, hit: 'water' });
  M('wood.pine', 'Pine', 'W', '#e0bd82', { rough: .66, pattern: 'wood', color2: '#b98c50', scale: .7, amount: .55, bump: .3, ptg: 'floorboards', ptgP: { wood: 'pine', gloss: .2 }, density: 500, friction: .6, bounce: .3, hit: 'wood' });
  M('metal.stainless', 'Stainless steel (polished)', 'M', '#cfcdc9', { metal: 1, rough: .1, density: 8000, friction: .5, bounce: .4, hit: 'metal' });
  M('stone.asphalt', 'Asphalt', 'S', '#39393b', { rough: .93, pattern: 'speckle', color2: '#77777a', amount: .35, scale: 1.8, bump: .7, ptg: 'blackice', ptgP: { cover: 0, rime: 0 }, ptgIso: 1, density: 2300, friction: .9, bounce: .1 });
  M('plastic.pp', 'Plastic, matte (polypropylene)', 'P', '#2f66ad', { rough: .58, ior: 1.49, pattern: 'pitted', amount: .1, scale: 2.5, bump: .15, density: 905, friction: .4, bounce: .45, hit: 'plastic' });
  M('fabric.cotton', 'Cotton', 'F', '#e8e4dc', { rough: .92, sheen: .35, pattern: 'weave', color2: '#d8d3c8', bump: .5, ptg: 'burlap', ptgP: { cloth: 'canvas', threads: 36, gaps: .1, fuzz: .35 }, ptgTint: 1, density: 500, friction: .6, bounce: .1, hit: 'cloth' });
  M('fabric.leather', 'Leather', 'F', '#6e4024', { rough: .52, coat: .12, coatRough: .3, pattern: 'leather', color2: '#3c2212', amount: .5, bump: .3, ptg: 'leather', ptgP: { stitch: 'no' }, ptgIso: 1, density: 860, friction: .6, bounce: .2, hit: 'cloth' });
  M('organic.paper', 'Paper', 'O', '#f2f0e8', { rough: .93, sss: .35, sssColor: '#fff6e4', pattern: 'pitted', amount: .08, scale: 3, bump: .12, density: 800, friction: .5, bounce: .1, hit: 'cloth' });
  M('stone.ceramic_tile', 'Ceramic tile (glazed)', 'S', '#f1efe8', { rough: .07, ior: 1.52, pattern: 'tiles', color2: '#989389', rough2: .9, bump: .6, ptg: 'tiles', density: 2300, friction: .5, bounce: .3, hit: 'ceramic' });
  M('metal.copper', 'Copper', 'M', '#fad0c0', { metal: 1, rough: .2, density: 8960, friction: .5, bounce: .35, hit: 'metal' });
  M('ground.sand', 'Sand', 'N', '#d3bb8e', { rough: .93, pattern: 'grains', color2: '#a98d62', amount: .4, bump: .5, ptg: 'sand', density: 1600, friction: .6, bounce: .02, hit: 'dirt' });
  M('ground.soil', 'Soil', 'N', '#513c2b', { rough: .95, pattern: 'grains', color2: '#2c2017', scale: .6, amount: .6, bump: .8, ptg: 'rocky', ptgIso: 1, ptgTint: .6, density: 1300, friction: .7, bounce: .05, hit: 'dirt' });
  /* ---- 21 to 45: common, a little more particular ---- */
  M('metal.iron_cast', 'Cast iron', 'M', '#9c9c9f', { metal: 1, rough: .62, pattern: 'pitted', amount: .35, bump: .5, ptg: 'manhole', ptgAuto: 0, ptgMetal: 0, density: 7200, friction: .6, bounce: .3, hit: 'metal' });
  M('stone.granite', 'Granite (polished)', 'S', '#9a9391', { rough: .22, ior: 1.55, pattern: 'speckle', color2: '#26262a', amount: .65, scale: 2.2, bump: .05, ptg: 'granite', ptgIso: 1, density: 2700, friction: .6, bounce: .2 });
  M('stone.marble', 'Marble', 'S', '#efebe5', { rough: .16, ior: 1.49, sss: .25, sssColor: '#f3e7d6', pattern: 'veins', color2: '#8a8f98', amount: .6, bump: 0, ptg: 'marble', ptgP: { tiles: 1 }, ptgIso: 1, density: 2700, friction: .5, bounce: .2 });
  M('metal.rust', 'Rusted iron', 'M', '#b9bbbd', { metal: 1, rough: .5, pattern: 'patches', color2: '#7b3b1d', rough2: .92, metal2: 0, amount: .6, bump: .7, ptg: 'chippedpaint', ptgP: { base: 'metal', chip: 1, grime: 0 }, ptgIso: 1, ptgMetal: 0, density: 7000, friction: .7, bounce: .2, hit: 'metal' });
  M('paint.wall', 'Wall paint (matte)', 'X', '#efede6', { rough: .94, pattern: 'pitted', amount: .05, scale: 1.2, bump: .2, density: 1300, friction: .6, bounce: .15 });
  M('metal.brass', 'Brass', 'M', '#f1dc9e', { metal: 1, rough: .22, density: 8500, friction: .45, bounce: .35, hit: 'metal' });
  M('organic.cardboard', 'Cardboard', 'O', '#b28d60', { rough: .94, pattern: 'pitted', color2: '#8e6e46', amount: .2, scale: 2, bump: .25, density: 700, friction: .55, bounce: .1, hit: 'cloth' });
  M('ice.ice', 'Ice', 'L', '#f4fbff', { rough: .1, ior: 1.31, trans: .9, absorb: '#c6e6f4', depth: 1.5, sss: .2, sssColor: '#dff3ff', pattern: 'veins', color2: '#ffffff', amount: .3, scale: 1.6, bump: .15, ptg: 'ice', ptgIso: 1, ptgAuto: 0, density: 917, friction: .02, frictionRule: 'min', bounce: .05, hit: 'ice' });
  M('ice.snow', 'Snow', 'L', '#f2f5fa', { rough: .96, sss: .85, sssColor: '#dceaff', pattern: 'grains', variant: 1, color2: '#ffffff', amount: .3, scale: 1.5, bump: .35, ptg: 'powder', ptgP: { drift: .3 }, ptgIso: 1, density: 200, friction: .3, bounce: .02, hit: 'snow' });
  M('organic.skin', 'Skin', 'O', '#d8a888', { rough: .48, ior: 1.4, sss: .7, sssColor: '#e2553c', pattern: 'leather', color2: '#c99a7e', scale: 2.2, amount: .12, bump: .07, density: 1100, friction: .8, bounce: .2, hit: 'flesh' });
  M('stone.plaster', 'Plaster (stucco)', 'S', '#e5e0d4', { rough: .94, pattern: 'pitted', amount: .25, scale: .8, bump: .6, ptg: 'stucco', ptgP: { dirt: 0 }, ptgIso: 1, density: 1700, friction: .7, bounce: .15 });
  M('plastic.pvc', 'PVC', 'P', '#dfe1e4', { rough: .38, ior: 1.53, density: 1380, friction: .4, bounce: .4, hit: 'plastic' });
  M('fabric.denim', 'Denim', 'F', '#2f4f87', { rough: .88, sheen: .25, pattern: 'weave', variant: 1, color2: '#cdd5e2', amount: .5, scale: 1.1, bump: .5, ptg: 'burlap', ptgP: { cloth: 'denim', weave: 'twill', threads: 32, gaps: .1, fuzz: .4 }, density: 600, friction: .65, bounce: .1, hit: 'cloth' });
  M('ground.grass', 'Grass', 'N', '#4c7a29', { rough: .9, sheen: .35, sheenColor: '#b8e07a', sss: .3, sssColor: '#9fd84a', pattern: 'fuzz', variant: 1, color2: '#7c9c3a', amount: .7, scale: .6, bump: .9, ptg: 'lawn', ptgP: { stripes: 0 }, ptgIso: 1, density: 1100, friction: .35, bounce: .2, hit: 'dirt' });
  M('ground.gravel', 'Gravel', 'N', '#8e8b85', { rough: .9, pattern: 'stones', color2: '#5d5a55', amount: .5, bump: .9, ptg: 'gravel', ptgIso: 1, density: 1700, friction: .6, bounce: .1, hit: 'dirt' });
  M('paint.car', 'Car paint (metallic)', 'X', '#a80f1c', { metal: .55, rough: .42, coat: 1, coatRough: .03, pattern: 'flakes', amount: .7, bump: 0, density: 1200, friction: .4, bounce: .4, hit: 'metal' });
  M('metal.chrome', 'Chrome', 'M', '#c2c3c3', { metal: 1, rough: .03, density: 7190, friction: .4, bounce: .4, hit: 'metal' });
  M('metal.gold', 'Gold', 'M', '#ffe29b', { metal: 1, rough: .16, density: 19300, friction: .45, bounce: .2, hit: 'metal' });
  M('metal.silver', 'Silver', 'M', '#fcfaf5', { metal: 1, rough: .1, density: 10490, friction: .45, bounce: .3, hit: 'metal' });
  M('metal.galvanized', 'Galvanized steel', 'M', '#d2d8da', { metal: 1, rough: .36, pattern: 'spangle', amount: .35, bump: .1, ptg: 'corrugated', ptgP: { rust: .08 }, density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  M('wood.walnut', 'Walnut', 'W', '#6d4b33', { rough: .52, pattern: 'wood', color2: '#3c291b', scale: 1.2, amount: .55, bump: .3, ptg: 'parquet', ptgP: { wood: 'walnut' }, density: 650, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.plywood', 'Plywood', 'W', '#d4b27c', { rough: .72, pattern: 'wood', color2: '#b08c55', scale: .4, amount: .45, bump: .25, density: 600, friction: .6, bounce: .3, hit: 'wood' });
  M('fabric.wool', 'Wool (felt)', 'F', '#8a8f85', { rough: 1, sheen: .6, pattern: 'fuzz', color2: '#6d7269', bump: .7, density: 300, friction: .7, bounce: .1, hit: 'cloth' });
  M('ground.clay', 'Clay', 'N', '#a95b3b', { rough: .72, pattern: 'pitted', color2: '#8a4630', amount: .15, scale: .7, bump: .3, ptg: 'clay', ptgP: { tracks: 0 }, ptgIso: 1, density: 1750, friction: .7, bounce: .05, hit: 'dirt' });
  M('stone.limestone', 'Limestone', 'S', '#d0c7ae', { rough: .86, pattern: 'strata', color2: '#b9ae92', amount: .3, bump: .4, ptg: 'cliff', ptgP: { rock: 'limestone' }, density: 2500, friction: .7, bounce: .2 });
  /* ---- 46 to 75: the rest of the workshop ---- */
  M('metal.bronze', 'Bronze', 'M', '#d9a56a', { metal: 1, rough: .34, density: 8800, friction: .45, bounce: .35, hit: 'metal' });
  M('metal.titanium', 'Titanium', 'M', '#c1bab1', { metal: 1, rough: .3, aniso: .3, pattern: 'brushed', amount: .12, bump: .15, density: 4506, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.nickel', 'Nickel', 'M', '#d3cbbe', { metal: 1, rough: .18, density: 8908, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.lead', 'Lead', 'M', '#a8a9ae', { metal: 1, rough: .58, pattern: 'pitted', amount: .2, bump: .3, density: 11340, friction: .6, bounce: .08, hit: 'metal' });
  M('metal.platinum', 'Platinum', 'M', '#d5d0c8', { metal: 1, rough: .12, density: 21450, friction: .45, bounce: .3, hit: 'metal' });
  M('metal.patina', 'Copper patina (verdigris)', 'M', '#fad0c0', { metal: 1, rough: .35, pattern: 'patches', color2: '#4fa690', rough2: .88, metal2: 0, amount: .7, bump: .5, density: 8960, friction: .6, bounce: .3, hit: 'metal' });
  M('metal.anodized', 'Anodized aluminium', 'M', '#2f6ed1', { metal: 1, rough: .36, aniso: .3, pattern: 'brushed', amount: .25, bump: .15, density: 2700, friction: .45, bounce: .35, hit: 'metal' });
  M('stone.sandstone', 'Sandstone', 'S', '#c9a06f', { rough: .93, pattern: 'strata', color2: '#a8794a', amount: .65, bump: .7, ptg: 'cliff', density: 2300, friction: .75, bounce: .15 });
  M('stone.slate', 'Slate', 'S', '#4b5358', { rough: .58, pattern: 'strata', color2: '#394045', scale: 2, amount: .45, bump: .5, ptg: 'slate', density: 2800, friction: .6, bounce: .2 });
  M('stone.basalt', 'Basalt', 'S', '#3b3b3d', { rough: .82, pattern: 'pitted', amount: .5, scale: .7, bump: .8, ptg: 'scoria', ptgP: { color: 'black' }, ptgIso: 1, density: 3000, friction: .7, bounce: .2 });
  M('stone.porcelain', 'Porcelain', 'S', '#f6f4ee', { rough: .05, ior: 1.5, sss: .2, sssColor: '#fff4e6', density: 2400, friction: .4, bounce: .4, hit: 'ceramic' });
  M('stone.terracotta', 'Terracotta', 'S', '#b6633f', { rough: .86, pattern: 'pitted', color2: '#9a4f30', amount: .2, bump: .4, ptg: 'roof', density: 2000, friction: .7, bounce: .15, hit: 'ceramic' });
  M('stone.terrazzo', 'Terrazzo', 'S', '#d9d3c7', { rough: .14, pattern: 'speckle', variant: 1, color2: '#7a5947', amount: .4, scale: 1.3, bump: 0, ptg: 'terrazzo', density: 2400, friction: .5, bounce: .2 });
  M('wood.maple', 'Maple', 'W', '#e3c89d', { rough: .5, pattern: 'wood', color2: '#cdab78', scale: 1.4, amount: .35, bump: .2, ptg: 'parquet', ptgP: { wood: 'maple', pattern: 'basket' }, density: 700, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.mahogany', 'Mahogany', 'W', '#8b4731', { rough: .46, pattern: 'wood', color2: '#5c2b1e', amount: .55, bump: .25, density: 650, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.bamboo', 'Bamboo', 'W', '#dac07f', { rough: .45, pattern: 'wood', variant: 1, color2: '#b59957', bump: .3, density: 700, friction: .55, bounce: .35, hit: 'wood' });
  M('wood.ebony', 'Ebony', 'W', '#2b2421', { rough: .34, pattern: 'wood', color2: '#141110', scale: 1.6, amount: .4, bump: .15, density: 1100, friction: .5, bounce: .3, hit: 'wood' });
  M('wood.cork', 'Cork', 'W', '#b18b5f', { rough: .95, pattern: 'cells', variant: 1, color2: '#8a6644', amount: .45, bump: .45, density: 240, friction: .7, bounce: .55, hit: 'wood' });
  M('wood.varnished', 'Varnished wood (cherry)', 'W', '#9c5433', { rough: .5, coat: 1, coatRough: .05, pattern: 'wood', color2: '#6e3520', amount: .55, bump: 0, density: 630, friction: .5, bounce: .3, hit: 'wood' });
  M('plastic.polycarbonate', 'Polycarbonate (clear)', 'P', '#ffffff', { rough: .03, ior: 1.585, trans: 1, absorb: '#eef4f6', density: 1200, friction: .4, bounce: .5, hit: 'plastic' });
  M('plastic.acrylic', 'Acrylic (clear)', 'P', '#ffffff', { rough: .01, ior: 1.49, trans: 1, absorb: '#f6fbff', density: 1180, friction: .4, bounce: .45, hit: 'plastic' });
  M('plastic.nylon', 'Nylon', 'P', '#e8e3d5', { rough: .5, ior: 1.53, sss: .35, sssColor: '#fff2dc', density: 1140, friction: .3, bounce: .45, hit: 'plastic' });
  M('plastic.hdpe', 'Polyethylene (HDPE)', 'P', '#f1f1ec', { rough: .46, ior: 1.54, sss: .65, sssColor: '#fff4e2', density: 950, friction: .25, bounce: .45, hit: 'plastic' });
  M('plastic.styrofoam', 'Styrofoam', 'P', '#f6f6f3', { rough: .96, sss: .4, pattern: 'cells', bump: .3, density: 30, friction: .8, bounce: .1, bounceRule: 'min', hit: 'plastic' });
  M('rubber.silicone', 'Silicone', 'P', '#e6edf0', { rough: .55, ior: 1.41, sss: .7, sssColor: '#d8ecff', density: 1100, friction: .9, bounce: .6, hit: 'rubber' });
  M('plastic.carbon', 'Carbon fibre', 'P', '#17171a', { rough: .36, coat: 1, coatRough: .04, aniso: .75, pattern: 'carbon', color2: '#2b2b30', amount: .6, bump: .15, density: 1600, friction: .4, bounce: .4, hit: 'plastic' });
  M('glass.frosted', 'Frosted glass', 'C', '#ffffff', { rough: .42, ior: 1.5, trans: 1, absorb: '#eaf3f1', density: 2500, friction: .5, bounce: .6, hit: 'glass' });
  M('glass.bottle', 'Bottle glass (green)', 'C', '#ffffff', { rough: .02, ior: 1.52, trans: 1, absorb: '#2f8f45', depth: 1.2, density: 2500, friction: .4, bounce: .6, hit: 'glass' });
  M('glass.obsidian', 'Obsidian', 'C', '#0c0c0e', { rough: .04, ior: 1.49, density: 2400, friction: .4, bounce: .5, hit: 'glass' });
  M('fabric.silk', 'Silk', 'F', '#7b3fb2', { rough: .34, aniso: .6, sheen: .5, sheenColor: '#e6c8ff', pattern: 'weave', variant: 2, color2: '#6a339c', scale: 2, amount: .2, bump: .15, density: 700, friction: .3, bounce: .1, hit: 'cloth' });
  /* ---- 76 to 100: soft things, the ground, food, liquids, gems, and two that glow ---- */
  M('fabric.velvet', 'Velvet', 'F', '#7a0f1f', { rough: .95, sheen: 1, sheenColor: '#ff8fa0', pattern: 'fuzz', color2: '#5a0a16', scale: 2, amount: .3, bump: .3, density: 400, friction: .8, bounce: .1, hit: 'cloth' });
  M('fabric.canvas', 'Canvas (burlap)', 'F', '#b8a073', { rough: .96, sheen: .2, pattern: 'weave', color2: '#8b744b', scale: .35, amount: .6, bump: 1, ptg: 'burlap', density: 600, friction: .7, bounce: .1, hit: 'cloth' });
  M('fabric.suede', 'Suede', 'F', '#9b7651', { rough: .97, sheen: .75, sheenColor: '#e8c79a', pattern: 'fuzz', color2: '#7f5e3e', scale: 3, amount: .4, bump: .3, density: 700, friction: .8, bounce: .15, hit: 'cloth' });
  M('fabric.carpet', 'Carpet', 'F', '#7c6957', { rough: 1, sheen: .45, pattern: 'fuzz', variant: 1, color2: '#5e4e40', scale: .5, amount: .6, bump: 1, ptg: 'carpet', ptgP: { color: 'beige' }, ptgIso: 1, density: 300, friction: .8, bounce: .1, hit: 'cloth' });
  M('ground.mud', 'Dried mud', 'N', '#8b755b', { rough: .92, pattern: 'cracks', color2: '#57473a', amount: .22, bump: 1, ptg: 'mud', ptgIso: 1, density: 1700, friction: .7, bounce: .05, hit: 'dirt' });
  M('ground.moss', 'Moss', 'N', '#3e5e21', { rough: 1, sheen: .5, sheenColor: '#a8d060', pattern: 'fuzz', color2: '#6c892d', amount: .8, bump: .9, ptg: 'mosscarpet', ptgIso: 1, density: 300, friction: .5, bounce: .1, hit: 'dirt' });
  M('ground.bark', 'Tree bark', 'N', '#5b4733', { rough: .96, pattern: 'bark', color2: '#2e2318', amount: .7, bump: 1, ptg: 'bark', density: 500, friction: .8, bounce: .2, hit: 'wood' });
  M('organic.bone', 'Bone', 'O', '#e5dbc2', { rough: .6, ior: 1.55, sss: .35, sssColor: '#ffe9c8', pattern: 'cells', variant: 2, color2: '#c9bb9c', scale: 2, amount: .25, bump: .25, density: 1900, friction: .5, bounce: .3, hit: 'wood' });
  M('organic.wax', 'Candle wax', 'O', '#f0e2bf', { rough: .5, ior: 1.44, sss: .95, sssColor: '#ffcd86', density: 900, friction: .5, bounce: .1, hit: 'plastic' });
  M('organic.chocolate', 'Chocolate', 'O', '#3c2215', { rough: .36, ior: 1.45, sss: .2, sssColor: '#8a4a22', density: 1300, friction: .5, bounce: .1, hit: 'plastic' });
  M('liquid.milk', 'Milk', 'L', '#f6f3ea', { rough: .12, ior: 1.35, sss: .9, sssColor: '#fff1dc', density: 1030, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.honey', 'Honey', 'L', '#ffffff', { rough: .02, ior: 1.5, trans: .95, absorb: '#e8960f', depth: 1.6, density: 1420, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.oil', 'Olive oil', 'L', '#ffffff', { rough: .01, ior: 1.47, trans: 1, absorb: '#cdb820', depth: 1.6, density: 915, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.mercury', 'Mercury', 'L', '#e4e4e4', { metal: 1, rough: .02, density: 13534, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.lava', 'Lava', 'L', '#1b1411', { rough: .9, emit: '#ff4a08', glow: 3.2, emitMask: 1, pattern: 'cracks', color2: '#7a1c05', amount: .3, bump: .8, ptg: 'lava', ptgP: { style: 'plates' }, ptgIso: 1, density: 2600, friction: .8, bounce: 0, hit: 'lava' });
  M('liquid.soap_bubble', 'Soap bubble', 'L', '#ffffff', { rough: 0, ior: 1.33, trans: 1, thin: 1, film: 1, filmNm: 380, density: 1000, friction: .05, bounce: 0, hit: 'water' });
  M('gem.diamond', 'Diamond', 'C', '#ffffff', { rough: 0, ior: 2.417, trans: 1, disp: 1, density: 3510, friction: .1, bounce: .5, hit: 'glass' });
  M('gem.ruby', 'Ruby', 'C', '#ffffff', { rough: .01, ior: 1.77, trans: 1, disp: .3, absorb: '#d4123c', depth: .9, density: 4000, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.sapphire', 'Sapphire', 'C', '#ffffff', { rough: .01, ior: 1.77, trans: 1, disp: .3, absorb: '#1b4fd8', depth: .9, density: 4000, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.emerald', 'Emerald', 'C', '#ffffff', { rough: .02, ior: 1.58, trans: 1, disp: .2, absorb: '#17a45a', depth: .9, density: 2760, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.amber', 'Amber', 'C', '#ffffff', { rough: .04, ior: 1.55, trans: .92, absorb: '#f29a18', depth: 1.4, sss: .2, sssColor: '#ffb347', density: 1080, friction: .4, bounce: .3, hit: 'plastic' });
  M('gem.jade', 'Jade', 'C', '#5ea279', { rough: .24, ior: 1.66, sss: .75, sssColor: '#93d8a4', pattern: 'veins', color2: '#3f8460', amount: .35, bump: 0, density: 3300, friction: .4, bounce: .3, hit: 'ceramic' });
  M('gem.pearl', 'Pearl', 'C', '#f3ece1', { rough: .2, ior: 1.6, sss: .35, sssColor: '#ffe9dc', film: .7, filmNm: 430, density: 2700, friction: .4, bounce: .4, hit: 'ceramic' });
  M('paint.piano', 'Piano lacquer (black)', 'X', '#050506', { rough: .35, coat: 1, coatRough: .02, density: 1200, friction: .4, bounce: .4, hit: 'wood' });
  M('special.hot_steel', 'Red-hot steel', 'X', '#6f6866', { metal: 1, rough: .7, emit: '#ff2a00', glow: 1.3, emitMask: 2, pattern: 'patches', color2: '#2a2422', rough2: .9, metal2: 0, amount: .4, bump: .4, density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  /* =========================== 101 to 300 ===========================
     By family, the more common of each first. Every texture of the Parallax Texture Generator now has a material here (120 of these 200 show one), and
     the rest are everyday materials the first hundred left out. */
  /* ---- 101 to 122: roads and paving ---- */
  M('road.asphalt_lanes', 'Asphalt road (lane markings)', 'R', '#3a3a3c', { rough: .9, pattern: 'speckle', color2: '#77777a', amount: .3, scale: 1.6, bump: .6, ptg: 'road', density: 2350, friction: .9, bounce: .1 });
  M('road.zebra', 'Zebra crossing', 'R', '#77777a', { rough: .88, pattern: 'speckle', color2: '#d9d9d6', amount: .4, scale: 1.6, bump: .5, ptg: 'zebra', density: 2350, friction: .85, bounce: .1 });
  M('road.parking', 'Parking lot', 'R', '#444446', { rough: .9, pattern: 'speckle', color2: '#8a8a8c', amount: .3, scale: 1.6, bump: .55, ptg: 'parking', density: 2350, friction: .9, bounce: .1 });
  M('road.concrete_highway', 'Concrete highway', 'R', '#a8a6a0', { rough: .88, pattern: 'speckle', color2: '#74726e', amount: .3, bump: .5, ptg: 'concreteroad', density: 2400, friction: .85, bounce: .12 });
  M('road.brick_street', 'Brick street', 'R', '#8a5240', { rough: .9, pattern: 'brick', color2: '#5e5a54', rough2: .95, bump: .7, ptg: 'brickroad', density: 1900, friction: .8, bounce: .12 });
  M('road.gravel_road', 'Gravel road', 'R', '#8d8377', { rough: .97, pattern: 'stones', color2: '#5f574d', amount: .5, scale: 1.4, bump: 1, ptg: 'gravelroad', density: 1700, friction: .7, bounce: .1, hit: 'dirt' });
  M('road.dirt_track', 'Dirt track', 'R', '#7a6248', { rough: .98, pattern: 'grains', color2: '#57452f', amount: .5, bump: .8, ptg: 'dirt', density: 1500, friction: .65, bounce: .05, hit: 'dirt' });
  M('road.muddy_ruts', 'Muddy ruts', 'R', '#4f3d2c', { rough: .6, pattern: 'grains', color2: '#33261a', amount: .5, bump: .9, ptg: 'mudroad', ptgPuddle: .35, density: 1700, friction: .35, bounce: .02, hit: 'dirt' });
  M('road.snowy', 'Snowy road', 'R', '#b9c0c8', { rough: .9, sss: .3, sssColor: '#dceaff', pattern: 'grains', variant: 1, color2: '#4a4a4c', amount: .5, bump: .5, ptg: 'snowroad', density: 1800, friction: .3, bounce: .05, hit: 'snow' });
  M('road.speed_bump', 'Speed bump', 'R', '#3c3c3e', { rough: .9, pattern: 'speckle', color2: '#d6b21f', amount: .3, scale: 1.6, bump: .6, ptg: 'speedbump', density: 2350, friction: .9, bounce: .1 });
  M('road.tram', 'Tram tracks', 'R', '#6d6a66', { rough: .9, pattern: 'stones', color2: '#3f3d3a', amount: .4, scale: 1.2, bump: .9, ptg: 'tramtrack', density: 2500, friction: .75, bounce: .12 });
  M('road.railway', 'Railway track', 'R', '#6a625a', { rough: .95, pattern: 'stones', color2: '#3a342e', amount: .5, scale: 1.3, bump: 1, ptg: 'rail', density: 1700, friction: .7, bounce: .1 });
  M('pave.cobblestone', 'Cobblestone', 'R', '#77736c', { rough: .85, pattern: 'stones', color2: '#3f3c37', amount: .35, scale: .8, bump: 1, ptg: 'cobble', ptgIso: 1, density: 2600, friction: .7, bounce: .15 });
  M('pave.fan_cobble', 'Fan cobblestones', 'R', '#7d7971', { rough: .85, pattern: 'stones', color2: '#45423d', amount: .35, scale: 1, bump: 1, ptg: 'fancobble', density: 2600, friction: .7, bounce: .15 });
  M('pave.brick_pavers', 'Brick pavers (herringbone)', 'R', '#9a5a42', { rough: .9, pattern: 'brick', color2: '#6a655d', rough2: .95, scale: 1.3, bump: .6, ptg: 'pavers', density: 2000, friction: .8, bounce: .12 });
  M('pave.interlock', 'Interlocking pavers', 'R', '#8f8d89', { rough: .9, pattern: 'brick', color2: '#5c5a57', rough2: .95, scale: 1.2, bump: .5, ptg: 'interlock', density: 2200, friction: .8, bounce: .12 });
  M('pave.hex', 'Hex pavers', 'R', '#9b9992', { rough: .9, pattern: 'tiles', color2: '#5f5d58', rough2: .95, scale: .8, bump: .6, ptg: 'hex', density: 2200, friction: .8, bounce: .12 });
  M('pave.slabs', 'Sidewalk slabs', 'R', '#a3a19b', { rough: .9, pattern: 'tiles', color2: '#6a6863', rough2: .95, scale: .4, amount: .3, bump: .5, ptg: 'slabs', density: 2300, friction: .85, bounce: .12 });
  M('pave.tactile', 'Tactile paving', 'R', '#d6a927', { rough: .8, pattern: 'pitted', color2: '#a37f16', amount: .3, bump: .6, ptg: 'tactile', density: 2300, friction: .9, bounce: .12 });
  M('pave.grass_pavers', 'Grass pavers', 'R', '#7f8a6a', { rough: .95, pattern: 'tiles', color2: '#4f6e2c', rough2: 1, scale: 1, amount: 1, bump: .8, ptg: 'grasspave', density: 1900, friction: .75, bounce: .1 });
  M('pave.flagstone', 'Flagstone path', 'R', '#8b8478', { rough: .85, pattern: 'stones', color2: '#55683a', amount: .5, scale: .4, bump: .8, ptg: 'flagstone', ptgIso: 1, density: 2500, friction: .75, bounce: .15 });
  M('pave.pebbles', 'River pebbles', 'R', '#8c8478', { rough: .6, pattern: 'stones', color2: '#b9a98a', amount: .4, scale: 1.1, bump: 1, ptg: 'pebbles', ptgIso: 1, density: 1800, friction: .6, bounce: .2 });
  /* ---- 123 to 132: walls and roofs ---- */
  M('wall.stone', 'Stone wall (rubble)', 'B', '#8a8273', { rough: .9, pattern: 'stones', color2: '#4a443a', amount: .4, scale: .55, bump: 1, ptg: 'wall', ptgIso: 1, density: 2500, friction: .8, bounce: .15 });
  M('wall.ashlar', 'Castle stonework (ashlar)', 'B', '#9a9488', { rough: .9, pattern: 'brick', color2: '#5a554c', rough2: .95, scale: .6, bump: .8, ptg: 'ashlar', density: 2500, friction: .8, bounce: .15 });
  M('wall.cmu', 'Concrete blocks', 'B', '#a5a39d', { rough: .93, pattern: 'brick', color2: '#77756f', rough2: .95, scale: .5, bump: .6, ptg: 'cmu', ptgP: { stains: 0 }, density: 2000, friction: .85, bounce: .15 });
  M('wall.logs', 'Log cabin wall', 'B', '#7b5a3a', { rough: .8, pattern: 'wood', color2: '#4d3620', amount: .7, bump: .7, ptg: 'logs', density: 550, friction: .65, bounce: .25, hit: 'wood' });
  M('wall.siding', 'Wood siding (clapboard)', 'B', '#9c7b55', { rough: .75, pattern: 'wood', color2: '#6d5236', amount: .6, bump: .5, ptg: 'siding', density: 500, friction: .6, bounce: .3, hit: 'wood' });
  M('wall.shakes', 'Cedar shakes', 'B', '#8a6a48', { rough: .85, pattern: 'wood', color2: '#5c452c', amount: .7, bump: .7, ptg: 'siding', ptgP: { style: 'shake' }, density: 400, friction: .65, bounce: .25, hit: 'wood' });
  M('wall.clapboard_white', 'Painted clapboard (white)', 'B', '#e6e3da', { rough: .5, pattern: 'wood', color2: '#d6d3ca', amount: .2, bump: .4, ptg: 'siding', ptgP: { color: 'white' }, density: 500, friction: .55, bounce: .3, hit: 'wood' });
  M('wall.facade', 'Building facade', 'B', '#8f8f92', { rough: .7, pattern: 'tiles', color2: '#2f3a48', rough2: .1, scale: .5, amount: 1, bump: .4, ptg: 'facade', density: 2300, friction: .7, bounce: .15 });
  M('roof.shingles', 'Asphalt shingles', 'B', '#45464a', { rough: .95, pattern: 'speckle', color2: '#77787c', amount: .4, scale: 2, bump: .6, ptg: 'shingles', density: 1100, friction: .85, bounce: .1 });
  M('roof.thatch', 'Thatched roof', 'B', '#a58a52', { rough: 1, sheen: .3, sheenColor: '#e6d08a', pattern: 'fuzz', color2: '#6d5a30', amount: .6, bump: 1, ptg: 'thatch', density: 240, friction: .7, bounce: .1, hit: 'cloth' });
  /* ---- 133 to 148: metals ---- */
  M('metal.diamond_plate', 'Diamond plate', 'M', '#b9bcc0', { metal: 1, rough: .4, pattern: 'pitted', amount: .15, bump: .3, ptg: 'plate', ptgP: { rust: .1, wear: .3 }, density: 7850, friction: .7, bounce: .35, hit: 'metal' });
  M('metal.grating', 'Bar grating', 'M', '#a9adb0', { metal: 1, rough: .5, pattern: 'spangle', amount: .4, bump: .3, ptg: 'grating', density: 7850, friction: .8, bounce: .35, hit: 'metal' });
  M('metal.riveted', 'Riveted steel (painted)', 'M', '#5f6f7c', { rough: .5, pattern: 'pitted', color2: '#7a3a22', amount: .2, bump: .3, ptg: 'rivets', ptgMetal: 0, density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.perforated', 'Perforated metal', 'M', '#b4b7ba', { metal: 1, rough: .35, aniso: .3, pattern: 'brushed', amount: .3, bump: .2, ptg: 'perforated', density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.welded', 'Welded steel', 'M', '#8f9498', { metal: 1, rough: .45, pattern: 'patches', color2: '#4a5a78', rough2: .5, amount: .3, bump: .2, ptg: 'welded', density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.corrugated_red', 'Corrugated steel (painted red)', 'M', '#a03326', { rough: .5, pattern: 'patches', color2: '#5e2f1c', rough2: .9, amount: .25, bump: .3, ptg: 'corrugated', ptgP: { finish: 'red', rust: .15 }, ptgMetal: 0, density: 7850, friction: .45, bounce: .4, hit: 'metal' });
  M('metal.zinc', 'Zinc', 'M', '#bac4c8', { metal: 1, rough: .45, pattern: 'spangle', amount: .3, bump: .1, density: 7140, friction: .5, bounce: .35, hit: 'metal' });
  M('metal.pewter', 'Pewter', 'M', '#8f9396', { metal: 1, rough: .42, pattern: 'pitted', color2: '#7d8184', amount: .1, bump: .15, density: 7300, friction: .5, bounce: .3, hit: 'metal' });
  M('metal.tungsten', 'Tungsten', 'M', '#817f7c', { metal: 1, rough: .3, density: 19300, friction: .45, bounce: .4, hit: 'metal' });
  M('metal.wrought_iron', 'Wrought iron', 'M', '#2b2b2d', { metal: 1, rough: .62, pattern: 'pitted', color2: '#1a1a1c', amount: .25, bump: .5, density: 7700, friction: .6, bounce: .35, hit: 'metal' });
  M('metal.corten', 'Weathering steel (Corten)', 'M', '#8a4a2a', { metal: .2, rough: .85, pattern: 'patches', color2: '#5e2f1c', rough2: .95, metal2: 0, amount: .6, bump: .5, density: 7850, friction: .7, bounce: .35, hit: 'metal' });
  M('metal.gunmetal', 'Gunmetal (blued steel)', 'M', '#3a3f4a', { metal: 1, rough: .3, density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.rose_gold', 'Rose gold', 'M', '#f1b9a1', { metal: 1, rough: .16, density: 15000, friction: .45, bounce: .25, hit: 'metal' });
  M('metal.foil', 'Aluminium foil', 'M', '#eeeeef', { metal: 1, rough: .18, pattern: 'spangle', amount: 1, scale: .7, bump: .8, density: 2700, friction: .4, bounce: .1, hit: 'metal' });
  M('metal.hammered_copper', 'Hammered copper', 'M', '#f2a983', { metal: 1, rough: .22, pattern: 'pitted', color2: '#e09a74', metal2: 1, rough2: .26, amount: .6, scale: .3, bump: .35, density: 8960, friction: .5, bounce: .35, hit: 'metal' });
  M('metal.damascus', 'Damascus steel', 'M', '#b9bbbd', { metal: 1, rough: .3, pattern: 'strata', color2: '#55585c', amount: .8, scale: 2.2, bump: .1, density: 7800, friction: .5, bounce: .4, hit: 'metal' });
  /* ---- 149 to 173: stone and masonry ---- */
  M('stone.rock_face', 'Granite rock face', 'S', '#7f7c78', { rough: .92, pattern: 'strata', color2: '#56534f', amount: .5, bump: 1, ptg: 'rockface', ptgIso: 1, density: 2700, friction: .8, bounce: .2 });
  M('stone.mosaic', 'Mosaic tiles', 'S', '#3f8fa8', { rough: .2, ior: 1.52, pattern: 'tiles', color2: '#d9d6cc', rough2: .9, scale: 4, bump: .4, ptg: 'mosaic', density: 2400, friction: .5, bounce: .3, hit: 'ceramic' });
  M('stone.travertine', 'Travertine', 'S', '#d8c6a4', { rough: .5, pattern: 'strata', color2: '#b59f78', amount: .5, bump: .4, ptg: 'travertine', density: 2500, friction: .6, bounce: .2 });
  M('stone.brick_yellow', 'Yellow brick', 'S', '#c9a45c', { rough: .92, pattern: 'brick', color2: '#b7b0a2', rough2: .96, bump: .8, ptg: 'brickwall', ptgP: { color: 'yellow' }, density: 1900, friction: .8, bounce: .15 });
  M('stone.brick_white', 'White brick', 'S', '#dcd8cf', { rough: .9, pattern: 'brick', color2: '#a9a59c', rough2: .96, bump: .8, ptg: 'brickwall', ptgP: { color: 'white', soot: .1 }, density: 1900, friction: .8, bounce: .15 });
  M('stone.brick_brown', 'Brown brick (Flemish bond)', 'S', '#6e4634', { rough: .92, pattern: 'brick', color2: '#a39c8f', rough2: .96, bump: .8, ptg: 'brickwall', ptgP: { color: 'brown', bond: 'flemish' }, density: 2000, friction: .8, bounce: .15 });
  M('stone.marble_black', 'Black marble', 'S', '#1b1b1d', { rough: .12, sss: .1, pattern: 'veins', color2: '#c9c9c9', amount: .4, bump: 0, ptg: 'marble', ptgP: { color: 'black', tiles: 1 }, ptgIso: 1, density: 2700, friction: .4, bounce: .3, hit: 'ceramic' });
  M('stone.marble_green', 'Green marble', 'S', '#1f4a3a', { rough: .12, sss: .15, pattern: 'veins', color2: '#cfe3d6', amount: .4, bump: 0, ptg: 'marble', ptgP: { color: 'green', tiles: 1 }, ptgIso: 1, density: 2700, friction: .4, bounce: .3, hit: 'ceramic' });
  M('stone.marble_rose', 'Rose marble', 'S', '#d9a9a0', { rough: .14, sss: .4, sssColor: '#ffd0c0', pattern: 'veins', color2: '#8a4a4a', amount: .35, bump: 0, ptg: 'marble', ptgP: { color: 'rose', tiles: 1 }, ptgIso: 1, density: 2700, friction: .4, bounce: .3, hit: 'ceramic' });
  M('stone.granite_pink', 'Pink granite', 'S', '#b98a80', { rough: .12, pattern: 'speckle', color2: '#3a3432', amount: .45, bump: 0, ptg: 'granite', ptgP: { stone: 'pink' }, ptgIso: 1, density: 2700, friction: .5, bounce: .3, hit: 'ceramic' });
  M('stone.granite_black', 'Black granite', 'S', '#1d1d1f', { rough: .1, pattern: 'speckle', color2: '#6a6a6e', amount: .3, bump: 0, ptg: 'granite', ptgP: { stone: 'black' }, ptgIso: 1, density: 2900, friction: .5, bounce: .3, hit: 'ceramic' });
  M('stone.onyx', 'Onyx', 'S', '#c8a36a', { rough: .1, sss: .5, sssColor: '#ffcf8a', pattern: 'strata', color2: '#7a5226', amount: .7, scale: 1.5, bump: 0, ptg: 'travertine', ptgP: { stone: 'onyx', tiles: 1 }, density: 2650, friction: .4, bounce: .3, hit: 'ceramic' });
  M('stone.tile_slate', 'Slate floor tile', 'S', '#4a5057', { rough: .7, pattern: 'tiles', color2: '#8f8d88', rough2: .95, bump: .5, ptg: 'tiles', ptgP: { color: 'slate', finish: 'matte' }, density: 2700, friction: .6, bounce: .25, hit: 'ceramic' });
  M('stone.tile_terracotta', 'Terracotta floor tile', 'S', '#b5623f', { rough: .8, pattern: 'tiles', color2: '#a89f90', rough2: .95, bump: .5, ptg: 'tiles', ptgP: { color: 'terracotta', finish: 'matte' }, density: 2000, friction: .7, bounce: .2, hit: 'ceramic' });
  M('stone.tile_checker', 'Checkerboard tile', 'S', '#d9d9d6', { rough: .15, pattern: 'tiles', color2: '#2a2a2c', rough2: .9, bump: .3, ptg: 'tiles', ptgP: { style: 'checker' }, density: 2300, friction: .45, bounce: .3, hit: 'ceramic' });
  M('stone.stucco_cream', 'Stucco (swirl, cream)', 'S', '#e2d6b8', { rough: .95, pattern: 'pitted', amount: .3, scale: .6, bump: .7, ptg: 'stucco', ptgP: { finish: 'swirl', color: 'cream', dirt: 0 }, ptgIso: 1, density: 1700, friction: .8, bounce: .15 });
  M('stone.scoria_red', 'Red lava rock (scoria)', 'S', '#7a3526', { rough: .97, pattern: 'pitted', color2: '#4a1c12', amount: .6, bump: .9, ptg: 'scoria', ptgP: { color: 'red' }, ptgIso: 1, density: 900, friction: .9, bounce: .15 });
  M('stone.mosaic_gold', 'Gold mosaic', 'S', '#c9a13f', { rough: .2, pattern: 'tiles', color2: '#5a4a2a', rough2: .9, scale: 4, bump: .4, ptg: 'mosaic', ptgP: { palette: 'gold' }, density: 2400, friction: .5, bounce: .3, hit: 'ceramic' });
  M('stone.polished_concrete', 'Polished concrete', 'S', '#9b9a96', { rough: .18, coat: .3, pattern: 'speckle', color2: '#6f6d69', amount: .35, bump: .05, density: 2400, friction: .5, bounce: .15 });
  M('stone.quartz', 'Quartz worktop', 'S', '#e9e7e2', { rough: .12, sss: .15, pattern: 'speckle', color2: '#b9b5ad', amount: .25, scale: 2, bump: 0, density: 2400, friction: .4, bounce: .3, hit: 'ceramic' });
  M('stone.soapstone', 'Soapstone', 'S', '#56605e', { rough: .55, pattern: 'veins', color2: '#8f9a97', amount: .25, bump: .1, density: 2900, friction: .5, bounce: .2 });
  M('stone.chalk', 'Chalk', 'S', '#f1efe8', { rough: 1, pattern: 'grains', color2: '#dedbd2', amount: .2, scale: 1.5, bump: .3, density: 2000, friction: .8, bounce: .1 });
  M('stone.coal', 'Coal', 'S', '#161617', { rough: .45, pattern: 'strata', color2: '#2c2c2e', rough2: .2, amount: .5, scale: 1.6, bump: .7, density: 1350, friction: .6, bounce: .15 });
  M('stone.drywall', 'Drywall (plasterboard)', 'S', '#e3e1da', { rough: .95, pattern: 'pitted', color2: '#cfcdc6', amount: .05, scale: 2, bump: .1, density: 700, friction: .7, bounce: .15 });
  M('stone.alabaster', 'Alabaster', 'S', '#f0e9db', { rough: .35, sss: .7, sssColor: '#ffe2b8', pattern: 'veins', color2: '#cdbb9d', amount: .2, bump: 0, density: 2300, friction: .4, bounce: .25, hit: 'ceramic' });
  /* ---- 174 to 184: wood ---- */
  M('wood.decking_grey', 'Weathered decking (boardwalk)', 'W', '#8d8a82', { rough: .9, pattern: 'wood', color2: '#5f5c55', amount: .7, scale: 1.3, bump: .6, ptg: 'planks', ptgP: { wood: 'grey' }, density: 600, friction: .65, bounce: .3, hit: 'wood' });
  M('wood.teak_decking', 'Teak decking', 'W', '#9a6a3c', { rough: .7, pattern: 'wood', color2: '#6a4424', amount: .6, bump: .4, ptg: 'planks', ptgP: { wood: 'teak', weather: .15, rust: .1 }, density: 650, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.oak_parquet', 'Oak parquet (herringbone)', 'W', '#b98f5a', { rough: .4, coat: .4, pattern: 'wood', color2: '#7d5b36', amount: .6, bump: .2, ptg: 'parquet', ptgP: { wood: 'oak' }, density: 750, friction: .5, bounce: .3, hit: 'wood' });
  M('wood.wicker', 'Wicker (rattan)', 'W', '#b98d54', { rough: .6, pattern: 'weave', color2: '#7a5a30', scale: .45, amount: .8, bump: 1, ptg: 'wicker', density: 400, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.cedar', 'Cedar', 'W', '#b5673f', { rough: .6, pattern: 'wood', color2: '#8a4628', amount: .6, bump: .3, density: 380, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.birch', 'Birch', 'W', '#ecd9b4', { rough: .55, pattern: 'wood', color2: '#d6bd8f', scale: .9, amount: .35, bump: .2, density: 650, friction: .55, bounce: .3, hit: 'wood' });
  M('wood.mdf', 'MDF', 'W', '#b89b72', { rough: .7, pattern: 'grains', color2: '#a58a63', scale: 2, amount: .2, bump: .1, density: 750, friction: .6, bounce: .25, hit: 'wood' });
  M('wood.osb', 'Chipboard (OSB)', 'W', '#c9a56a', { rough: .75, pattern: 'speckle', variant: 1, color2: '#8f6c3c', scale: .8, amount: .8, bump: .4, density: 640, friction: .65, bounce: .25, hit: 'wood' });
  M('wood.charred', 'Charred wood', 'W', '#141312', { rough: .78, pattern: 'cracks', color2: '#050505', rough2: .95, scale: 1.6, amount: .25, bump: .55, density: 400, friction: .7, bounce: .2, hit: 'wood' });
  M('wood.driftwood', 'Driftwood', 'W', '#a39a8c', { rough: .85, pattern: 'wood', color2: '#7d7468', scale: 1.3, amount: .7, bump: .7, density: 450, friction: .65, bounce: .25, hit: 'wood' });
  M('wood.painted_white', 'Painted wood (white)', 'W', '#ecebe6', { rough: .4, coat: .2, pattern: 'wood', color2: '#e0dfd9', amount: .15, bump: .25, density: 650, friction: .5, bounce: .3, hit: 'wood' });
  /* ---- 185 to 193: plastic and rubber ---- */
  M('rubber.flooring', 'Rubber flooring (studded)', 'P', '#232325', { rough: .75, ior: 1.52, pattern: 'pitted', color2: '#141416', amount: .15, scale: 1.5, bump: .3, ptg: 'rubberfloor', density: 1500, friction: 1, bounce: .5, hit: 'rubber' });
  M('plastic.pet', 'PET (clear bottle)', 'P', '#ffffff', { rough: .03, ior: 1.575, trans: 1, absorb: '#eef6fb', depth: 1, density: 1380, friction: .4, bounce: .5, hit: 'plastic' });
  M('plastic.ptfe', 'PTFE (Teflon)', 'P', '#f4f4f0', { rough: .4, ior: 1.35, sss: .5, density: 2200, friction: .05, frictionRule: 'min', bounce: .4, hit: 'plastic' });
  M('plastic.vinyl', 'Vinyl (glossy black)', 'P', '#0c0c0d', { rough: .2, ior: 1.54, density: 1400, friction: .5, bounce: .4, hit: 'plastic' });
  M('plastic.epoxy', 'Epoxy resin (clear)', 'P', '#ffffff', { rough: .02, ior: 1.55, trans: 1, absorb: '#f3e3b0', depth: 1.5, density: 1150, friction: .45, bounce: .4, hit: 'plastic' });
  M('plastic.fibreglass', 'Fibreglass', 'P', '#cfd8c4', { rough: .45, coat: .5, sss: .2, pattern: 'weave', color2: '#b9c4ac', amount: .3, bump: .2, density: 1900, friction: .45, bounce: .4, hit: 'plastic' });
  M('rubber.neoprene', 'Neoprene foam', 'P', '#1a1b1e', { rough: .95, pattern: 'cells', variant: 2, color2: '#0a0a0b', scale: 2.5, amount: .5, bump: .4, density: 150, friction: .9, bounce: .5, hit: 'rubber' });
  M('plastic.bakelite', 'Bakelite', 'P', '#3b1c10', { rough: .2, ior: 1.6, pattern: 'patches', color2: '#1e0d07', rough2: .2, amount: .4, bump: 0, density: 1300, friction: .45, bounce: .4, hit: 'plastic' });
  M('plastic.translucent', 'Translucent plastic (milky)', 'P', '#f3f3ee', { rough: .35, ior: 1.49, sss: .85, sssColor: '#f4fbff', density: 920, friction: .4, bounce: .5, hit: 'plastic' });
  /* ---- 194 to 206: glass and gems ---- */
  M('gem.amethyst_cluster', 'Amethyst crystal cluster', 'C', '#7b4fb0', { rough: .1, ior: 1.54, coat: .5, sss: .3, sssColor: '#c79cff', pattern: 'stones', color2: '#3a1c5e', amount: .5, bump: 1, ptg: 'crystals', ptgIso: 1, density: 2650, friction: .4, bounce: .4, hit: 'glass' });
  M('gem.quartz_cluster', 'Quartz crystal cluster', 'C', '#e6e6ea', { rough: .1, ior: 1.54, coat: .5, sss: .4, pattern: 'stones', color2: '#a9a9b0', amount: .5, bump: 1, ptg: 'crystals', ptgP: { gem: 'quartz' }, ptgIso: 1, density: 2650, friction: .4, bounce: .4, hit: 'glass' });
  M('gem.agate', 'Agate', 'C', '#b0623a', { rough: .1, ior: 1.54, sss: .4, sssColor: '#ffb070', pattern: 'strata', color2: '#e6d6c0', amount: .8, scale: 2, bump: 0, ptg: 'travertine', ptgP: { stone: 'agate', tiles: 1 }, density: 2600, friction: .4, bounce: .4, hit: 'glass' });
  M('glass.mirror', 'Mirror', 'C', '#f4f6f6', { metal: 1, rough: .01, density: 2500, friction: .4, bounce: .6, hit: 'glass' });
  M('glass.tinted', 'Tinted glass (grey)', 'C', '#ffffff', { rough: 0, ior: 1.52, trans: 1, absorb: '#7d8388', depth: 1.2, density: 2500, friction: .4, bounce: .6, hit: 'glass' });
  M('glass.cobalt', 'Cobalt blue glass', 'C', '#ffffff', { rough: .01, ior: 1.52, trans: 1, absorb: '#1b3fb0', depth: 1, density: 2500, friction: .4, bounce: .6, hit: 'glass' });
  M('glass.crystal', 'Lead crystal', 'C', '#ffffff', { rough: 0, ior: 1.7, trans: 1, disp: .6, density: 3100, friction: .4, bounce: .6, hit: 'glass' });
  M('gem.amethyst', 'Amethyst', 'C', '#ffffff', { rough: .01, ior: 1.544, trans: 1, disp: .3, absorb: '#9a4fd0', depth: .9, density: 2650, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.garnet', 'Garnet', 'C', '#ffffff', { rough: .01, ior: 1.8, trans: 1, disp: .3, absorb: '#8a1020', depth: .7, density: 4000, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.rose_quartz', 'Rose quartz', 'C', '#ffffff', { rough: .12, ior: 1.544, trans: .85, absorb: '#f3b6c2', depth: 1.2, sss: .2, sssColor: '#ffd0da', density: 2650, friction: .3, bounce: .5, hit: 'glass' });
  M('gem.opal', 'Opal', 'C', '#e8eef0', { rough: .15, ior: 1.45, sss: .6, sssColor: '#d0f0ff', film: .8, filmNm: 520, density: 2100, friction: .4, bounce: .4, hit: 'ceramic' });
  M('gem.turquoise', 'Turquoise', 'C', '#3fb8b0', { rough: .35, ior: 1.62, sss: .2, pattern: 'veins', color2: '#3a2a1c', amount: .35, bump: .05, density: 2700, friction: .4, bounce: .3, hit: 'ceramic' });
  M('gem.lapis', 'Lapis lazuli', 'C', '#1f3fa0', { rough: .3, ior: 1.5, pattern: 'speckle', color2: '#d9b84a', metal2: 1, rough2: .3, amount: .25, bump: 0, density: 2800, friction: .4, bounce: .3, hit: 'ceramic' });
  /* ---- 207 to 224: liquid, ice and snow ---- */
  M('ice.snow_prints', 'Snow with footprints', 'L', '#eef2f6', { rough: .96, sss: .8, sssColor: '#dceaff', pattern: 'grains', variant: 1, color2: '#ffffff', amount: .3, scale: 1.5, bump: .4, ptg: 'snowprints', density: 250, friction: .3, bounce: .02, hit: 'snow' });
  M('ice.sastrugi', 'Wind-carved snow', 'L', '#eef3f8', { rough: .93, sss: .8, sssColor: '#dceaff', pattern: 'grains', variant: 1, color2: '#ffffff', amount: .3, scale: 1.5, bump: .5, ptg: 'sastrugi', density: 350, friction: .25, bounce: .02, hit: 'snow' });
  M('ice.melting', 'Melting snow', 'L', '#dfe6ea', { rough: .8, sss: .6, sssColor: '#dceaff', pattern: 'patches', color2: '#5a5448', rough2: .9, amount: .35, bump: .5, ptg: 'melting', ptgIso: 1, ptgPuddle: .2, density: 500, friction: .2, bounce: .02, hit: 'snow' });
  M('ice.ski_tracks', 'Ski tracks', 'L', '#f0f4f8', { rough: .9, sss: .8, sssColor: '#dceaff', pattern: 'grains', variant: 1, color2: '#ffffff', amount: .3, scale: 1.5, bump: .3, ptg: 'skitracks', density: 400, friction: .1, frictionRule: 'min', bounce: .02, hit: 'snow' });
  M('ice.frozen_leaves', 'Frozen leaves', 'L', '#8a7a5c', { rough: .6, pattern: 'patches', color2: '#e6eef2', rough2: .5, amount: .4, bump: .4, ptg: 'frozenleaves', ptgIso: 1, density: 500, friction: .3, bounce: .05, hit: 'ice' });
  M('ice.glacier', 'Glacier ice', 'L', '#a9cfe0', { rough: .3, ior: 1.31, sss: .6, sssColor: '#9fe0ff', pattern: 'veins', color2: '#eaf6fb', amount: .4, bump: .5, ptg: 'glacier', density: 900, friction: .05, frictionRule: 'min', bounce: .05, hit: 'ice' });
  M('ice.hoarfrost', 'Hoarfrost', 'L', '#dfeaf2', { rough: .7, sss: .5, sssColor: '#dff3ff', pattern: 'grains', variant: 1, color2: '#ffffff', amount: .5, scale: 2, bump: .6, ptg: 'hoarfrost', ptgIso: 1, density: 300, friction: .2, bounce: .02, hit: 'ice' });
  M('ice.rink', 'Ice rink', 'L', '#dfeef5', { rough: .08, ior: 1.31, sss: .4, sssColor: '#dff3ff', pattern: 'brushed', amount: .3, bump: .1, ptg: 'rink', ptgP: { marks: 'no' }, ptgIso: 1, density: 917, friction: .02, frictionRule: 'min', bounce: .05, hit: 'ice' });
  M('ice.fractured', 'Fractured ice (glowing)', 'L', '#7fb6c9', { rough: .15, ior: 1.31, sss: .5, sssColor: '#8fe8ff', pattern: 'cracks', color2: '#dff6ff', amount: .15, bump: .3, ptg: 'fracturedice', ptgIso: 1, density: 917, friction: .03, frictionRule: 'min', bounce: .05, hit: 'ice' });
  M('liquid.lava_flow', 'Lava (flowing)', 'L', '#2a120a', { rough: .7, emit: '#ff5a10', glow: 3, emitMask: 1, pattern: 'cracks', color2: '#a02806', amount: .6, scale: .7, bump: .6, ptg: 'lava', ptgP: { style: 'flow' }, density: 2600, friction: .6, bounce: 0, hit: 'lava' });
  M('liquid.sea', 'Sea water', 'L', '#ffffff', { rough: .02, ior: 1.34, trans: 1, absorb: '#2f8f9f', depth: 1.2, pattern: 'ripples', bump: .5, density: 1025, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.crude_oil', 'Crude oil', 'L', '#050505', { rough: .04, ior: 1.47, film: .25, filmNm: 420, pattern: 'ripples', bump: .15, density: 870, friction: .03, bounce: 0, hit: 'water' });
  M('liquid.wine', 'Red wine', 'L', '#ffffff', { rough: 0, ior: 1.345, trans: 1, absorb: '#7a0a22', depth: .6, density: 990, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.coffee', 'Coffee', 'L', '#2a1408', { rough: .01, ior: 1.34, trans: .85, absorb: '#5a2c0c', depth: .35, density: 1000, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.blood', 'Blood', 'L', '#5a0508', { rough: .08, ior: 1.35, sss: .5, sssColor: '#c00012', density: 1060, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.ink', 'Ink (black)', 'L', '#06070a', { rough: .03, ior: 1.36, density: 1050, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.juice', 'Orange juice', 'L', '#f29a1c', { rough: .15, ior: 1.35, sss: .9, sssColor: '#ffb640', density: 1045, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.slime', 'Slime', 'L', '#58c41a', { rough: .08, ior: 1.4, coat: 1, sss: .85, sssColor: '#b6ff4a', pattern: 'ripples', bump: .3, density: 1100, friction: .1, bounce: 0, hit: 'water' });
  /* ---- 225 to 239: fabric and leather ---- */
  M('fabric.quilted', 'Quilted velvet', 'F', '#6a1026', { rough: .95, sheen: .9, sheenColor: '#ff8fa0', pattern: 'fuzz', color2: '#4a0a18', scale: 2, amount: .3, bump: .4, ptg: 'quilted', density: 400, friction: .8, bounce: .2, hit: 'cloth' });
  M('fabric.quilted_leather', 'Quilted leather', 'F', '#5a2f1c', { rough: .5, pattern: 'leather', color2: '#3a1c10', amount: .5, bump: .5, ptg: 'quilted', ptgP: { fabric: 'leather' }, density: 860, friction: .7, bounce: .2, hit: 'cloth' });
  M('fabric.tartan', 'Tartan', 'F', '#8a1c22', { rough: .95, sheen: .4, pattern: 'weave', variant: 1, color2: '#1c3a2a', scale: .5, amount: .9, bump: .5, ptg: 'plaid', density: 500, friction: .7, bounce: .1, hit: 'cloth' });
  M('fabric.gingham', 'Gingham', 'F', '#d8dde6', { rough: .95, sheen: .3, pattern: 'weave', color2: '#3f6ab0', scale: .5, amount: .9, bump: .4, ptg: 'plaid', ptgP: { sett: 'gingham' }, density: 400, friction: .7, bounce: .1, hit: 'cloth' });
  M('fabric.tweed', 'Tweed (wool)', 'F', '#6e3a34', { rough: 1, sheen: .6, pattern: 'weave', variant: 1, color2: '#3f2420', amount: .6, bump: .7, ptg: 'burlap', ptgP: { cloth: 'wool', weave: 'twill', threads: 28, fuzz: .9, gaps: .15 }, density: 450, friction: .75, bounce: .1, hit: 'cloth' });
  M('fabric.leather_black', 'Black leather', 'F', '#161616', { rough: .5, pattern: 'leather', color2: '#050505', amount: .5, bump: .5, ptg: 'leather', ptgP: { color: 'black', stitch: 'no' }, ptgIso: 1, density: 860, friction: .7, bounce: .2, hit: 'cloth' });
  M('fabric.leather_tan', 'Tan leather', 'F', '#b5834f', { rough: .55, pattern: 'leather', color2: '#8a5e34', amount: .5, bump: .5, ptg: 'leather', ptgP: { color: 'tan', stitch: 'no' }, ptgIso: 1, density: 860, friction: .7, bounce: .2, hit: 'cloth' });
  M('fabric.carpet_tiles', 'Carpet tiles (grey)', 'F', '#7b7d80', { rough: 1, sheen: .5, pattern: 'fuzz', variant: 1, color2: '#5a5c5f', scale: 2, amount: .5, bump: .7, ptg: 'carpet', ptgP: { pattern: 'tile', color: 'grey' }, density: 300, friction: .8, bounce: .1, hit: 'cloth' });
  M('fabric.linen', 'Linen', 'F', '#d9cfb8', { rough: .9, sheen: .3, pattern: 'weave', color2: '#c6baa0', scale: 1.3, amount: .5, bump: .5, density: 600, friction: .6, bounce: .1, hit: 'cloth' });
  M('fabric.satin', 'Satin', 'F', '#c21d3a', { rough: .28, aniso: .7, sheen: .6, sheenColor: '#ffc0cc', pattern: 'weave', variant: 2, color2: '#a81530', scale: 2.4, amount: .15, bump: .1, density: 700, friction: .25, bounce: .1, hit: 'cloth' });
  M('fabric.corduroy', 'Corduroy', 'F', '#6b4a2c', { rough: .95, sheen: .8, sheenColor: '#d9b48a', pattern: 'brushed', scale: .3, amount: 1, bump: 1, density: 500, friction: .75, bounce: .1, hit: 'cloth' });
  M('fabric.knit', 'Knit wool', 'F', '#b8b2a4', { rough: 1, sheen: .7, pattern: 'weave', variant: 1, color2: '#9c9588', scale: .6, amount: .7, bump: .9, density: 300, friction: .75, bounce: .1, hit: 'cloth' });
  M('fabric.fur', 'Fur', 'F', '#5a3d24', { rough: 1, sheen: 1, sheenColor: '#e0b888', pattern: 'fuzz', variant: 1, color2: '#3a2412', scale: 1.4, amount: .7, bump: 1, density: 200, friction: .6, bounce: .1, hit: 'cloth' });
  M('fabric.patent', 'Patent leather', 'F', '#0a0a0b', { rough: .3, coat: 1, coatRough: .02, density: 900, friction: .5, bounce: .2, hit: 'cloth' });
  M('fabric.towel', 'Towel (terry)', 'F', '#e9eef2', { rough: 1, sheen: .6, pattern: 'fuzz', variant: 1, color2: '#d4dbe2', scale: 2.2, amount: .5, bump: .8, density: 250, friction: .8, bounce: .1, hit: 'cloth' });
  /* ---- 240 to 271: ground and plants ---- */
  M('ground.footpath', 'Footpath', 'N', '#7a6a55', { rough: .97, pattern: 'grains', color2: '#57493a', amount: .5, bump: .6, ptg: 'footpath', ptgIso: 1, density: 1600, friction: .7, bounce: .05, hit: 'dirt' });
  M('ground.ploughed', 'Ploughed field', 'N', '#4d3a2a', { rough: 1, pattern: 'grains', color2: '#33261a', amount: .6, bump: 1, ptg: 'ploughed', density: 1300, friction: .6, bounce: .02, hit: 'dirt' });
  M('ground.trampled', 'Trampled mud', 'N', '#4a3a2b', { rough: .6, pattern: 'grains', color2: '#2f2318', amount: .5, bump: .8, ptg: 'trampled', ptgIso: 1, ptgPuddle: .3, density: 1700, friction: .3, bounce: .02, hit: 'dirt' });
  M('plant.meadow', 'Wildflower meadow', 'N', '#5d7d2f', { rough: 1, sheen: .4, sheenColor: '#c8e07a', pattern: 'fuzz', variant: 1, color2: '#d9c04a', amount: .5, bump: .9, ptg: 'meadow', ptgIso: 1, density: 1100, friction: .5, bounce: .05, hit: 'dirt' });
  M('plant.dry_grass', 'Dry grassland', 'N', '#a8935a', { rough: 1, sheen: .3, sheenColor: '#e6d69a', pattern: 'fuzz', variant: 1, color2: '#7a6238', amount: .6, bump: .8, ptg: 'savanna', ptgIso: 1, density: 1200, friction: .55, bounce: .05, hit: 'dirt' });
  M('plant.patchy_grass', 'Patchy grass', 'N', '#6f7a45', { rough: 1, pattern: 'fuzz', variant: 1, color2: '#6a5640', amount: .8, bump: .8, ptg: 'patchy', ptgIso: 1, density: 1300, friction: .55, bounce: .05, hit: 'dirt' });
  M('plant.grass_rocks', 'Grass with rocks', 'N', '#62703f', { rough: 1, pattern: 'stones', color2: '#4f6e2c', amount: .9, scale: .5, bump: 1, ptg: 'grassrocks', ptgIso: 1, density: 1600, friction: .6, bounce: .1, hit: 'dirt' });
  M('ground.wet_beach', 'Wet beach sand', 'N', '#a89878', { rough: .5, pattern: 'grains', color2: '#8a7a5c', amount: .3, bump: .4, ptg: 'wetbeach', ptgPuddle: .15, density: 1900, friction: .5, bounce: .02, hit: 'dirt' });
  M('ground.dunes', 'Desert dunes', 'N', '#d9b47a', { rough: .95, pattern: 'grains', variant: 1, color2: '#b98f55', amount: .3, bump: .5, ptg: 'dunes', density: 1600, friction: .6, bounce: .02, hit: 'dirt' });
  M('ground.sand_prints', 'Sand with footprints', 'N', '#d6c49a', { rough: .95, pattern: 'grains', variant: 1, color2: '#b9a374', amount: .3, bump: .5, ptg: 'sandprints', density: 1600, friction: .6, bounce: .02, hit: 'dirt' });
  M('ground.sand_desert', 'Desert sand', 'N', '#d2a56a', { rough: .95, pattern: 'grains', variant: 1, color2: '#b0824a', amount: .3, bump: .5, ptg: 'sand', ptgP: { sand: 'desert' }, density: 1600, friction: .6, bounce: .02, hit: 'dirt' });
  M('ground.sand_black', 'Black sand (volcanic)', 'N', '#2a2a2c', { rough: .9, pattern: 'grains', variant: 1, color2: '#4a4a4e', amount: .3, bump: .5, ptg: 'sand', ptgP: { sand: 'black' }, density: 1800, friction: .6, bounce: .02, hit: 'dirt' });
  M('ground.pea_gravel', 'Pea gravel', 'N', '#b9a888', { rough: .9, pattern: 'stones', color2: '#8a7a5e', amount: .5, scale: 2.2, bump: 1, ptg: 'gravel', ptgP: { color: 'beige', size: 28 }, ptgIso: 1, density: 1700, friction: .65, bounce: .1, hit: 'dirt' });
  M('ground.seaweed', 'Seaweed shore', 'N', '#6a6a45', { rough: .5, pattern: 'patches', color2: '#3a4a22', rough2: .3, amount: .5, bump: .6, ptg: 'seaweed', ptgIso: 1, density: 1500, friction: .3, bounce: .02, hit: 'dirt' });
  M('ground.desert_pavement', 'Desert pavement', 'N', '#8a6a4c', { rough: .9, pattern: 'stones', color2: '#4a3626', amount: .5, scale: 1.6, bump: .9, ptg: 'desertpave', ptgIso: 1, density: 1900, friction: .7, bounce: .1, hit: 'dirt' });
  M('ground.sea_floor', 'Sea floor', 'N', '#6f8a80', { rough: .8, pattern: 'stones', color2: '#c96a5a', amount: .4, bump: .9, ptg: 'seafloor', ptgIso: 1, density: 1800, friction: .6, bounce: .05, hit: 'dirt' });
  M('ground.mossy_cliff', 'Mossy cliff', 'N', '#5f6a4a', { rough: .95, pattern: 'strata', color2: '#3e5e21', amount: .6, bump: 1, ptg: 'mossycliff', density: 2500, friction: .7, bounce: .15 });
  M('ground.peat_bog', 'Peat bog', 'N', '#4a3a26', { rough: .7, pattern: 'fuzz', variant: 1, color2: '#7a3a22', amount: .5, bump: .9, ptg: 'peatbog', ptgIso: 1, ptgPuddle: .28, density: 1100, friction: .35, bounce: .02, hit: 'dirt' });
  M('ground.moon', 'Moon surface', 'N', '#8f8f8f', { rough: 1, pattern: 'pitted', color2: '#5a5a5a', scale: .4, amount: .6, bump: 1, ptg: 'moon', ptgIso: 1, density: 1500, friction: .7, bounce: .05, hit: 'dirt' });
  M('ground.mars', 'Mars surface', 'N', '#a8573a', { rough: 1, pattern: 'pitted', color2: '#6a3220', scale: .4, amount: .6, bump: 1, ptg: 'moon', ptgP: { tone: 'mars' }, ptgIso: 1, density: 1500, friction: .7, bounce: .05, hit: 'dirt' });
  M('ground.ash', 'Ash', 'N', '#9a9792', { rough: 1, pattern: 'grains', color2: '#d4d2cc', amount: .5, bump: .5, density: 600, friction: .5, bounce: .02, hit: 'dirt' });
  M('plant.lily_pads', 'Lily pads', 'N', '#3f6a34', { rough: .4, pattern: 'cells', variant: 1, color2: '#1c3a3a', scale: .4, amount: .5, bump: .3, ptg: 'lilypads', ptgIso: 1, ptgPuddle: .3, density: 1000, friction: .2, bounce: 0, hit: 'water' });
  M('plant.duckweed', 'Duckweed pond', 'N', '#5f8a2c', { rough: .6, pattern: 'grains', color2: '#1c3a2a', scale: 1.6, amount: .6, bump: .2, ptg: 'duckweed', ptgIso: 1, ptgPuddle: .3, density: 1000, friction: .1, bounce: 0, hit: 'water' });
  M('plant.reed_bed', 'Reed bed', 'N', '#7a7a48', { rough: .8, pattern: 'bark', color2: '#3a4a2a', amount: .6, bump: .9, ptg: 'reedbed', ptgIso: 1, ptgPuddle: .3, density: 1000, friction: .4, bounce: .02, hit: 'water' });
  M('plant.swamp_roots', 'Swamp roots', 'N', '#4a4a34', { rough: .7, pattern: 'bark', color2: '#26301c', amount: .7, bump: 1, ptg: 'swamproots', ptgIso: 1, ptgPuddle: .3, density: 1100, friction: .4, bounce: .05, hit: 'wood' });
  M('plant.leaf_litter', 'Leaf litter', 'N', '#8a5a2c', { rough: .85, pattern: 'patches', color2: '#b98a2c', amount: .5, bump: .7, ptg: 'leaflitter', ptgIso: 1, density: 300, friction: .5, bounce: .05, hit: 'dirt' });
  M('plant.pine_needles', 'Pine needles', 'N', '#7a5a34', { rough: .9, pattern: 'fuzz', color2: '#4a3620', amount: .6, bump: .8, ptg: 'pineneedles', ptgIso: 1, density: 250, friction: .45, bounce: .05, hit: 'dirt' });
  M('plant.tree_roots', 'Tree roots', 'N', '#5a4a34', { rough: .9, pattern: 'bark', color2: '#2e2318', amount: .7, bump: 1, ptg: 'treeroots', ptgIso: 1, density: 900, friction: .7, bounce: .15, hit: 'wood' });
  M('plant.mulch', 'Bark mulch', 'N', '#5e4028', { rough: .95, pattern: 'stones', color2: '#2e1e12', scale: 1.8, amount: .6, bump: 1, ptg: 'mulch', ptgIso: 1, density: 350, friction: .6, bounce: .05, hit: 'wood' });
  M('plant.birch_bark', 'Birch bark', 'N', '#e2ddd0', { rough: .7, pattern: 'bark', color2: '#3a342c', amount: .3, bump: .5, ptg: 'bark', ptgP: { tree: 'birch' }, density: 600, friction: .6, bounce: .2, hit: 'wood' });
  M('plant.pine_bark', 'Pine bark', 'N', '#7a5238', { rough: .96, pattern: 'bark', color2: '#3a2416', amount: .8, bump: 1, ptg: 'bark', ptgP: { tree: 'pine' }, density: 450, friction: .8, bounce: .2, hit: 'wood' });
  M('plant.straw', 'Straw', 'N', '#d9bd6a', { rough: .8, sheen: .3, sheenColor: '#fff0b0', aniso: .4, pattern: 'brushed', scale: .5, amount: 1, bump: .9, density: 100, friction: .5, bounce: .05, hit: 'cloth' });
  /* ---- 272 to 282: organic and food ---- */
  M('organic.scales', 'Scales (dragon)', 'O', '#2f6a34', { rough: .35, coat: .6, pattern: 'cells', color2: '#163a1c', scale: .6, amount: .5, bump: .9, ptg: 'scales', density: 1200, friction: .5, bounce: .2, hit: 'flesh' });
  M('organic.honeycomb', 'Honeycomb', 'O', '#e0a020', { rough: .4, sss: .7, sssColor: '#ffc850', pattern: 'cells', color2: '#a86a10', scale: .5, amount: .5, bump: 1, ptg: 'honeycomb', density: 960, friction: .6, bounce: .1, hit: 'plastic' });
  M('organic.ivory', 'Ivory', 'O', '#f2e9d2', { rough: .3, ior: 1.54, sss: .5, sssColor: '#ffe2b0', pattern: 'veins', color2: '#e0d2b0', amount: .1, bump: 0, density: 1850, friction: .4, bounce: .3, hit: 'ceramic' });
  M('organic.horn', 'Horn', 'O', '#4a3a2a', { rough: .3, ior: 1.54, sss: .4, sssColor: '#ffb870', pattern: 'strata', color2: '#c9b48a', scale: 1.5, amount: .6, bump: .05, density: 1300, friction: .4, bounce: .3, hit: 'plastic' });
  M('organic.shell', 'Seashell', 'O', '#f0e2d2', { rough: .3, ior: 1.53, film: .25, filmNm: 450, pattern: 'strata', color2: '#d9a98a', scale: 2.5, amount: .5, bump: .3, density: 2700, friction: .4, bounce: .3, hit: 'ceramic' });
  M('organic.eggshell', 'Eggshell', 'O', '#efe0c8', { rough: .6, sss: .3, sssColor: '#ffe8c0', pattern: 'pitted', color2: '#e0d0b4', scale: 3, amount: .08, bump: .15, density: 2200, friction: .5, bounce: .2, hit: 'ceramic' });
  M('organic.beeswax', 'Beeswax', 'O', '#e2b040', { rough: .45, ior: 1.44, sss: .9, sssColor: '#ffc850', density: 960, friction: .5, bounce: .1, hit: 'plastic' });
  M('organic.leaf', 'Green leaf', 'O', '#3f7a22', { rough: .45, coat: .3, sss: .6, sssColor: '#b8e040', pattern: 'veins', color2: '#9cc45a', scale: 2, amount: .3, bump: .2, density: 700, friction: .4, bounce: .1, hit: 'cloth' });
  M('food.cheese', 'Cheese', 'O', '#f0c040', { rough: .5, ior: 1.45, sss: .8, sssColor: '#ffd870', pattern: 'cells', variant: 2, color2: '#d9a020', scale: .6, amount: .3, bump: .6, density: 1100, friction: .6, bounce: .1, hit: 'flesh' });
  M('food.bread', 'Bread crust', 'O', '#b9772c', { rough: .85, sss: .2, sssColor: '#ffb060', pattern: 'patches', color2: '#7a4418', amount: .45, bump: .5, density: 300, friction: .6, bounce: .1, hit: 'cloth' });
  M('food.orange_peel', 'Orange peel', 'O', '#f08a12', { rough: .45, coat: .2, sss: .5, sssColor: '#ffb040', pattern: 'pitted', color2: '#d87808', scale: 2.4, amount: .5, bump: .5, density: 900, friction: .5, bounce: .2, hit: 'flesh' });
  /* ---- 283 to 300: paint and special ---- */
  M('paint.enamel', 'Enamel paint (gloss)', 'X', '#1c5fb8', { rough: .08, coat: 1, coatRough: .02, density: 1200, friction: .4, bounce: .4, hit: 'metal' });
  M('paint.powder_coat', 'Powder coat (satin)', 'X', '#2a2c30', { rough: .5, pattern: 'pitted', color2: '#1e2024', scale: 3, amount: .05, bump: .15, density: 1400, friction: .45, bounce: .4, hit: 'metal' });
  M('paint.chipped_steel', 'Chipped paint on steel', 'X', '#a82a22', { rough: .5, pattern: 'patches', color2: '#5e2f1c', rough2: .9, amount: .4, bump: .4, ptg: 'chippedpaint', ptgP: { base: 'metal', color: 'red', grime: 0 }, ptgIso: 1, ptgMetal: 0, density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  M('paint.peeling_wood', 'Peeling paint on wood', 'X', '#dcd9d0', { rough: .6, pattern: 'patches', color2: '#8a6a48', rough2: .8, amount: .4, bump: .4, ptg: 'chippedpaint', ptgP: { base: 'wood', color: 'white', grime: 0 }, density: 600, friction: .55, bounce: .3, hit: 'wood' });
  M('paint.pearlescent', 'Pearlescent paint', 'X', '#f2efe9', { rough: .3, coat: 1, coatRough: .03, film: .5, filmNm: 420, pattern: 'flakes', amount: .3, bump: 0, density: 1200, friction: .4, bounce: .4, hit: 'metal' });
  M('paint.gold_leaf', 'Gold leaf', 'X', '#ffd77a', { metal: 1, rough: .2, pattern: 'tiles', color2: '#e6b84f', metal2: 1, rough2: .35, scale: 1.5, amount: .2, bump: .15, density: 19300, friction: .4, bounce: .2, hit: 'metal' });
  M('paint.chalkboard', 'Chalkboard', 'X', '#22382c', { rough: .92, pattern: 'patches', color2: '#5a6a60', rough2: 1, amount: .25, bump: .05, density: 2700, friction: .7, bounce: .2 });
  M('paint.matte_black', 'Matte black', 'X', '#0d0d0e', { rough: 1, spec: .5, density: 1200, friction: .5, bounce: .3, hit: 'plastic' });
  M('special.hazard', 'Hazard floor', 'X', '#c9a51c', { rough: .6, pattern: 'speckle', color2: '#1c1c1e', amount: .4, bump: .3, ptg: 'hazard', density: 2400, friction: .8, bounce: .15 });
  M('special.circuit', 'Circuit board', 'X', '#1f6a3a', { rough: .35, coat: .5, pattern: 'tiles', color2: '#c9a13f', metal2: 1, rough2: .3, scale: 3, amount: .3, bump: .3, ptg: 'circuit', density: 1850, friction: .45, bounce: .3, hit: 'plastic' });
  M('special.scifi', 'Sci-fi panels', 'X', '#4a5058', { metal: .8, rough: .4, pattern: 'tiles', color2: '#22262c', metal2: .8, rough2: .5, scale: .6, amount: .3, bump: .4, ptg: 'scifi', density: 4500, friction: .5, bounce: .4, hit: 'metal' });
  M('special.alien', 'Alien flesh', 'X', '#a04a4a', { rough: .35, coat: .4, sss: .7, sssColor: '#ff4040', pattern: 'veins', color2: '#5a1c2a', amount: .5, bump: .6, ptg: 'organic', ptgIso: 1, density: 1050, friction: .6, bounce: .3, hit: 'flesh' });
  M('special.neon', 'Neon tube', 'X', '#ff2bd0', { rough: .2, emit: '#ff2bd0', glow: 3, density: 2500, friction: .4, bounce: .5, hit: 'glass' });
  M('special.glow', 'Glow in the dark', 'X', '#c9f0c0', { rough: .6, sss: .5, sssColor: '#a0ffb0', emit: '#5cff8a', glow: .7, density: 1100, friction: .5, bounce: .4, hit: 'plastic' });
  M('special.hologram', 'Hologram foil', 'X', '#d0d0d4', { metal: 1, rough: .15, film: 1, filmNm: 600, pattern: 'flakes', amount: .5, bump: 0, density: 1400, friction: .4, bounce: .2, hit: 'plastic' });
  M('special.oil_slick', 'Oil slick', 'X', '#060608', { rough: .05, coat: 1, film: .9, filmNm: 480, pattern: 'ripples', bump: .2, density: 900, friction: .03, bounce: 0, hit: 'water' });
  M('special.graphite', 'Graphite', 'X', '#3a3b3e', { metal: .6, rough: .35, aniso: .3, pattern: 'brushed', amount: .3, bump: .15, density: 2200, friction: .15, bounce: .2, hit: 'ceramic' });
  M('special.beetle', 'Beetle shell (iridescent)', 'X', '#0f3a1c', { metal: .5, rough: .15, coat: 1, film: .9, filmNm: 560, pattern: 'pitted', color2: '#0a2a14', scale: 3, amount: .15, bump: .2, density: 1300, friction: .4, bounce: .3, hit: 'plastic' });
  /* ---- 301 to 500: two hundred more, none a repeat of the first three hundred (25 Dec 2026). Metals ---- */
  M('metal.tin', 'Tin', 'M', '#d3d4d5', { metal: 1, rough: .3, density: 7310, friction: .5, bounce: .3, hit: 'metal' });
  M('metal.palladium', 'Palladium', 'M', '#cfccc6', { metal: 1, rough: .12, density: 12020, friction: .4, bounce: .4, hit: 'metal' });
  M('metal.white_gold', 'White gold', 'M', '#e6e2d6', { metal: 1, rough: .1, density: 15600, friction: .4, bounce: .3, hit: 'metal' });
  M('metal.silver_tarnished', 'Tarnished silver', 'M', '#cfcac0', { metal: 1, rough: .3, pattern: 'patches', color2: '#4a4038', rough2: .6, metal2: 1, amount: .45, bump: .1, density: 10490, friction: .4, bounce: .4, hit: 'metal' });
  M('metal.bismuth', 'Bismuth (rainbow oxide)', 'M', '#c8c0c8', { metal: 1, rough: .2, film: .9, filmNm: 520, pattern: 'cells', color2: '#9aa0b8', metal2: 1, amount: .3, scale: .5, bump: .5, density: 9780, friction: .4, bounce: .2, hit: 'metal' });
  M('metal.titanium_anodized', 'Titanium (anodized, rainbow)', 'M', '#b8b4c8', { metal: 1, rough: .28, film: .8, filmNm: 450, density: 4500, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.mill_scale', 'Hot-rolled steel (mill scale)', 'M', '#5a5e66', { metal: 1, rough: .55, pattern: 'patches', color2: '#3a3c42', rough2: .75, metal2: .6, amount: .5, bump: .25, density: 7850, friction: .6, bounce: .4, hit: 'metal' });
  M('metal.stainless_satin', 'Stainless steel (satin)', 'M', '#c9cbcc', { metal: 1, rough: .38, aniso: .7, pattern: 'brushed', amount: .35, bump: .15, density: 8000, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.steel_blasted', 'Sandblasted steel', 'M', '#a8aaad', { metal: 1, rough: .72, pattern: 'pitted', color2: '#96989b', metal2: 1, rough2: .8, amount: .4, scale: 2.5, bump: .15, density: 7850, friction: .7, bounce: .4, hit: 'metal' });
  M('metal.cast_aluminium', 'Cast aluminium', 'M', '#c4c6c8', { metal: 1, rough: .6, pattern: 'pitted', color2: '#aeb0b3', metal2: 1, rough2: .7, amount: .5, scale: 1.2, bump: .4, density: 2700, friction: .6, bounce: .35, hit: 'metal' });
  M('metal.brass_brushed', 'Brushed brass', 'M', '#dcbf6a', { metal: 1, rough: .32, aniso: .6, pattern: 'brushed', amount: .45, bump: .2, density: 8500, friction: .5, bounce: .35, hit: 'metal' });
  M('metal.brass_antique', 'Antique brass', 'M', '#b8975a', { metal: 1, rough: .45, pattern: 'patches', color2: '#5a452a', rough2: .7, metal2: .7, amount: .5, bump: .15, density: 8500, friction: .5, bounce: .35, hit: 'metal' });
  M('metal.bronze_oiled', 'Oil-rubbed bronze', 'M', '#4a3a2c', { metal: 1, rough: .5, pattern: 'patches', color2: '#8a6a40', metal2: 1, rough2: .35, amount: .25, bump: .05, density: 8800, friction: .5, bounce: .35, hit: 'metal' });
  M('metal.black_chrome', 'Black chrome', 'M', '#3a3c40', { metal: 1, rough: .04, density: 7190, friction: .4, bounce: .4, hit: 'metal' });
  M('metal.chain_mail', 'Chain mail', 'M', '#a8aaae', { metal: 1, rough: .4, pattern: 'weave', color2: '#3a3c40', metal2: 1, rough2: .7, scale: 1, amount: .9, bump: 1, density: 4000, friction: .5, bounce: .2, hit: 'metal' });
  M('metal.knurled', 'Knurled steel', 'M', '#b4b6b9', { metal: 1, rough: .35, pattern: 'carbon', color2: '#6a6c70', metal2: 1, amount: .7, scale: 1.5, bump: .8, density: 7850, friction: .8, bounce: .4, hit: 'metal' });
  M('metal.heat_tint', 'Heat-tinted steel (exhaust blue)', 'M', '#9a9cb0', { metal: 1, rough: .25, film: .7, filmNm: 330, density: 7850, friction: .5, bounce: .4, hit: 'metal' });
  M('metal.boiler_plate', 'Boiler plate (riveted, bare)', 'M', '#8a8c90', { metal: 1, rough: .5, pattern: 'pitted', color2: '#6e7074', metal2: 1, rough2: .6, amount: .3, bump: .3, ptg: 'rivets', ptgP: { paint: 'bare' }, density: 7850, friction: .6, bounce: .4, hit: 'metal' });
  /* ---- stone, ceramics and masonry ---- */
  M('stone.quartzite', 'Quartzite', 'S', '#d9d2c8', { rough: .4, sss: .1, pattern: 'grains', color2: '#b8aea0', amount: .3, bump: .15, density: 2650, friction: .6, bounce: .2 });
  M('stone.gneiss', 'Gneiss (banded)', 'S', '#9a9590', { rough: .6, pattern: 'strata', color2: '#3e3c3a', amount: .7, scale: 1.8, bump: .15, density: 2750, friction: .7, bounce: .2 });
  M('stone.pumice', 'Pumice', 'S', '#c8c2b8', { rough: .97, pattern: 'pitted', color2: '#9a948a', amount: .9, scale: 1.5, bump: 1, density: 640, friction: .8, bounce: .15 });
  M('stone.porphyry', 'Porphyry', 'S', '#6a3a44', { rough: .35, pattern: 'speckle', color2: '#d8c0b8', amount: .5, scale: 1.2, bump: 0, density: 2600, friction: .6, bounce: .2 });
  M('stone.diorite', 'Diorite', 'S', '#cfd0cc', { rough: .4, pattern: 'speckle', color2: '#2a2c2e', amount: .55, scale: 1.6, bump: 0, density: 2850, friction: .6, bounce: .2 });
  M('stone.conglomerate', 'Conglomerate (puddingstone)', 'S', '#9a7a62', { rough: .8, pattern: 'stones', color2: '#5a4638', amount: .6, scale: .7, bump: .4, density: 2500, friction: .7, bounce: .2 });
  M('stone.aggregate', 'Exposed aggregate concrete', 'S', '#a8a296', { rough: .85, pattern: 'stones', color2: '#6e6a62', amount: .5, scale: 2.5, bump: .7, density: 2400, friction: .8, bounce: .15 });
  M('stone.cracked_concrete', 'Cracked concrete', 'S', '#a6a39c', { rough: .9, pattern: 'cracks', color2: '#4a4844', amount: .08, scale: .6, bump: .8, density: 2400, friction: .7, bounce: .15 });
  M('stone.adobe', 'Adobe', 'S', '#b8875c', { rough: .95, pattern: 'grains', color2: '#96683e', amount: .4, bump: .5, density: 1600, friction: .7, bounce: .1, hit: 'dirt' });
  M('stone.rammed_earth', 'Rammed earth', 'S', '#b08a62', { rough: .92, pattern: 'strata', color2: '#8a6644', amount: .5, scale: .6, bump: .3, density: 2000, friction: .7, bounce: .1, hit: 'dirt' });
  M('stone.blue_brick', 'Engineering brick (blue)', 'S', '#3c4250', { rough: .5, pattern: 'brick', color2: '#a8a8a4', rough2: .95, bump: .7, density: 2200, friction: .7, bounce: .15 });
  M('stone.zellige', 'Zellige tile (teal)', 'S', '#1f7a7a', { rough: .1, ior: 1.52, pattern: 'tiles', color2: '#d8d2c0', rough2: .9, scale: 2, bump: .7, density: 2300, friction: .5, bounce: .3, hit: 'ceramic' });
  M('stone.bone_china', 'Bone china', 'S', '#f8f6f0', { rough: .06, ior: 1.5, sss: .6, sssColor: '#fff4e0', density: 2400, friction: .4, bounce: .3, hit: 'ceramic' });
  M('stone.raku', 'Raku glaze (crackle)', 'S', '#e8e4d8', { rough: .12, pattern: 'cracks', color2: '#2a2826', amount: .1, scale: 2, bump: .05, density: 2200, friction: .4, bounce: .3, hit: 'ceramic' });
  M('stone.venetian_plaster', 'Venetian plaster (polished)', 'S', '#d8c8b0', { rough: .2, pattern: 'patches', color2: '#c4b294', rough2: .3, amount: .5, bump: 0, density: 1700, friction: .5, bounce: .2 });
  M('stone.gold_granite', 'Gold granite', 'S', '#c8a868', { rough: .14, pattern: 'speckle', color2: '#5a4428', amount: .5, scale: 1.4, bump: 0, ptg: 'granite', ptgP: { stone: 'gold' }, ptgIso: 1, density: 2700, friction: .5, bounce: .2 });
  M('stone.mosaic_warm', 'Roman mosaic (warm)', 'S', '#b8875a', { rough: .5, pattern: 'tiles', color2: '#d8d0c0', rough2: .9, scale: 6, bump: .6, ptg: 'mosaic', ptgP: { palette: 'warm' }, density: 2300, friction: .6, bounce: .2, hit: 'ceramic' });
  M('stone.terrazzo_pink', 'Pink terrazzo', 'S', '#e0b8b0', { rough: .14, pattern: 'speckle', variant: 1, color2: '#7a4a48', amount: .4, scale: 1.3, bump: 0, ptg: 'terrazzo', ptgP: { base: 'pink' }, density: 2400, friction: .5, bounce: .2 });
  /* ---- wood ---- */
  M('wood.ash', 'Ash wood', 'W', '#d8c49a', { rough: .6, pattern: 'wood', color2: '#a88a5a', amount: .6, bump: .3, density: 680, friction: .6, bounce: .35, hit: 'wood' });
  M('wood.beech', 'Beech', 'W', '#d9b88a', { rough: .6, pattern: 'wood', color2: '#c09a68', amount: .35, scale: 1.3, bump: .2, density: 720, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.rosewood', 'Rosewood', 'W', '#5a2a22', { rough: .4, coat: .3, pattern: 'wood', color2: '#2a1210', amount: .75, bump: .2, density: 850, friction: .5, bounce: .3, hit: 'wood' });
  M('wood.zebrawood', 'Zebrawood', 'W', '#c8a468', { rough: .5, pattern: 'wood', color2: '#3a2818', amount: .9, scale: 1.8, bump: .2, density: 800, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.wenge', 'Wenge', 'W', '#3a2a20', { rough: .55, pattern: 'wood', color2: '#1a120c', amount: .7, scale: 2.2, bump: .3, density: 870, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.purpleheart', 'Purpleheart', 'W', '#6a3058', { rough: .5, pattern: 'wood', color2: '#4a1e3e', amount: .4, bump: .2, density: 880, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.balsa', 'Balsa', 'W', '#e8d8b4', { rough: .85, pattern: 'wood', color2: '#d4c098', amount: .25, bump: .15, density: 160, friction: .6, bounce: .2, hit: 'wood' });
  M('wood.redwood', 'Redwood', 'W', '#8a4630', { rough: .65, pattern: 'wood', color2: '#5e2c1c', amount: .55, bump: .35, density: 450, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.spalted_maple', 'Spalted maple', 'W', '#e0cfa8', { rough: .5, pattern: 'veins', color2: '#2a2420', amount: .45, bump: 0, density: 650, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.burl', 'Burl walnut (veneer)', 'W', '#6a4428', { rough: .2, coat: .8, pattern: 'patches', color2: '#2e1c10', amount: .7, scale: 2, bump: 0, density: 650, friction: .4, bounce: .3, hit: 'wood' });
  M('wood.barn', 'Reclaimed barn wood', 'W', '#7a6a5a', { rough: .95, pattern: 'wood', color2: '#3e342a', amount: .8, bump: .9, density: 550, friction: .7, bounce: .25, hit: 'wood' });
  M('wood.limed_oak', 'Limed oak (whitewashed)', 'W', '#d8d0c0', { rough: .7, pattern: 'wood', color2: '#f0ece2', amount: .5, bump: .3, density: 750, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.grey_boards', 'Grey-washed floorboards', 'W', '#a8a49c', { rough: .7, pattern: 'wood', color2: '#7a766e', amount: .5, bump: .3, ptg: 'floorboards', ptgP: { wood: 'grey', gloss: .2 }, density: 700, friction: .6, bounce: .3, hit: 'wood' });
  M('wood.white_wicker', 'White wicker', 'W', '#f0ece0', { rough: .7, pattern: 'weave', color2: '#b8b0a0', scale: .8, amount: .9, bump: .9, ptg: 'wicker', ptgP: { tone: 'white' }, density: 400, friction: .6, bounce: .3, hit: 'wood' });
  /* ---- plastic and rubber ---- */
  M('plastic.toy_brick', 'Toy brick plastic (red)', 'P', '#c8141c', { rough: .12, ior: 1.53, density: 1050, friction: .4, bounce: .5, hit: 'plastic' });
  M('plastic.pu_foam', 'Polyurethane foam (yellow)', 'P', '#e8d070', { rough: 1, pattern: 'cells', color2: '#d0b454', amount: .5, scale: 1, bump: .9, density: 30, friction: .8, bounce: .2, hit: 'cloth' });
  M('rubber.latex', 'Latex (glossy black)', 'P', '#0c0c0e', { rough: .08, ior: 1.52, density: 950, friction: .9, bounce: .7, hit: 'plastic' });
  M('rubber.gum', 'Natural rubber (gum)', 'P', '#c89a50', { rough: .5, sss: .6, sssColor: '#e8b060', density: 930, friction: .95, bounce: .8, hit: 'plastic' });
  M('plastic.cling_film', 'Cling film', 'P', '#ffffff', { rough: .03, ior: 1.5, trans: 1, thin: 1, film: .25, filmNm: 420, density: 920, friction: .6, bounce: .05, hit: 'plastic' });
  M('plastic.tarp', 'Tarpaulin (blue)', 'P', '#1a50a8', { rough: .45, pattern: 'weave', color2: '#143f88', scale: 1, amount: .5, bump: .4, density: 950, friction: .5, bounce: .1, hit: 'cloth' });
  M('plastic.kevlar', 'Kevlar weave (aramid)', 'P', '#c8a828', { rough: .5, aniso: .5, pattern: 'carbon', color2: '#8a7218', amount: .7, bump: .3, density: 1440, friction: .5, bounce: .3, hit: 'cloth' });
  M('plastic.forged_carbon', 'Forged carbon', 'P', '#1c1c20', { rough: .3, coat: 1, coatRough: .04, pattern: 'patches', color2: '#55555c', rough2: .35, amount: .6, scale: 3, bump: 0, density: 1500, friction: .4, bounce: .4, hit: 'plastic' });
  M('plastic.acrylic_red', 'Acrylic (red, translucent)', 'P', '#ffffff', { rough: .02, ior: 1.49, trans: 1, absorb: '#e01828', depth: .6, density: 1180, friction: .4, bounce: .5, hit: 'plastic' });
  M('plastic.print', 'Printed plastic (layer lines)', 'P', '#e86a1c', { rough: .5, pattern: 'strata', color2: '#c85410', amount: .4, scale: 3, bump: .5, density: 1240, friction: .5, bounce: .4, hit: 'plastic' });
  M('plastic.dash', 'Textured plastic (dashboard)', 'P', '#2a2a2e', { rough: .7, pattern: 'leather', color2: '#1e1e22', scale: 1.5, amount: .4, bump: .5, density: 1100, friction: .6, bounce: .3, hit: 'plastic' });
  M('plastic.glitter', 'Glitter plastic', 'P', '#6a1ca8', { metal: .3, rough: .3, coat: 1, pattern: 'flakes', amount: 1, bump: 0, density: 1200, friction: .4, bounce: .4, hit: 'plastic' });
  M('plastic.tortoiseshell', 'Tortoiseshell (celluloid)', 'P', '#c88a2c', { rough: .1, sss: .5, sssColor: '#ffb040', pattern: 'patches', color2: '#2a140a', amount: .45, scale: .8, bump: 0, density: 1350, friction: .4, bounce: .4, hit: 'plastic' });
  M('plastic.turf', 'Artificial turf', 'P', '#2f7a2a', { rough: 1, sheen: .4, sheenColor: '#a0e080', pattern: 'fuzz', variant: 1, color2: '#1a4a18', scale: 2, amount: .7, bump: 1, density: 300, friction: .7, bounce: .2, hit: 'cloth' });
  M('rubber.ribbed_mat', 'Ribbed rubber mat', 'P', '#1c1c1e', { rough: .8, ptg: 'rubberfloor', ptgP: { style: 'ribbed' }, density: 1200, friction: .95, bounce: .5, hit: 'plastic' });
  M('rubber.tractor', 'Tractor tyre tread', 'P', '#151517', { rough: .85, ptg: 'tyre', ptgP: { tread: 'tractor' }, density: 1150, friction: 1, frictionRule: 'max', bounce: .6, hit: 'plastic' });
  /* ---- glass and gems ---- */
  M('gem.topaz', 'Topaz (blue)', 'C', '#ffffff', { rough: .01, ior: 1.62, trans: 1, disp: .3, absorb: '#58b8e8', depth: .9, density: 3500, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.citrine', 'Citrine', 'C', '#ffffff', { rough: .01, ior: 1.55, trans: 1, disp: .25, absorb: '#f0b028', depth: .9, density: 2650, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.aquamarine', 'Aquamarine', 'C', '#ffffff', { rough: .01, ior: 1.58, trans: 1, disp: .25, absorb: '#9adfe0', depth: 1.2, density: 2700, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.peridot', 'Peridot', 'C', '#ffffff', { rough: .01, ior: 1.67, trans: 1, disp: .3, absorb: '#9acb2c', depth: .9, density: 3300, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.tanzanite', 'Tanzanite', 'C', '#ffffff', { rough: .01, ior: 1.69, trans: 1, disp: .35, absorb: '#5a48c8', depth: .8, density: 3350, friction: .2, bounce: .5, hit: 'glass' });
  M('gem.moonstone', 'Moonstone', 'C', '#e8ecf0', { rough: .2, ior: 1.52, sss: .7, sssColor: '#cfe4ff', film: .5, filmNm: 470, density: 2560, friction: .4, bounce: .4, hit: 'ceramic' });
  M('gem.labradorite', 'Labradorite', 'C', '#3a4048', { rough: .2, film: .6, filmNm: 470, pattern: 'strata', color2: '#22262c', amount: .4, bump: 0, density: 2700, friction: .4, bounce: .3, hit: 'ceramic' });
  M('gem.malachite', 'Malachite', 'C', '#1f8a5a', { rough: .2, pattern: 'strata', color2: '#0c4a2e', amount: .8, scale: 2.5, bump: 0, density: 3800, friction: .4, bounce: .3, hit: 'ceramic' });
  M('gem.tiger_eye', 'Tiger eye', 'C', '#b87a1c', { rough: .2, aniso: .7, pattern: 'strata', color2: '#4a2c0a', amount: .7, scale: 3, bump: 0, density: 2650, friction: .4, bounce: .3, hit: 'ceramic' });
  M('gem.jasper', 'Red jasper', 'C', '#9a2e20', { rough: .25, pattern: 'patches', color2: '#5a1810', amount: .5, bump: 0, density: 2600, friction: .4, bounce: .3, hit: 'ceramic' });
  M('gem.carnelian', 'Carnelian', 'C', '#d8502a', { rough: .12, ior: 1.54, sss: .6, sssColor: '#ff7a30', density: 2600, friction: .4, bounce: .4, hit: 'ceramic' });
  M('gem.hematite', 'Hematite', 'C', '#4a4c52', { metal: .9, rough: .08, density: 5260, friction: .4, bounce: .3, hit: 'ceramic' });
  M('gem.pyrite', 'Pyrite', 'C', '#d8c070', { metal: 1, rough: .2, pattern: 'cells', color2: '#a89040', metal2: 1, amount: .4, bump: .5, density: 5000, friction: .5, bounce: .3, hit: 'metal' });
  M('gem.black_pearl', 'Black pearl', 'C', '#2a2c34', { rough: .18, ior: 1.6, sss: .1, film: .3, filmNm: 520, density: 2700, friction: .4, bounce: .4, hit: 'ceramic' });
  M('gem.nacre', 'Mother of pearl', 'C', '#eee8e0', { rough: .15, ior: 1.6, sss: .3, sssColor: '#fff0e8', film: .7, filmNm: 480, pattern: 'strata', color2: '#d8d0e0', amount: .3, bump: 0, density: 2700, friction: .4, bounce: .4, hit: 'ceramic' });
  M('gem.coral', 'Red coral', 'C', '#d8402c', { rough: .3, sss: .4, sssColor: '#ff6a50', pattern: 'pitted', color2: '#b83020', amount: .2, bump: .1, density: 2650, friction: .5, bounce: .3, hit: 'ceramic' });
  M('gem.goldstone', 'Goldstone (aventurine glass)', 'C', '#7a3a1c', { metal: .4, rough: .08, coat: 1, pattern: 'flakes', amount: 1, bump: 0, density: 2600, friction: .3, bounce: .5, hit: 'glass' });
  M('glass.sea', 'Sea glass', 'C', '#ffffff', { rough: .42, ior: 1.52, trans: 1, absorb: '#c8eee2', depth: .5, density: 2500, friction: .6, bounce: .5, hit: 'glass' });
  M('glass.amber', 'Amber glass (brown bottle)', 'C', '#ffffff', { rough: .02, ior: 1.52, trans: 1, absorb: '#a85a14', depth: .4, density: 2500, friction: .4, bounce: .6, hit: 'glass' });
  M('glass.milk', 'Milk glass', 'C', '#f4f2ee', { rough: .1, ior: 1.5, sss: .8, sssColor: '#ffffff', density: 2500, friction: .4, bounce: .6, hit: 'glass' });
  M('glass.uranium', 'Uranium glass', 'C', '#ffffff', { rough: .02, ior: 1.52, trans: 1, absorb: '#c8f060', depth: .8, emit: '#7cff3a', glow: .25, density: 2600, friction: .4, bounce: .6, hit: 'glass' });
  M('gem.emerald_cluster', 'Emerald crystal cluster', 'C', '#2fa860', { rough: .1, ior: 1.58, sss: .5, sssColor: '#60e090', ptg: 'crystals', ptgP: { gem: 'emerald' }, ptgIso: 1, density: 2750, friction: .4, bounce: .4, hit: 'glass' });
  /* ---- liquid and ice ---- */
  M('liquid.beer', 'Beer (lager)', 'L', '#ffffff', { rough: 0, ior: 1.345, trans: 1, absorb: '#f0b428', depth: .8, density: 1010, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.whisky', 'Whisky', 'L', '#ffffff', { rough: 0, ior: 1.36, trans: 1, absorb: '#c86a14', depth: .7, density: 940, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.cola', 'Cola', 'L', '#ffffff', { rough: 0, ior: 1.34, trans: 1, absorb: '#3a1606', depth: .25, density: 1040, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.maple_syrup', 'Maple syrup', 'L', '#ffffff', { rough: .02, ior: 1.48, trans: 1, absorb: '#a84a0c', depth: .5, density: 1330, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.caramel', 'Caramel', 'L', '#c87a28', { rough: .08, ior: 1.5, sss: .6, sssColor: '#ffa040', density: 1400, friction: .1, bounce: 0, hit: 'water' });
  M('liquid.ketchup', 'Ketchup', 'L', '#b01810', { rough: .2, sss: .4, sssColor: '#ff3020', density: 1150, friction: .1, bounce: 0, hit: 'water' });
  M('liquid.cream', 'Cream', 'L', '#fbf4e0', { rough: .2, ior: 1.36, sss: .9, sssColor: '#fff0d0', density: 1010, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.motor_oil', 'Motor oil', 'L', '#ffffff', { rough: .01, ior: 1.47, trans: 1, absorb: '#c88a18', depth: .6, density: 870, friction: .02, frictionRule: 'min', bounce: 0, hit: 'water' });
  M('liquid.swamp', 'Swamp water', 'L', '#ffffff', { rough: .05, ior: 1.333, trans: 1, absorb: '#5a6a28', depth: 1.5, pattern: 'ripples', bump: .15, density: 1000, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.lagoon', 'Lagoon water (turquoise)', 'L', '#ffffff', { rough: 0, ior: 1.34, trans: 1, absorb: '#8fe8e0', depth: 2, pattern: 'ripples', bump: .2, density: 1025, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.acid', 'Acid (glowing green)', 'L', '#ffffff', { rough: 0, ior: 1.37, trans: 1, absorb: '#70f040', depth: .6, emit: '#50ff20', glow: .5, pattern: 'ripples', bump: .2, density: 1200, friction: .05, bounce: 0, hit: 'water' });
  M('liquid.jelly', 'Jelly (red)', 'L', '#ffffff', { rough: .05, ior: 1.35, trans: .9, absorb: '#e01830', depth: .5, density: 1050, friction: .3, bounce: .4, hit: 'flesh' });
  M('liquid.ferrofluid', 'Ferrofluid', 'L', '#050506', { metal: .2, rough: .03, coat: 1, pattern: 'cells', color2: '#0a0a0c', amount: .2, scale: .5, bump: 1, density: 1200, friction: .05, bounce: 0, hit: 'water' });
  M('ice.lake', 'Lake ice (cracked)', 'L', '#a8d0dc', { rough: .08, ior: 1.31, sss: .4, sssColor: '#b0e8ff', pattern: 'cracks', color2: '#e8f8ff', amount: .1, bump: .2, ptg: 'ice', ptgP: { tint: 'clear', snow: .05 }, ptgIso: 1, density: 917, friction: .03, frictionRule: 'min', bounce: .05, hit: 'ice' });
  /* ---- fabric and leather ---- */
  M('fabric.chiffon', 'Chiffon (sheer)', 'F', '#ffffff', { rough: .5, trans: .85, thin: 1, absorb: '#f0c8d8', sheen: .5, sheenColor: '#ffe8f0', pattern: 'weave', variant: 2, color2: '#e8b8cc', scale: 3, amount: .2, bump: .1, density: 300, friction: .3, bounce: .05, hit: 'cloth' });
  M('fabric.ripstop', 'Ripstop nylon', 'F', '#e8601c', { rough: .5, sheen: .3, pattern: 'tiles', color2: '#c84c10', rough2: .5, scale: 3, bump: .2, density: 600, friction: .4, bounce: .1, hit: 'cloth' });
  M('fabric.fleece', 'Polyester fleece', 'F', '#2a5a8a', { rough: 1, sheen: .8, sheenColor: '#a0c8f0', pattern: 'fuzz', color2: '#1e4468', scale: 1.5, amount: .5, bump: .6, density: 250, friction: .7, bounce: .1, hit: 'cloth' });
  M('fabric.cashmere', 'Cashmere', 'F', '#c8b8a0', { rough: 1, sheen: .9, sheenColor: '#fff0dc', pattern: 'fuzz', color2: '#b4a288', scale: 3, amount: .3, bump: .3, density: 300, friction: .6, bounce: .1, hit: 'cloth' });
  M('fabric.brocade', 'Brocade (gold thread)', 'F', '#7a1420', { rough: .5, sheen: .5, pattern: 'weave', variant: 1, color2: '#d8b040', metal2: .8, rough2: .35, scale: .8, amount: .8, bump: .4, density: 700, friction: .5, bounce: .1, hit: 'cloth' });
  M('fabric.lame', 'Lamé (gold)', 'F', '#e8c050', { metal: .8, rough: .35, sheen: .3, pattern: 'weave', variant: 2, color2: '#b89030', metal2: .8, scale: 3, amount: .4, bump: .3, density: 600, friction: .4, bounce: .1, hit: 'cloth' });
  M('fabric.sequins', 'Sequins', 'F', '#c81840', { metal: .7, rough: .2, pattern: 'spangle', scale: 3, amount: .9, bump: .6, density: 700, friction: .4, bounce: .1, hit: 'cloth' });
  M('fabric.taffeta', 'Shot silk (taffeta)', 'F', '#1c7a8a', { rough: .3, aniso: .6, film: .6, filmNm: 620, sheen: .5, sheenColor: '#ffc0e8', pattern: 'weave', variant: 2, color2: '#8a1c6a', scale: 3, amount: .2, bump: .1, density: 700, friction: .3, bounce: .1, hit: 'cloth' });
  M('fabric.spandex', 'Spandex (glossy)', 'F', '#101014', { rough: .25, aniso: .3, sheen: .6, sheenColor: '#c0c0ff', density: 1200, friction: .5, bounce: .2, hit: 'cloth' });
  M('fabric.waxed', 'Waxed cotton', 'F', '#3a4a2e', { rough: .45, coat: .4, coatRough: .3, pattern: 'weave', color2: '#2e3c24', scale: 2.5, amount: .3, bump: .2, density: 700, friction: .6, bounce: .1, hit: 'cloth' });
  M('fabric.gauze', 'Gauze', 'F', '#f4f0e6', { rough: .9, trans: .5, thin: 1, absorb: '#f4f0e6', pattern: 'weave', color2: '#d8d2c4', scale: .8, amount: .8, bump: .5, density: 150, friction: .6, bounce: .05, hit: 'cloth' });
  M('fabric.shearling', 'Sheepskin (shearling)', 'F', '#f0e6d0', { rough: 1, sheen: 1, sheenColor: '#fff8e8', pattern: 'fuzz', variant: 1, color2: '#d8c8a8', scale: 2.2, amount: .6, bump: 1, density: 250, friction: .7, bounce: .1, hit: 'cloth' });
  M('fabric.crocodile', 'Crocodile leather', 'F', '#2e3a1e', { rough: .35, coat: .4, pattern: 'cells', color2: '#141c0c', amount: .7, scale: .5, bump: .9, density: 900, friction: .6, bounce: .2, hit: 'cloth' });
  M('fabric.ostrich', 'Ostrich leather', 'F', '#8a5a34', { rough: .5, pattern: 'pitted', color2: '#6a4022', amount: .5, scale: .25, bump: .7, density: 900, friction: .6, bounce: .2, hit: 'cloth' });
  M('fabric.rope', 'Hemp rope', 'F', '#b89a68', { rough: .95, pattern: 'weave', color2: '#6e5a38', scale: .6, amount: .9, bump: 1, density: 900, friction: .8, bounce: .1, hit: 'cloth' });
  M('fabric.red_leather', 'Red leather', 'F', '#8a1c1c', { rough: .5, pattern: 'leather', color2: '#6a1212', amount: .3, bump: .4, ptg: 'leather', ptgP: { color: 'red', stitch: 'no' }, ptgIso: 1, density: 900, friction: .6, bounce: .2, hit: 'cloth' });
  M('fabric.quilt_navy', 'Quilted jacket (navy)', 'F', '#1c2a4a', { rough: .6, sheen: .4, pattern: 'weave', color2: '#141e36', scale: 2, amount: .3, bump: .3, ptg: 'quilted', ptgP: { fabric: 'navy', buttons: 'no' }, density: 300, friction: .5, bounce: .2, hit: 'cloth' });
  M('fabric.black_watch', 'Black Watch tartan', 'F', '#1c2a3a', { rough: .95, sheen: .4, pattern: 'weave', variant: 1, color2: '#1c3a2a', scale: .5, amount: .9, bump: .5, ptg: 'plaid', ptgP: { sett: 'black' }, density: 500, friction: .7, bounce: .1, hit: 'cloth' });
  M('fabric.striped_carpet', 'Striped carpet (blue)', 'F', '#2a4a7a', { rough: 1, sheen: .5, pattern: 'fuzz', color2: '#1e3558', scale: 2, amount: .5, bump: .7, ptg: 'carpet', ptgP: { pattern: 'stripes', color: 'blue' }, density: 400, friction: .8, bounce: .1, hit: 'cloth' });
  M('fabric.baize', 'Billiard cloth (baize)', 'F', '#1a6a3a', { rough: 1, sheen: .5, sheenColor: '#a0e0b8', pattern: 'fuzz', color2: '#145a30', scale: 4, amount: .2, bump: .15, ptg: 'carpet', ptgP: { color: 'green', pile: .2 }, density: 400, friction: .5, bounce: .1, hit: 'cloth' });
  /* ---- ground and plants ---- */
  M('ground.salt_flat', 'Salt flat', 'N', '#ece8e0', { rough: .8, pattern: 'cracks', color2: '#c8c0b0', amount: .12, scale: .5, bump: .4, density: 2100, friction: .6, bounce: .05, hit: 'dirt' });
  M('ground.laterite', 'Red soil (laterite)', 'N', '#a8482a', { rough: .95, pattern: 'grains', color2: '#7a2e18', amount: .5, bump: .6, density: 1500, friction: .7, bounce: .03, hit: 'dirt' });
  M('ground.coral_sand', 'Coral sand (white)', 'N', '#f0e6d4', { rough: .93, pattern: 'grains', color2: '#e0c8b8', amount: .3, bump: .4, density: 1500, friction: .6, bounce: .02, hit: 'dirt' });
  M('ground.shells', 'Shell beach', 'N', '#e0d4c0', { rough: .8, pattern: 'speckle', variant: 1, color2: '#b89a88', amount: .6, scale: 1.5, bump: .5, density: 1400, friction: .6, bounce: .05, hit: 'dirt' });
  M('ground.compost', 'Compost', 'N', '#2e2218', { rough: 1, pattern: 'grains', color2: '#5a4630', amount: .6, bump: .8, density: 800, friction: .7, bounce: .02, hit: 'dirt' });
  M('ground.sawdust', 'Sawdust', 'N', '#d8b888', { rough: 1, pattern: 'grains', color2: '#b89460', amount: .5, bump: .7, density: 210, friction: .7, bounce: .02, hit: 'dirt' });
  M('plant.lichen', 'Lichen on rock', 'N', '#6e6e68', { rough: .95, pattern: 'patches', color2: '#b8c070', rough2: 1, amount: .5, bump: .5, density: 2500, friction: .7, bounce: .2 });
  M('plant.cactus', 'Cactus skin', 'N', '#3f7a3a', { rough: .5, sss: .3, sssColor: '#80c060', pattern: 'speckle', color2: '#e8e0b0', amount: .15, scale: .6, bump: .3, density: 950, friction: .6, bounce: .2, hit: 'flesh' });
  M('plant.hedge', 'Hedge (boxwood)', 'N', '#2e5a22', { rough: 1, sheen: .3, sheenColor: '#a0e080', pattern: 'fuzz', variant: 1, color2: '#163a10', scale: .8, amount: .8, bump: 1, density: 300, friction: .7, bounce: .2, hit: 'dirt' });
  M('plant.stump', 'Tree stump (growth rings)', 'N', '#c8a878', { rough: .8, pattern: 'wood', color2: '#7a5a34', amount: .8, scale: 3, bump: .3, density: 700, friction: .7, bounce: .25, hit: 'wood' });
  M('ground.crushed_stone', 'Crushed stone (ballast)', 'N', '#7a7872', { rough: .92, pattern: 'stones', color2: '#4a4844', amount: .6, scale: 1.5, bump: 1, ptg: 'gravel', ptgP: { color: 'mixed', round: .3, size: 14 }, ptgIso: 1, density: 1600, friction: .7, bounce: .1, hit: 'dirt' });
  M('plant.tall_grass', 'Tall grass', 'N', '#4a7a2a', { rough: 1, sheen: .3, sheenColor: '#c0e890', pattern: 'fuzz', variant: 1, color2: '#2a4a18', scale: 1.2, amount: .8, bump: 1, ptg: 'meadow', ptgP: { flowers: 0 }, ptgIso: 1, density: 300, friction: .6, bounce: .1, hit: 'dirt' });
  M('ground.asteroid', 'Asteroid surface', 'N', '#3a3836', { rough: .97, pattern: 'pitted', color2: '#1e1c1a', amount: .7, scale: .5, bump: 1, ptg: 'moon', ptgP: { tone: 'dark' }, ptgIso: 1, density: 2000, friction: .8, bounce: .1, hit: 'dirt' });
  M('ground.sandstone_face', 'Sandstone rock face', 'N', '#b88a5a', { rough: .9, pattern: 'strata', color2: '#8a6238', amount: .5, bump: .7, ptg: 'rockface', ptgP: { rock: 'sandstone' }, ptgIso: 1, density: 2300, friction: .8, bounce: .2 });
  /* ---- organic and food ---- */
  M('organic.parchment', 'Parchment', 'O', '#e8d8b0', { rough: .8, sss: .3, sssColor: '#f0d090', pattern: 'patches', color2: '#c8b080', amount: .3, bump: .1, density: 900, friction: .5, bounce: .1, hit: 'cloth' });
  M('organic.kraft', 'Kraft paper', 'O', '#b8905c', { rough: .9, pattern: 'grains', color2: '#a07a48', amount: .3, bump: .15, density: 700, friction: .5, bounce: .1, hit: 'cloth' });
  M('organic.papyrus', 'Papyrus', 'O', '#d8c088', { rough: .9, pattern: 'weave', color2: '#b09a5c', scale: .7, amount: .5, bump: .3, density: 600, friction: .5, bounce: .1, hit: 'cloth' });
  M('organic.washi', 'Rice paper (washi)', 'O', '#f6f2e6', { rough: .9, sss: .9, sssColor: '#fff6e0', pattern: 'veins', color2: '#e0d8c4', amount: .2, bump: .05, density: 400, friction: .5, bounce: .05, hit: 'cloth' });
  M('organic.enamel', 'Tooth enamel', 'O', '#f4f0e4', { rough: .15, ior: 1.63, sss: .5, sssColor: '#fff0d8', density: 2900, friction: .4, bounce: .3, hit: 'ceramic' });
  M('organic.antler', 'Antler', 'O', '#c8b490', { rough: .7, pattern: 'bark', color2: '#7a623e', amount: .4, scale: 3, bump: .5, density: 1800, friction: .5, bounce: .3, hit: 'wood' });
  M('organic.sea_sponge', 'Sea sponge', 'O', '#d8b060', { rough: 1, pattern: 'pitted', color2: '#8a6420', amount: .95, scale: .5, bump: 1, density: 60, friction: .8, bounce: .3, hit: 'cloth' });
  M('food.butter', 'Butter', 'O', '#f8e080', { rough: .4, ior: 1.46, sss: .9, sssColor: '#ffe890', density: 910, friction: .2, bounce: .05, hit: 'flesh' });
  M('food.raw_meat', 'Raw beef', 'O', '#a8242c', { rough: .35, sss: .7, sssColor: '#ff3030', pattern: 'veins', color2: '#f0d8c8', amount: .4, bump: .05, density: 1050, friction: .6, bounce: .1, hit: 'flesh' });
  M('food.salmon', 'Salmon flesh', 'O', '#f08a60', { rough: .35, sss: .7, sssColor: '#ff9a70', pattern: 'strata', color2: '#f8d0b8', amount: .5, scale: 3, bump: .05, density: 1050, friction: .5, bounce: .1, hit: 'flesh' });
  M('food.watermelon', 'Watermelon flesh', 'O', '#e83a48', { rough: .5, sss: .7, sssColor: '#ff5060', pattern: 'speckle', color2: '#1a1410', amount: .12, scale: .5, bump: .1, density: 960, friction: .4, bounce: .1, hit: 'flesh' });
  M('food.apple', 'Apple skin (red)', 'O', '#b81420', { rough: .2, coat: .5, sss: .2, sssColor: '#ff6040', pattern: 'speckle', color2: '#e8c860', amount: .2, scale: 3, bump: 0, density: 850, friction: .4, bounce: .2, hit: 'flesh' });
  M('food.banana', 'Banana peel', 'O', '#f0d038', { rough: .5, sss: .2, sssColor: '#fff080', pattern: 'patches', color2: '#5a3a14', amount: .15, bump: .05, density: 950, friction: .3, bounce: .1, hit: 'flesh' });
  M('food.avocado', 'Avocado skin', 'O', '#26301a', { rough: .7, pattern: 'pitted', color2: '#141a0c', amount: .8, scale: .8, bump: .8, density: 1000, friction: .6, bounce: .15, hit: 'flesh' });
  M('food.tomato', 'Tomato skin', 'O', '#d8201a', { rough: .12, coat: .4, sss: .4, sssColor: '#ff4030', density: 950, friction: .4, bounce: .15, hit: 'flesh' });
  M('food.pumpkin', 'Pumpkin', 'O', '#e87818', { rough: .5, sss: .3, sssColor: '#ffa040', pattern: 'strata', color2: '#c85a0c', amount: .3, scale: .3, bump: .3, density: 800, friction: .5, bounce: .15, hit: 'flesh' });
  M('organic.coconut', 'Coconut shell', 'O', '#5a3c22', { rough: 1, pattern: 'fuzz', color2: '#3a2412', scale: 1.2, amount: .7, bump: .9, density: 1100, friction: .7, bounce: .3, hit: 'wood' });
  M('food.coffee_beans', 'Coffee beans', 'O', '#3a2014', { rough: .4, coat: .2, pattern: 'stones', color2: '#1a0c06', amount: .6, scale: 3, bump: 1, density: 560, friction: .5, bounce: .2, hit: 'wood' });
  M('food.cake', 'Sponge cake', 'O', '#f0d890', { rough: 1, sss: .5, sssColor: '#ffe8a0', pattern: 'pitted', color2: '#c8a850', amount: .5, scale: 1.5, bump: .4, density: 300, friction: .7, bounce: .1, hit: 'flesh' });
  M('food.fondant', 'Icing (fondant)', 'O', '#fbf6f0', { rough: .35, sss: .8, sssColor: '#fff4ee', density: 1300, friction: .5, bounce: .05, hit: 'flesh' });
  M('food.gummy', 'Gummy sweet', 'O', '#ffffff', { rough: .15, ior: 1.4, trans: .9, absorb: '#e83018', depth: .3, density: 1400, friction: .7, bounce: .5, hit: 'flesh' });
  M('food.marshmallow', 'Marshmallow', 'O', '#fdf6f4', { rough: .9, sss: .9, sssColor: '#ffe8f0', density: 200, friction: .7, bounce: .3, hit: 'flesh' });
  M('organic.petal', 'Rose petal', 'O', '#c8143c', { rough: .6, sss: .8, sssColor: '#ff4070', sheen: .6, sheenColor: '#ffb0c8', density: 600, friction: .4, bounce: .05, hit: 'cloth' });
  M('organic.snake', 'Snake skin (black)', 'O', '#1a1a1c', { rough: .3, coat: .3, pattern: 'cells', color2: '#0a0a0c', amount: .6, scale: 1.5, bump: .6, ptg: 'scales', ptgP: { color: 'black', rows: 14 }, density: 1100, friction: .4, bounce: .2, hit: 'flesh' });
  /* ---- paint and special ---- */
  M('paint.car_solid', 'Car paint (solid red)', 'X', '#c0101c', { rough: .3, coat: 1, coatRough: .02, density: 1200, friction: .4, bounce: .4, hit: 'metal' });
  M('paint.candy', 'Car paint (candy apple)', 'X', '#8a0a14', { metal: .8, rough: .25, coat: 1, coatRough: .02, pattern: 'flakes', amount: .4, bump: 0, density: 1200, friction: .4, bounce: .4, hit: 'metal' });
  M('paint.matte_wrap', 'Car wrap (matte grey)', 'X', '#5a5e64', { metal: .3, rough: .7, density: 1300, friction: .5, bounce: .4, hit: 'metal' });
  M('paint.chameleon', 'Chameleon paint (colour-shift)', 'X', '#2a1c4a', { metal: .6, rough: .25, coat: 1, film: 1, filmNm: 650, density: 1200, friction: .4, bounce: .4, hit: 'metal' });
  M('paint.primer', 'Primer (grey)', 'X', '#8a8c8e', { rough: .85, density: 1300, friction: .6, bounce: .3, hit: 'metal' });
  M('paint.hammered', 'Hammered paint (silver-grey)', 'X', '#8a9098', { metal: .5, rough: .35, pattern: 'pitted', color2: '#6e747c', metal2: .5, rough2: .4, amount: .7, scale: .4, bump: .5, density: 1300, friction: .5, bounce: .4, hit: 'metal' });
  M('paint.wrinkle', 'Wrinkle paint (black)', 'X', '#141416', { rough: .6, pattern: 'leather', color2: '#0a0a0c', scale: 3, amount: .6, bump: .8, density: 1300, friction: .6, bounce: .4, hit: 'metal' });
  M('paint.whiteboard', 'Whiteboard', 'X', '#f8f8f8', { rough: .06, coat: .5, density: 1400, friction: .3, bounce: .3, hit: 'plastic' });
  M('paint.hi_vis', 'Fluorescent paint (orange)', 'X', '#ff5a10', { rough: .6, emit: '#ff4a00', glow: .35, density: 1300, friction: .5, bounce: .3, hit: 'plastic' });
  M('special.led', 'LED panel (white)', 'X', '#ffffff', { rough: .3, emit: '#fff4e0', glow: 2.5, density: 1200, friction: .4, bounce: .4, hit: 'glass' });
  M('special.plasma', 'Plasma (purple)', 'X', '#2a0a4a', { rough: .3, emit: '#a040ff', glow: 2, emitMask: 1, pattern: 'cracks', color2: '#e0b0ff', amount: .3, bump: 0, density: 1, friction: .05, bounce: 0, hit: 'water' });
  M('special.embers', 'Glowing embers', 'X', '#1a1412', { rough: .95, emit: '#ff5a10', glow: 2, emitMask: 1, pattern: 'cracks', color2: '#3a2a22', amount: .3, scale: 1.5, bump: .8, density: 400, friction: .7, bounce: .1, hit: 'wood' });
  M('special.force_field', 'Force field (blue)', 'X', '#ffffff', { rough: 0, ior: 1.1, trans: 1, thin: 1, absorb: '#c0e0ff', emit: '#3080ff', glow: .4, film: .5, filmNm: 450, density: 1, friction: .05, bounce: .9, hit: 'glass' });
  M('special.camo', 'Camouflage paint', 'X', '#6a7a48', { rough: .85, pattern: 'patches', color2: '#2e2a1c', amount: .5, scale: .4, bump: 0, density: 1300, friction: .6, bounce: .3, hit: 'metal' });
  M('special.urushi', 'Urushi lacquer (red)', 'X', '#9a1410', { rough: .04, coat: 1, coatRough: .02, density: 1100, friction: .3, bounce: .3, hit: 'wood' });
  M('special.ultra_black', 'Ultra-black coating', 'X', '#010101', { rough: 1, spec: 0, density: 1000, friction: .6, bounce: .2, hit: 'plastic' });
  M('special.toxic', 'Alien hive (toxic)', 'X', '#5a8a2a', { rough: .4, sss: .6, sssColor: '#a0ff40', pattern: 'veins', color2: '#2a4a10', amount: .5, bump: .5, ptg: 'organic', ptgP: { tone: 'toxic' }, ptgIso: 1, density: 1100, friction: .7, bounce: .2, hit: 'flesh' });
  M('special.scifi_white', 'Sci-fi panels (white)', 'X', '#d8dce0', { rough: .4, pattern: 'tiles', color2: '#6a6e74', rough2: .6, scale: 1.5, bump: .6, ptg: 'scifi', ptgP: { palette: 'white' }, density: 2700, friction: .5, bounce: .4, hit: 'metal' });
  /* ---- roads and paving ---- */
  M('pave.charcoal', 'Charcoal pavers (running bond)', 'R', '#3e4044', { rough: .85, pattern: 'brick', color2: '#8a8a86', rough2: .95, bump: .6, ptg: 'pavers', ptgP: { pattern: 'running', color: 'charcoal' }, density: 2200, friction: .8, bounce: .15 });
  M('pave.basket', 'Basket-weave pavers', 'R', '#9a5a40', { rough: .88, pattern: 'brick', color2: '#b0a898', rough2: .95, bump: .6, ptg: 'pavers', ptgP: { pattern: 'basket', color: 'mixed' }, density: 2100, friction: .8, bounce: .15 });
  M('pave.terracotta_hex', 'Terracotta hex tiles', 'R', '#b0603c', { rough: .8, pattern: 'tiles', color2: '#c8c0b0', rough2: .95, scale: 2, bump: .5, ptg: 'hex', ptgP: { size: 'small', color: 'terracotta' }, density: 2000, friction: .7, bounce: .2, hit: 'ceramic' });
  M('pave.patio', 'Flagstone patio (mortared)', 'R', '#8a8478', { rough: .85, pattern: 'stones', color2: '#b8b2a4', amount: .4, scale: .5, bump: .5, ptg: 'flagstone', ptgP: { fill: 'mortar' }, density: 2400, friction: .8, bounce: .15 });
  M('road.manhole', 'Manhole cover', 'R', '#4a4a4c', { metal: 1, rough: .6, pattern: 'pitted', color2: '#3a3a3c', metal2: 1, rough2: .7, amount: .5, bump: .5, ptg: 'manhole', ptgP: { pattern: 'rings' }, density: 7200, friction: .6, bounce: .2, hit: 'metal' });
  M('road.drain', 'Storm drain grate', 'R', '#444446', { metal: 1, rough: .65, pattern: 'pitted', color2: '#343436', metal2: 1, rough2: .75, amount: .5, bump: .5, ptg: 'manhole', ptgP: { pattern: 'drain', collar: 'square' }, density: 7200, friction: .6, bounce: .2, hit: 'metal' });
  M('road.playground', 'Playground rubber (EPDM)', 'R', '#c84a2a', { rough: .95, pattern: 'speckle', color2: '#2a8a4a', amount: .5, scale: 3, bump: .4, density: 1100, friction: .95, bounce: .6, hit: 'plastic' });
  M('road.running_track', 'Running track (red)', 'R', '#a83a2a', { rough: .95, pattern: 'grains', color2: '#8a2a1c', amount: .5, bump: .5, density: 1200, friction: .95, bounce: .5, hit: 'plastic' });
  M('road.clay_court', 'Clay tennis court', 'R', '#c8643a', { rough: .95, pattern: 'grains', color2: '#b0522c', amount: .3, bump: .2, density: 1600, friction: .6, bounce: .3, hit: 'dirt' });
  M('road.hard_court', 'Tennis hard court (blue)', 'R', '#2a5a9a', { rough: .8, pattern: 'grains', color2: '#244e88', amount: .2, bump: .15, density: 2300, friction: .8, bounce: .4 });
  /* ---- walls and roofs ---- */
  M('wall.split_block', 'Split-face block', 'B', '#9a968c', { rough: .95, pattern: 'brick', color2: '#b8b4aa', rough2: .95, scale: .5, bump: .9, ptg: 'cmu', ptgP: { face: 'split' }, density: 2000, friction: .8, bounce: .15 });
  M('roof.fish_slate', 'Fish-scale slate roof', 'B', '#4a4e56', { rough: .7, pattern: 'tiles', color2: '#2a2c30', rough2: .8, scale: 1.5, bump: .7, ptg: 'slate', ptgP: { shape: 'fish' }, density: 2800, friction: .6, bounce: .2 });
  M('wall.render_terracotta', 'Terracotta render (sand finish)', 'B', '#c0704a', { rough: .95, pattern: 'grains', color2: '#a85c38', amount: .3, bump: .5, ptg: 'stucco', ptgP: { finish: 'sand', color: 'terracotta', dirt: 0 }, ptgIso: 1, density: 1700, friction: .8, bounce: .15 });
  M('wall.batten', 'Board and batten (grey)', 'B', '#8a8c8e', { rough: .8, pattern: 'wood', color2: '#6a6c6e', amount: .4, bump: .5, ptg: 'siding', ptgP: { style: 'batten', color: 'grey' }, density: 550, friction: .6, bounce: .3, hit: 'wood' });
  M('wall.barn_red', 'Barn siding (red)', 'B', '#8a2a22', { rough: .85, pattern: 'wood', color2: '#5e1a14', amount: .5, bump: .6, ptg: 'siding', ptgP: { color: 'red', weather: .6 }, density: 550, friction: .6, bounce: .3, hit: 'wood' });
  M('wall.curtain', 'Glass curtain wall', 'B', '#5a7a8a', { rough: .05, ior: 1.52, pattern: 'tiles', color2: '#3a3e44', rough2: .4, metal2: 1, scale: .5, bump: .3, ptg: 'facade', ptgP: { wall: 'glass', frame: 'metal' }, density: 2500, friction: .4, bounce: .5, hit: 'glass' });
  M('roof.rusty_tin', 'Rusty corrugated iron', 'B', '#8a5a3a', { metal: .4, rough: .8, pattern: 'patches', color2: '#5a2e18', rough2: .95, metal2: 0, amount: .7, bump: .6, ptg: 'corrugated', ptgP: { rust: .9 }, ptgMetal: .3, density: 7850, friction: .7, bounce: .3, hit: 'metal' });
  M('wall.pebbledash', 'Pebble-dash wall', 'B', '#b8b0a0', { rough: .95, pattern: 'stones', color2: '#8a8272', amount: .6, scale: 3, bump: .9, ptg: 'pebbles', ptgP: { fill: 'mortar', count: 20 }, ptgIso: 1, density: 2000, friction: .9, bounce: .15 });
  M('wall.subway', 'Subway tile (white, offset)', 'B', '#f4f2ec', { rough: .07, ior: 1.52, pattern: 'brick', color2: '#a8a49a', rough2: .9, bump: .5, ptg: 'tiles', ptgP: { style: 'offset' }, density: 2300, friction: .5, bounce: .3, hit: 'ceramic' });
  M('wall.sooty_brick', 'Sooty brick (old chimney)', 'B', '#5a3a30', { rough: .95, pattern: 'brick', color2: '#3a3632', rough2: .97, bump: .8, ptg: 'brickwall', ptgP: { soot: .95, wear: .6 }, density: 1900, friction: .8, bounce: .15 });
  M('wall.plaster_peel', 'Peeling paint on plaster (blue)', 'B', '#5a8ab0', { rough: .8, pattern: 'patches', color2: '#d8d0c0', rough2: .95, amount: .4, bump: .5, ptg: 'chippedpaint', ptgP: { base: 'plaster', color: 'blue' }, ptgIso: 1, density: 1700, friction: .7, bounce: .15 });
  M('wall.acoustic_foam', 'Acoustic foam', 'B', '#2a2a2e', { rough: 1, pattern: 'tiles', color2: '#141416', rough2: 1, scale: 2, bump: 1, density: 30, friction: .9, bounce: .1, hit: 'cloth' });
  /* ---- 501 to 800: three hundred more, none a repeat (25 Dec 2026). What a kind of thing feels like, shared by its rows ---- */
  const hide = { density: 1050, friction: .6, bounce: .15, hit: 'flesh' }, fur = { rough: 1, sheen: .6, density: 300, friction: .7, bounce: .1, hit: 'cloth' };
  const cloth = { density: 500, friction: .6, bounce: .1, hit: 'cloth' }, steel = { density: 7850, friction: .6, bounce: .35, hit: 'metal' };
  const paintd = { density: 7800, friction: .5, bounce: .35, hit: 'metal' }, food = { density: 1000, friction: .5, bounce: .1, hit: 'flesh' };
  const plas = { density: 1200, friction: .5, bounce: .35, hit: 'plastic' }, rock = { density: 2600, friction: .7, bounce: .2 }, woodp = { density: 650, friction: .6, bounce: .3, hit: 'wood' };
  const gls = { density: 2500, friction: .4, bounce: .5, hit: 'glass' }, dirt = { density: 1400, friction: .7, bounce: .05, hit: 'dirt' }, cer = { density: 2200, friction: .5, bounce: .3, hit: 'ceramic' };
  const energy = { density: 1, friction: .05, bounce: 0, hit: 'water' }, rub = { density: 1150, friction: .95, bounce: .5, hit: 'plastic' };
  /* ---- interior finishes ---- */
  M('interior.wallpaper_damask', 'Damask wallpaper (gold)', 'I', '#7a1f2a', { rough: .7, pattern: 'motif', color2: '#c8a050', rough2: .4, amount: 1, bump: .1, ...cloth });
  M('interior.wallpaper_stripe', 'Regency stripe wallpaper', 'I', '#e8e0cc', { rough: .75, pattern: 'motif', variant: 6, color2: '#7f9a86', amount: 1, scale: 1.6, bump: 0, ...cloth });
  M('interior.wallpaper_dots', 'Polka-dot wallpaper', 'I', '#e6b8bc', { rough: .75, pattern: 'motif', variant: 3, color2: '#fbf6ee', amount: 1, bump: 0, ...cloth });
  M('interior.linoleum', 'Linoleum (marbled green)', 'I', '#5f7a62', { rough: .35, pattern: 'veins', color2: '#a9b89a', amount: .6, scale: 2.5, bump: 0, ...plas });
  M('interior.laminate', 'Laminate worktop (speckled)', 'I', '#cfccc4', { rough: .22, pattern: 'speckle', color2: '#6a655c', amount: .35, scale: 3, bump: 0, ...plas });
  M('interior.laminate_floor', 'Laminate floor (grey oak)', 'I', '#a49a8c', { rough: .3, pattern: 'ribs', variant: 3, color2: '#6e655a', amount: .7, bump: .2, ptg: 'floorboards', ptgP: { wood: 'grey', gloss: .9, wear: 0, boards: 6 }, ...woodp });
  M('interior.ceiling_tile', 'Acoustic ceiling tile', 'I', '#ecebe5', { rough: .97, pattern: 'pitted', color2: '#8f8d86', amount: .8, scale: 1.6, bump: .6, density: 300, friction: .7, bounce: .1 });
  M('interior.tongue_groove', 'Tongue-and-groove panelling (sage)', 'I', '#8fa08c', { rough: .5, pattern: 'ribs', variant: 3, color2: '#5e6d5c', amount: .5, bump: .6, ...woodp });
  M('interior.walnut_panel', 'Fluted walnut panel', 'I', '#6b4228', { rough: .4, pattern: 'ribs', color2: '#24130a', amount: .9, bump: 1, ...woodp });
  M('interior.grout', 'Tile grout (bare)', 'I', '#b0aca2', { rough: .97, pattern: 'grains', color2: '#8e8a80', amount: .4, scale: 1.5, bump: .35, density: 1900, friction: .8, bounce: .1 });
  M('interior.checker_vinyl', 'Slate-effect vinyl tile', 'I', '#4d5358', { rough: .45, pattern: 'tiles', color2: '#2c3033', bump: .3, ptg: 'tiles', ptgP: { color: 'green', finish: 'matte', tiles: 4 }, ptgTint: .8, ...plas });
  M('interior.penny_tile', 'Hexagon bathroom tile (white)', 'I', '#f2f1ec', { rough: .12, pattern: 'mesh', variant: 1, color2: '#f2f1ec', amount: .1, bump: .5, ptg: 'hex', ptgP: { size: 'small', color: 'concrete', moss: 0, uneven: .1 }, ptgTint: 1, ...cer });
  M('interior.stained_concrete', 'Acid-stained concrete floor', 'I', '#7c5134', { rough: .18, coat: .5, pattern: 'patches', color2: '#3a2618', amount: .6, bump: .03, ...rock });
  M('interior.cork_board', 'Pinboard felt (green)', 'I', '#2f6146', { rough: 1, sheen: .3, pattern: 'fuzz', color2: '#234a36', scale: 3, amount: .3, bump: .3, ...cloth });
  M('interior.venetian_blind', 'Venetian blind (aluminium)', 'I', '#d5d7d6', { metal: .6, rough: .35, pattern: 'ribs', variant: 4, color2: '#2a2c2c', amount: 1, scale: 1, bump: .8, ...plas });
  /* ---- walls and roofs ---- */
  M('roof.pantile', 'Clay pantile roof', 'B', '#b5552f', { rough: .85, pattern: 'ribs', variant: 2, color2: '#5a2412', amount: .8, bump: 1, ...cer });
  M('roof.pantile_blue', 'Glazed roof tile (blue)', 'B', '#1f4f8a', { rough: .12, coat: .6, pattern: 'ribs', variant: 2, color2: '#0c2140', amount: .8, bump: 1, ...cer });
  M('roof.standing_seam', 'Standing-seam metal roof', 'B', '#4c555c', { metal: .7, rough: .42, pattern: 'ribs', variant: 1, color2: '#6b757c', amount: .5, bump: .9, ...steel });
  M('roof.copper_seam', 'Green copper roof (seamed)', 'B', '#6fb09a', { rough: .75, pattern: 'ribs', variant: 1, color2: '#4a7d6b', amount: .8, bump: .9, density: 8900, friction: .6, bounce: .3, hit: 'metal' });
  M('roof.solar', 'Solar panel', 'B', '#0d1b3a', { rough: .08, coat: 1, coatRough: .02, pattern: 'grid', variant: 2, color2: '#b9c2cc', amount: 1, bump: 0, ...gls });
  M('roof.green', 'Green roof (sedum)', 'B', '#6b8a3c', { rough: 1, pattern: 'stones', color2: '#a34f3c', amount: .4, scale: 2.5, bump: 1, density: 900, friction: .7, bounce: .1, hit: 'dirt' });
  M('roof.bitumen', 'Bitumen felt roof', 'B', '#2b2d2f', { rough: .95, pattern: 'grains', variant: 1, color2: '#55585a', amount: .6, scale: 1.8, bump: .5, density: 1300, friction: .9, bounce: .15 });
  M('roof.shingle_red', 'Red asphalt shingles', 'B', '#7a2f28', { rough: .95, pattern: 'brick', color2: '#2e1512', bump: .5, ptg: 'shingles', ptgP: { color: 'red', streak: .15 }, density: 1300, friction: .9, bounce: .15 });
  M('wall.glass_block', 'Glass block wall', 'B', '#ffffff', { rough: .08, ior: 1.5, trans: .85, absorb: '#cfeee6', depth: 1.2, pattern: 'tiles', color2: '#c9ccc9', scale: .8, bump: 1, ...gls });
  M('wall.chain_link', 'Chain-link fence (dark backing)', 'B', '#a9adb0', { metal: 1, rough: .4, pattern: 'mesh', color2: '#0b0d0e', metal2: 0, rough2: 1, amount: .35, bump: 1, ...steel });
  M('wall.insulation', 'Fibreglass insulation (pink)', 'B', '#e79aa8', { rough: 1, sheen: .5, pattern: 'fuzz', color2: '#c97888', scale: 1, amount: .5, bump: 1, density: 20, friction: .8, bounce: .05, hit: 'cloth' });
  M('wall.foil_board', 'Foil-faced insulation board', 'B', '#d8dadb', { metal: 1, rough: .28, pattern: 'mesh', variant: 2, color2: '#b4b7b9', metal2: 1, amount: .1, bump: .15, density: 40, friction: .5, bounce: .1, hit: 'metal' });
  M('wall.container', 'Shipping container wall (blue)', 'B', '#1d4a7c', { rough: .55, pattern: 'ribs', color2: '#123456', amount: .5, scale: .5, bump: 1, ptg: 'corrugated', ptgP: { finish: 'blue', rust: .3, waves: 8 }, ...steel });
  M('wall.flint', 'Flint wall', 'B', '#6a6c6e', { rough: .5, pattern: 'stones', color2: '#c9c3b4', amount: .5, scale: 1, bump: 1, ...rock });
  M('wall.hazard_painted', 'Painted block wall (institutional)', 'B', '#b9c7b4', { rough: .4, pattern: 'brick', color2: '#a3b09e', scale: .5, bump: .4, ptg: 'cmu', ptgP: { face: 'painted' }, ...rock });
  /* ---- food ---- */
  M('food.rice', 'Rice', 'O', '#f3efe2', { rough: .6, sss: .5, sssColor: '#fff6e0', pattern: 'cells', color2: '#cfc8b4', amount: .4, scale: 1, bump: .5, ...food });
  M('food.pasta', 'Dried pasta', 'O', '#e6bf62', { rough: .55, sss: .4, sssColor: '#ffd678', pattern: 'ribs', color2: '#c39a40', amount: .5, bump: .5, ...food });
  M('food.sugar', 'Sugar', 'O', '#fbfaf6', { rough: .6, sss: .6, pattern: 'grains', variant: 1, color2: '#e6e4de', amount: .3, scale: 1.5, bump: .7, ...food });
  M('food.himalayan_salt', 'Pink salt block', 'O', '#f0a58c', { rough: .4, sss: .8, sssColor: '#ff9a78', pattern: 'veins', color2: '#fbdccf', amount: .6, bump: .2, ...food });
  M('food.strawberry', 'Strawberry', 'O', '#c9141f', { rough: .28, coat: .4, sss: .4, sssColor: '#ff4040', pattern: 'spots', color2: '#e8c45a', amount: 0, scale: 2.2, bump: .3, ...food });
  M('food.lemon', 'Lemon peel', 'O', '#f4d21c', { rough: .4, sss: .3, sssColor: '#fff06a', pattern: 'pitted', color2: '#d3ac10', amount: .5, scale: 1.4, bump: .5, ...food });
  M('food.kiwi', 'Kiwi skin', 'O', '#7a5a30', { rough: 1, sheen: .6, sheenColor: '#d8b880', pattern: 'fuzz', color2: '#5a3f1e', scale: 2.5, amount: .4, bump: .5, ...food });
  M('food.egg_yolk', 'Egg yolk', 'O', '#f5a30c', { rough: .08, coat: .8, sss: .8, sssColor: '#ffb020', ...food });
  M('food.pizza', 'Pizza (melted cheese)', 'O', '#edb648', { rough: .35, coat: .3, sss: .4, sssColor: '#ffce60', pattern: 'patches', color2: '#a8321a', amount: .5, scale: 1.4, bump: .5, ...food });
  M('food.bacon', 'Bacon', 'O', '#a8332c', { rough: .3, coat: .4, sss: .4, sssColor: '#ff7060', pattern: 'stripes', color2: '#f0d2b8', amount: .5, scale: 1.2, bump: .3, ...food });
  M('food.pineapple', 'Pineapple skin', 'O', '#b8842a', { rough: .7, pattern: 'scales', variant: 2, color2: '#4f5a1e', amount: .9, scale: .7, bump: 1, ...food });
  M('food.corn', 'Sweetcorn', 'O', '#f2c228', { rough: .25, sss: .4, sssColor: '#ffe060', pattern: 'cells', color2: '#c98f10', amount: .4, scale: .9, bump: 1, ...food });
  M('food.broccoli', 'Broccoli', 'O', '#3f6e2a', { rough: .95, pattern: 'cells', color2: '#264a18', amount: .5, scale: 1.8, bump: 1, ...food });
  M('food.waffle', 'Waffle', 'O', '#c98a3c', { rough: .85, pattern: 'mesh', variant: 2, color2: '#a46622', amount: .9, scale: .5, bump: 1, ...food });
  M('food.chilli', 'Aubergine skin', 'O', '#2b1030', { rough: .1, coat: .8, sss: .1, sssColor: '#7a3090', ...food });
  /* ---- fabric ---- */
  M('fabric.lace', 'Lace (over dark)', 'F', '#f4efe6', { rough: .85, pattern: 'mesh', variant: 3, color2: '#1a1518', amount: .7, bump: .5, ...cloth });
  M('fabric.camo', 'Camouflage cloth (woodland)', 'F', '#6f7446', { rough: .95, sheen: .2, pattern: 'camo', color2: '#6b4a2c', amount: .5, bump: .1, ...cloth });
  M('fabric.houndstooth', 'Houndstooth', 'F', '#efeae0', { rough: .95, sheen: .3, pattern: 'motif', variant: 2, color2: '#17171a', amount: 1, bump: .2, ...cloth });
  M('fabric.argyle', 'Argyle knit', 'F', '#8a2230', { rough: 1, sheen: .4, pattern: 'motif', variant: 4, color2: '#24365e', amount: 1, bump: .3, ...cloth });
  M('fabric.sports_mesh', 'Sports mesh', 'F', '#d8dadd', { rough: .6, sheen: .3, pattern: 'mesh', variant: 1, color2: '#3a3d42', amount: .9, scale: 3, bump: .6, ...cloth });
  M('fabric.parachute', 'Parachute silk', 'F', '#e9e6da', { rough: .4, sheen: .6, trans: .35, thin: 1, absorb: '#fff8e6', pattern: 'mesh', variant: 2, color2: '#d5d0c0', amount: 0, scale: 1, bump: .08, ...cloth });
  M('fabric.persian_rug', 'Persian rug', 'F', '#7c1c20', { rough: 1, sheen: .4, pattern: 'motif', variant: 1, color2: '#d5b277', amount: 1, bump: .5, ...cloth });
  M('fabric.bubble_wrap', 'Bubble wrap', 'F', '#ffffff', { rough: .08, trans: .8, thin: 1, pattern: 'motif', variant: 3, color2: '#ffffff', amount: 1, scale: 1.4, bump: 1, density: 60, friction: .5, bounce: .3, hit: 'plastic' });
  M('fabric.rib_knit', 'Rib-knit jumper (cream)', 'F', '#eadfc8', { rough: 1, sheen: .5, pattern: 'ribs', color2: '#b8a988', amount: .7, bump: 1, ...cloth });
  M('fabric.forest_tartan', 'Forest tartan', 'F', '#24492f', { rough: .95, sheen: .4, pattern: 'weave', variant: 1, color2: '#7a1f1f', scale: .5, amount: .9, bump: .4, ptg: 'plaid', ptgP: { sett: 'forest' }, ...cloth });
  /* ---- sci-fi and effects ---- */
  M('fx.lightning', 'Lightning', 'X', '#070912', { rough: .6, emit: '#9fc4ff', glow: 5, emitMask: 1, pattern: 'nebula', variant: 1, color2: '#1c2a50', bump: 0, ...energy });
  M('fx.portal', 'Portal vortex', 'X', '#120428', { rough: .4, emit: '#b04cff', glow: 2, emitMask: 1, pattern: 'nebula', variant: 2, color2: '#05010c', bump: 0, ...energy });
  M('fx.galaxy', 'Galaxy', 'X', '#05040f', { rough: .7, emit: '#8a6cff', glow: 1.8, emitMask: 1, pattern: 'nebula', color2: '#30105a', amount: .8, bump: 0, ...energy });
  M('fx.nebula_teal', 'Nebula (teal)', 'X', '#021014', { rough: .7, emit: '#30e0c8', glow: 1.5, emitMask: 1, pattern: 'nebula', color2: '#701c50', amount: .9, scale: 1.4, bump: 0, ...energy });
  M('fx.holo_grid', 'Holographic grid', 'X', '#02070c', { rough: .3, emit: '#20d8ff', glow: 2.5, emitMask: 1, pattern: 'grid', color2: '#0a4050', bump: 0, ...energy });
  M('fx.screen', 'Screen pixels', 'X', '#050608', { rough: .1, coat: 1, emit: '#60ff90', glow: 1.6, emitMask: 1, pattern: 'grid', variant: 1, color2: '#050608', bump: 0, ...gls });
  M('fx.energy_crystal', 'Energy crystal (cyan)', 'X', '#4ce8ff', { rough: .08, sss: .8, sssColor: '#80f4ff', emit: '#18b8e8', glow: .25, pattern: 'spangle', amount: 1, bump: 1, ...gls });
  M('fx.sun', 'Star surface', 'X', '#3a0c00', { rough: 1, emit: '#ff8a1c', glow: 4, emitMask: 1, pattern: 'nebula', color2: '#ff5000', amount: 1, scale: 2.4, bump: 0, ...energy });
  M('fx.void', 'Void growth', 'X', '#140c1c', { rough: .35, pattern: 'veins', color2: '#4a1c6a', amount: .6, bump: .5, ptg: 'organic', ptgP: { tone: 'void' }, ptgIso: 1, ...hide });
  /* ---- metal ---- */
  M('metal.solder', 'Solder', 'M', '#c3c6c9', { metal: 1, rough: .25, pattern: 'pitted', color2: '#a4a7aa', metal2: 1, amount: .2, scale: .5, bump: .4, density: 8500, friction: .5, bounce: .2, hit: 'metal' });
  M('metal.gold_nugget', 'Gold nugget', 'M', '#f0bf4c', { metal: 1, rough: .35, pattern: 'wrinkles', variant: 1, color2: '#b8862a', metal2: 1, amount: .5, scale: .8, bump: 1, density: 19300, friction: .5, bounce: .15, hit: 'metal' });
  M('metal.steel_wool', 'Steel wool', 'M', '#8f9396', { metal: 1, rough: .55, pattern: 'fuzz', color2: '#4a4d50', metal2: 1, scale: 1.4, amount: .7, bump: 1, density: 200, friction: .8, bounce: .1, hit: 'metal' });
  M('metal.honeycomb_panel', 'Honeycomb panel (aluminium)', 'M', '#c9ccce', { metal: 1, rough: .3, pattern: 'mesh', variant: 1, color2: '#16181a', metal2: 1, rough2: .8, amount: .15, bump: 1, density: 80, friction: .5, bounce: .3, hit: 'metal' });
  M('metal.wire_rope', 'Wire rope', 'M', '#8d9194', { metal: 1, rough: .4, pattern: 'ribs', color2: '#2d3032', metal2: 1, amount: .9, scale: 1.6, bump: 1, ...steel });
  M('metal.foil_crumpled', 'Crumpled foil', 'M', '#dfe2e4', { metal: 1, rough: .16, pattern: 'spangle', amount: 1, scale: .8, bump: 1, density: 2700, friction: .4, bounce: .1, hit: 'metal' });
  M('metal.lead_flashing', 'Pressed tin ceiling', 'M', '#c2c1ba', { metal: 1, rough: .4, pattern: 'motif', color2: '#a3a29a', metal2: 1, amount: 1, bump: 1, ...steel });
  M('metal.blue_perforated', 'Perforated sheet (blue, square holes)', 'M', '#2c5f94', { metal: .5, rough: .4, pattern: 'mesh', variant: 2, color2: '#0a0f14', amount: .9, bump: 1, ptg: 'perforated', ptgP: { shape: 'square', finish: 'blue' }, ...steel });
  /* ---- stone and minerals ---- */
  M('stone.flint', 'Flint', 'S', '#3d4044', { rough: .22, pattern: 'patches', color2: '#b8b2a4', amount: .3, bump: .15, ...rock });
  M('stone.sulphur', 'Sulphur', 'S', '#e8d42a', { rough: .6, sss: .3, sssColor: '#fff060', pattern: 'grains', variant: 1, color2: '#c0a818', amount: .5, bump: .7, ...rock });
  M('stone.geode', 'Citrine geode', 'S', '#d8942a', { rough: .12, sss: .4, sssColor: '#ffc050', pattern: 'spangle', amount: .9, bump: 1, ptg: 'crystals', ptgP: { gem: 'citrine' }, ptgIso: 1, ...rock });
  M('stone.fossil', 'Fossil stone', 'S', '#b8a68a', { rough: .75, pattern: 'spots', variant: 1, color2: '#6e5f48', amount: .8, scale: .8, bump: .5, ...rock });
  M('stone.serpentine', 'Serpentine', 'S', '#3f5e42', { rough: .2, pattern: 'veins', color2: '#a8c49a', amount: .5, scale: 1.6, bump: 0, ...rock });
  M('stone.meteorite', 'Iron meteorite (etched)', 'S', '#9a9c9e', { metal: 1, rough: .35, pattern: 'camo', variant: 2, color2: '#c6c8ca', metal2: 1, amount: .5, scale: 2, bump: .1, density: 7900, friction: .6, bounce: .3, hit: 'metal' });
  M('stone.rhodochrosite', 'Rhodochrosite', 'S', '#d8627c', { rough: .2, sss: .3, sssColor: '#ff90a8', pattern: 'strata', color2: '#fbe0e2', amount: .7, scale: 1.8, bump: 0, ...rock });
  M('stone.basalt_cliff', 'Basalt cliff', 'S', '#3b3d40', { rough: .88, pattern: 'strata', color2: '#222426', amount: .5, bump: .8, ptg: 'cliff', ptgP: { rock: 'basalt' }, ...rock });
  /* ---- ground ---- */
  M('ground.hail', 'Hailstones', 'N', '#e2edf2', { rough: .25, sss: .7, sssColor: '#d0f0ff', pattern: 'stones', color2: '#a8c4d0', amount: .1, scale: 1.2, bump: 1, density: 900, friction: .2, bounce: .2, hit: 'ice' });
  M('ground.frosted_grass', 'Frosted grass', 'N', '#7d9a80', { rough: .95, sheen: .8, sheenColor: '#f0f8ff', pattern: 'fuzz', variant: 1, color2: '#e2ecee', scale: 1.4, amount: .9, bump: 1, ...dirt });
  M('ground.coral_reef', 'Coral reef', 'N', '#c9665a', { rough: .85, sss: .2, sssColor: '#ff9a80', pattern: 'wrinkles', variant: 1, color2: '#e8b890', amount: .8, scale: .8, bump: 1, ...rock });
  M('ground.green_leaves', 'Fallen green leaves', 'N', '#5a7f34', { rough: .8, pattern: 'scales', variant: 2, color2: '#33501c', amount: .8, bump: .7, ptg: 'leaflitter', ptgP: { season: 'green' }, ptgIso: 1, ...dirt });
  M('ground.red_mulch', 'Red wood chips', 'N', '#8c3a26', { rough: .92, pattern: 'stones', color2: '#4e1c12', amount: .5, scale: 1.8, bump: 1, ptg: 'mulch', ptgP: { color: 'red' }, ptgIso: 1, ...dirt });
  /* ---- skin and creatures: people ---- */
  M('skin.fair', 'Human skin (fair)', 'A', '#e8b8a0', { rough: .42, sss: .8, sssColor: '#ff8a70', pattern: 'wrinkles', color2: '#d8957c', amount: .2, scale: 2.5, bump: .1, ...hide });
  M('skin.olive', 'Human skin (olive)', 'A', '#c49870', { rough: .42, sss: .75, sssColor: '#f08058', pattern: 'wrinkles', color2: '#a87850', amount: .2, scale: 2.5, bump: .1, ...hide });
  M('skin.brown', 'Human skin (brown)', 'A', '#8a5a3c', { rough: .4, sss: .65, sssColor: '#d86038', pattern: 'wrinkles', color2: '#6e432a', amount: .2, scale: 2.5, bump: .1, ...hide });
  M('skin.deep', 'Human skin (deep brown)', 'A', '#4a2c1e', { rough: .36, sss: .5, sssColor: '#a84828', pattern: 'wrinkles', color2: '#341c12', amount: .2, scale: 2.5, bump: .1, ...hide });
  M('skin.freckled', 'Freckled skin', 'A', '#ecc0a8', { rough: .45, sss: .8, sssColor: '#ff9078', pattern: 'spots', color2: '#b06c48', amount: 0, scale: 3.5, bump: .02, ...hide });
  M('skin.aged', 'Aged skin (wrinkled)', 'A', '#d2a48a', { rough: .55, sss: .6, sssColor: '#f08068', pattern: 'wrinkles', color2: '#9a6650', amount: .6, bump: .5, ...hide });
  M('skin.sunburn', 'Sunburnt skin', 'A', '#d8705c', { rough: .4, sss: .8, sssColor: '#ff5040', pattern: 'patches', color2: '#edb8a0', amount: .4, bump: .05, ...hide });
  M('skin.lips', 'Lips', 'A', '#b8505a', { rough: .22, coat: .4, sss: .7, sssColor: '#ff6068', pattern: 'wrinkles', color2: '#8a3440', amount: .5, scale: 1.6, bump: .3, ...hide });
  M('skin.nail', 'Fingernail', 'A', '#eec4b8', { rough: .18, coat: .4, sss: .7, sssColor: '#ffa090', ...cer });
  M('skin.tongue', 'Tongue', 'A', '#c85a62', { rough: .3, coat: .5, sss: .8, sssColor: '#ff5860', pattern: 'cells', color2: '#a84048', amount: .4, scale: 2.5, bump: .6, ...hide });
  M('skin.eye_white', 'Eyeball (sclera)', 'A', '#f2ece6', { rough: .06, coat: 1, coatRough: .02, sss: .6, sssColor: '#ffd0c0', pattern: 'nebula', variant: 1, color2: '#c03030', amount: 1, bump: 0, ...hide });
  M('skin.muscle', 'Muscle tissue', 'A', '#9c2424', { rough: .3, coat: .5, sss: .6, sssColor: '#ff3828', pattern: 'ribs', color2: '#d88a80', amount: .5, scale: 1.4, bump: .4, ...hide });
  M('skin.brain', 'Brain tissue', 'A', '#d8a098', { rough: .3, coat: .5, sss: .7, sssColor: '#ff8078', pattern: 'wrinkles', color2: '#8c4a48', amount: .9, scale: .45, bump: 1, ...hide });
  M('skin.scar', 'Burn scar tissue', 'A', '#c4786a', { rough: .3, sss: .6, sssColor: '#ff6a58', pattern: 'veins', color2: '#ecc4b4', amount: .7, scale: 2, bump: .5, ...hide });
  /* ---- mammals ---- */
  M('hide.zebra', 'Zebra hide', 'A', '#f0ece2', { ...fur, pattern: 'stripes', color2: '#141214', amount: .5, bump: .3 });
  M('hide.tiger', 'Tiger fur', 'A', '#d9822b', { ...fur, pattern: 'stripes', variant: 1, color2: '#1a120c', amount: .55, bump: .4 });
  M('hide.white_tiger', 'White tiger fur', 'A', '#ece8e0', { ...fur, pattern: 'stripes', variant: 1, color2: '#2e2a28', amount: .5, bump: .4 });
  M('hide.leopard', 'Leopard fur', 'A', '#d8a45a', { ...fur, pattern: 'spots', variant: 1, color2: '#1e130c', amount: .7, bump: .3 });
  M('hide.snow_leopard', 'Snow leopard fur', 'A', '#cfcac2', { ...fur, pattern: 'spots', variant: 1, color2: '#3c3836', amount: .8, scale: .8, bump: .4 });
  M('hide.black_panther', 'Black leopard fur', 'A', '#17151a', { ...fur, rough: .7, pattern: 'spots', variant: 1, color2: '#050506', amount: .7, bump: .3 });
  M('hide.cheetah', 'Cheetah fur', 'A', '#dcb070', { ...fur, pattern: 'spots', color2: '#1c120c', amount: .3, scale: 1.4, bump: .3 });
  M('hide.jaguar', 'Jaguar fur', 'A', '#c98a3a', { ...fur, pattern: 'spots', variant: 1, color2: '#160e08', amount: 1, scale: .7, bump: .3 });
  M('hide.giraffe', 'Giraffe hide', 'A', '#a05a24', { ...fur, pattern: 'cracks', color2: '#edd9b0', amount: .3, scale: .7, bump: .05 });
  M('hide.cow', 'Cow hide (black and white)', 'A', '#f1ece4', { ...fur, pattern: 'spots', variant: 2, color2: '#17151a', amount: .55, bump: .3 });
  M('hide.cow_brown', 'Cow hide (brown and white)', 'A', '#efe6d8', { ...fur, pattern: 'spots', variant: 2, color2: '#7c3e1c', amount: .6, scale: .8, bump: .3 });
  M('hide.dalmatian', 'Dalmatian coat', 'A', '#f4f2ee', { ...fur, pattern: 'spots', color2: '#18181a', amount: .4, bump: .2 });
  M('hide.elephant', 'Elephant hide', 'A', '#7d7670', { rough: .92, pattern: 'wrinkles', color2: '#4a4541', amount: .8, bump: 1, ...hide });
  M('hide.rhino', 'Rhinoceros hide', 'A', '#8d8880', { rough: .95, pattern: 'leather', color2: '#4e4a44', amount: .9, scale: .5, bump: 1, ...hide });
  M('hide.hippo', 'Hippopotamus skin (wet)', 'A', '#6a5658', { rough: .25, coat: .6, sss: .2, sssColor: '#d88080', pattern: 'wrinkles', color2: '#c08a84', amount: .3, scale: .8, bump: .5, ...hide });
  M('hide.pig', 'Pig skin', 'A', '#eab0a4', { rough: .5, sss: .7, sssColor: '#ff9080', pattern: 'pitted', color2: '#d08c80', amount: .4, scale: 2, bump: .25, ...hide });
  M('hide.bear', 'Brown bear fur', 'A', '#5c3a20', { ...fur, pattern: 'fuzz', color2: '#2e1a0c', scale: .8, amount: .7, bump: 1 });
  M('hide.polar_bear', 'Polar bear fur', 'A', '#f2ecd8', { ...fur, sss: .3, pattern: 'fuzz', color2: '#d8ccaa', scale: .8, amount: .4, bump: 1 });
  M('hide.wolf', 'Wolf fur (grey)', 'A', '#8c8880', { ...fur, pattern: 'fuzz', color2: '#3c3a38', scale: 1, amount: 1, bump: .9 });
  M('hide.fox', 'Fox fur (red)', 'A', '#c05a1e', { ...fur, pattern: 'fuzz', color2: '#7a2e0c', scale: 1.1, amount: .5, bump: .9 });
  M('hide.lion', 'Lion fur (short)', 'A', '#c79a5c', { ...fur, pattern: 'fuzz', color2: '#a67c40', scale: 3, amount: .3, bump: .4 });
  M('hide.horse', 'Horse coat (chestnut)', 'A', '#7a3c1c', { ...fur, rough: .5, aniso: .5, pattern: 'fuzz', color2: '#5a2810', scale: 4, amount: .2, bump: .15 });
  M('hide.deer', 'Fawn coat (white spots)', 'A', '#a86c3a', { ...fur, pattern: 'spots', color2: '#f2e8d6', amount: .15, scale: 1.2, bump: .3 });
  M('hide.mole', 'Moleskin', 'A', '#2c2a2e', { ...fur, sheenColor: '#a0a0b0', sheen: 1, pattern: 'fuzz', color2: '#1c1a1e', scale: 5, amount: .2, bump: .15 });
  M('hide.hedgehog', 'Hedgehog spines', 'A', '#8a7050', { rough: .8, pattern: 'fuzz', variant: 1, color2: '#2e2014', scale: 1.6, amount: 1, bump: 1, ...hide });
  M('hide.armadillo', 'Armadillo shell', 'A', '#a08a70', { rough: .6, pattern: 'scales', color2: '#5a4a38', amount: .7, scale: .8, bump: .8, ...hide });
  M('hide.pangolin', 'Pangolin scales', 'A', '#8a6238', { rough: .5, pattern: 'scales', variant: 2, color2: '#3a2612', amount: .8, scale: .6, bump: 1, ...hide });
  M('hide.dolphin', 'Dolphin skin', 'A', '#6d7d8a', { rough: .14, coat: .8, sss: .2, sssColor: '#90b0c8', ...hide });
  M('hide.orca', 'Orca skin', 'A', '#0c0d10', { rough: .12, coat: .8, pattern: 'spots', variant: 2, color2: '#f0f2f2', amount: .3, scale: .6, bump: 0, ...hide });
  M('hide.whale', 'Humpback whale skin (barnacles)', 'A', '#33404a', { rough: .35, coat: .4, pattern: 'wrinkles', variant: 1, color2: '#d0ccc0', amount: .7, scale: .7, bump: .8, ...hide });
  M('hide.seal', 'Seal fur (wet, spotted)', 'A', '#7c8086', { rough: .28, coat: .5, pattern: 'spots', color2: '#34363a', amount: .3, scale: 1.8, bump: .05, ...hide });
  M('hide.bat_wing', 'Bat wing membrane', 'A', '#3a2420', { rough: .5, sss: .7, sssColor: '#c04830', pattern: 'veins', color2: '#6a3a30', amount: .6, scale: 1.6, bump: .4, ...hide });
  /* ---- reptiles, amphibians, fish ---- */
  M('scale.fish_silver', 'Fish scales (silver)', 'A', '#c3ccd2', { metal: .6, rough: .2, coat: .6, film: .3, filmNm: 420, pattern: 'scales', color2: '#66727c', metal2: .5, amount: .7, bump: .7, ...hide });
  M('scale.koi', 'Koi (orange and white)', 'A', '#f2ede4', { rough: .18, coat: .7, sss: .3, sssColor: '#ffb090', pattern: 'spots', variant: 2, color2: '#e0521a', amount: .6, scale: .8, bump: .05, ...hide });
  M('scale.goldfish', 'Goldfish scales', 'A', '#f08a1e', { metal: .4, rough: .2, coat: .7, pattern: 'scales', color2: '#b84c08', amount: .6, bump: .6, ptg: 'scales', ptgP: { color: 'gold', rows: 12, shine: 1 }, ptgTint: .6, ...hide });
  M('scale.trout', 'Rainbow trout', 'A', '#a9b09a', { metal: .4, rough: .2, coat: .7, film: .4, filmNm: 560, pattern: 'spots', color2: '#23261e', amount: .05, scale: 2.4, bump: .05, ...hide });
  M('scale.shark', 'Shark skin', 'A', '#6b757c', { rough: .6, pattern: 'scales', variant: 2, color2: '#4a5258', amount: .4, scale: 4, bump: .3, ...hide });
  M('scale.whale_shark', 'Whale shark skin', 'A', '#2f4a5c', { rough: .4, coat: .3, pattern: 'spots', color2: '#d8e2dc', amount: .15, scale: 1, bump: .05, ...hide });
  M('scale.clownfish', 'Clownfish', 'A', '#f0641a', { rough: .2, coat: .7, pattern: 'stripes', color2: '#f8f4ee', amount: .28, scale: .4, bump: .05, ...hide });
  M('scale.stingray', 'Stingray leather (shagreen)', 'A', '#23272c', { rough: .25, coat: .4, pattern: 'cells', color2: '#c8c4b8', amount: .5, scale: 2, bump: 1, ...hide });
  M('scale.octopus', 'Octopus skin', 'A', '#a04a3c', { rough: .22, coat: .7, sss: .5, sssColor: '#ff7050', pattern: 'wrinkles', variant: 1, color2: '#e8a88c', amount: .6, scale: 1.4, bump: .7, ...hide });
  M('scale.jellyfish', 'Jellyfish', 'A', '#ffffff', { rough: .12, ior: 1.34, trans: .85, absorb: '#d8a0ff', depth: .7, emit: '#7040c0', glow: .3, pattern: 'veins', color2: '#e0b0ff', amount: .3, bump: .1, ...hide });
  M('scale.frog', 'Tree frog skin (green)', 'A', '#4aa82a', { rough: .14, coat: .8, sss: .4, sssColor: '#a0ff50', pattern: 'pitted', color2: '#2e7a18', amount: .3, scale: 1.4, bump: .2, ...hide });
  M('scale.dart_frog', 'Poison dart frog (blue)', 'A', '#1c5ae0', { rough: .12, coat: .9, sss: .2, sssColor: '#60a0ff', pattern: 'spots', color2: '#08080e', amount: .35, scale: 1.2, bump: .05, ...hide });
  M('scale.toad', 'Toad skin (warty)', 'A', '#7a6440', { rough: .75, pattern: 'wrinkles', variant: 1, color2: '#4c3a20', amount: .6, bump: 1, ...hide });
  M('scale.salamander', 'Fire salamander', 'A', '#0e0d0e', { rough: .12, coat: .9, pattern: 'spots', variant: 2, color2: '#f2c40c', amount: .4, scale: 1.6, bump: .05, ...hide });
  M('scale.iguana', 'Iguana skin', 'A', '#5a8a3e', { rough: .6, pattern: 'scales', color2: '#2e4a22', amount: .6, scale: 1.4, bump: .7, ...hide });
  M('scale.chameleon', 'Chameleon skin', 'A', '#3fae5c', { rough: .5, film: .3, filmNm: 520, pattern: 'cells', color2: '#e0c030', amount: .5, scale: 2, bump: .9, ...hide });
  M('scale.gila', 'Gila monster skin', 'A', '#1c1614', { rough: .5, pattern: 'cells', variant: 1, color2: '#f0805a', amount: .7, scale: 1.3, bump: 1, ...hide });
  M('scale.python', 'Python skin', 'A', '#c4a06a', { rough: .35, coat: .3, pattern: 'spots', variant: 1, color2: '#3a2414', amount: 1, scale: .6, bump: .15, ...hide });
  M('scale.coral_snake', 'Coral snake bands', 'A', '#c8201c', { rough: .25, coat: .5, pattern: 'stripes', color2: '#0e0c0c', amount: .45, scale: .6, bump: .1, ...hide });
  M('scale.cobra', 'Cobra scales (brown)', 'A', '#6e5434', { rough: .32, coat: .3, pattern: 'scales', variant: 2, color2: '#2e2010', amount: .7, scale: 1.3, bump: .6, ...hide });
  M('scale.dragon_red', 'Dragon scales (red)', 'A', '#9c1a14', { metal: .3, rough: .3, coat: .3, pattern: 'scales', variant: 2, color2: '#2a0604', amount: .9, scale: .6, bump: 1, ptg: 'scales', ptgP: { color: 'red', rows: 6 }, ...hide });
  M('scale.turtle', 'Turtle shell', 'A', '#5c5a2c', { rough: .35, coat: .4, pattern: 'mesh', variant: 1, color2: '#6e5a24', amount: .5, scale: .5, bump: .8, ...hide });
  M('scale.tortoise', 'Giant tortoise skin', 'A', '#6e6456', { rough: .9, pattern: 'leather', color2: '#3a342c', amount: .8, scale: .8, bump: 1, ...hide });
  M('scale.dinosaur', 'Dinosaur hide (pebbled)', 'A', '#6a6a3e', { rough: .8, pattern: 'cells', variant: 1, color2: '#3a3c20', amount: .4, scale: .9, bump: 1, ...hide });
  /* ---- birds and insects ---- */
  M('feather.white', 'Swan feathers', 'A', '#f5f3ee', { ...fur, pattern: 'scales', variant: 1, color2: '#c8c6c0', amount: .5, bump: .5 });
  M('feather.raven', 'Raven feathers', 'A', '#0e0f14', { ...fur, rough: .35, film: .12, filmNm: 440, pattern: 'scales', variant: 1, color2: '#050508', amount: .6, bump: .5 });
  M('feather.peacock', 'Peacock feathers', 'A', '#0d6a5c', { ...fur, metal: .5, rough: .3, film: .6, filmNm: 520, pattern: 'scales', variant: 1, color2: '#1c2a80', metal2: .5, amount: 1, bump: .5 });
  M('feather.parrot', 'Macaw feathers (red)', 'A', '#d01c18', { ...fur, rough: .6, pattern: 'scales', variant: 1, color2: '#f0b010', amount: .6, bump: .5 });
  M('feather.eagle', 'Eagle feathers (brown)', 'A', '#5a3c22', { ...fur, rough: .7, pattern: 'scales', variant: 1, color2: '#c0a070', amount: .6, bump: .6 });
  M('feather.flamingo', 'Flamingo feathers', 'A', '#f2788a', { ...fur, pattern: 'scales', variant: 1, color2: '#fbc0c4', amount: .6, bump: .5 });
  M('feather.owl', 'Owl feathers (barred)', 'A', '#b89a72', { ...fur, pattern: 'scales', variant: 1, color2: '#4a3622', amount: 1, scale: 1.4, bump: .5 });
  M('feather.down', 'Chick down (yellow)', 'A', '#f4d458', { ...fur, sss: .3, sssColor: '#fff0a0', pattern: 'fuzz', color2: '#d8b030', scale: 1.4, amount: .3, bump: .8 });
  M('hide.chicken_foot', 'Bird leg scales (yellow)', 'A', '#d8a02c', { rough: .5, pattern: 'scales', color2: '#8a5c10', amount: .7, bump: .9, ...hide });
  M('insect.morpho', 'Morpho butterfly wing', 'A', '#1448d8', { metal: .6, rough: .3, film: .5, filmNm: 420, pattern: 'veins', color2: '#06081a', amount: .4, scale: 1.4, bump: .1, density: 200, friction: .4, bounce: .05, hit: 'cloth' });
  M('insect.monarch', 'Monarch butterfly wing', 'A', '#e8761a', { rough: .7, sheen: .3, pattern: 'cracks', color2: '#0e0a08', amount: .25, scale: .8, bump: .05, density: 200, friction: .4, bounce: .05, hit: 'cloth' });
  M('insect.dragonfly', 'Dragonfly wing', 'A', '#ffffff', { rough: .08, trans: .85, thin: 1, film: .5, filmNm: 380, pattern: 'mesh', variant: 1, color2: '#ffffff', amount: .1, scale: 1.5, bump: .5, density: 200, friction: .4, bounce: .05, hit: 'plastic' });
  M('insect.ladybird', 'Ladybird shell', 'A', '#d01410', { rough: .08, coat: 1, pattern: 'spots', color2: '#0a0808', amount: .5, scale: .6, bump: 0, ...plas });
  M('insect.bee', 'Bumblebee fuzz', 'A', '#e8a814', { ...fur, pattern: 'stripes', color2: '#14100c', amount: .5, scale: .5, bump: .8 });
  M('insect.wasp', 'Wasp shell', 'A', '#f2c80c', { rough: .15, coat: .8, pattern: 'stripes', color2: '#0c0a08', amount: .5, scale: .7, bump: .05, ...plas });
  M('insect.ant', 'Ant shell (chitin)', 'A', '#4a1a0c', { rough: .2, coat: .6, sss: .3, sssColor: '#c04010', pattern: 'pitted', color2: '#2a0c06', amount: .4, bump: .2, ...plas });
  M('insect.spider', 'Tarantula hair', 'A', '#2c201a', { ...fur, pattern: 'fuzz', variant: 1, color2: '#8a4a24', scale: 1.8, amount: .7, bump: 1 });
  M('insect.caterpillar', 'Caterpillar skin', 'A', '#8cc83a', { rough: .4, sss: .6, sssColor: '#d0ff60', pattern: 'ribs', color2: '#4a8a1c', amount: .6, scale: .5, bump: 1, ...hide });
  M('insect.cocoon', 'Silk cocoon', 'A', '#f0e8d4', { rough: .7, sss: .6, sheen: .5, pattern: 'veins', color2: '#d0c4a4', amount: .4, scale: 3, bump: .4, ...cloth });
  M('insect.scorpion', 'Scorpion shell (black)', 'A', '#121416', { rough: .2, coat: .7, pattern: 'pitted', color2: '#2c3034', amount: .5, scale: .8, bump: .5, ...plas });
  /* ---- sea shells and slime ---- */
  M('sea.crab', 'Crab shell', 'A', '#c84a24', { rough: .4, coat: .3, pattern: 'wrinkles', variant: 1, color2: '#f0b088', amount: .7, scale: 1.5, bump: .7, ...cer });
  M('sea.lobster', 'Lobster shell (blue)', 'A', '#1c3a5c', { rough: .25, coat: .5, pattern: 'speckle', color2: '#c87a3a', amount: .3, scale: 1.5, bump: .3, ...cer });
  M('sea.starfish', 'Starfish', 'A', '#e0702a', { rough: .85, pattern: 'wrinkles', variant: 1, color2: '#fbd8a0', amount: .9, scale: 2, bump: 1, ...hide });
  M('sea.urchin', 'Sea urchin shell', 'A', '#7a4a7c', { rough: .6, pattern: 'cells', color2: '#c8a0c0', amount: .5, scale: 1.5, bump: 1, ...cer });
  M('sea.slug', 'Slug skin', 'A', '#6a5434', { rough: .1, coat: 1, coatRough: .03, sss: .4, sssColor: '#d0a050', pattern: 'wrinkles', color2: '#3a2c18', amount: .6, bump: .6, ...hide });
  /* ---- made-up creatures ---- */
  M('beast.zombie', 'Zombie skin', 'A', '#7c8a68', { rough: .6, sss: .4, sssColor: '#a0a060', pattern: 'patches', color2: '#5a2c28', amount: .45, bump: .5, ...hide });
  M('beast.troll', 'Troll hide (mossy)', 'A', '#5e6a58', { rough: .95, pattern: 'wrinkles', color2: '#3a5a22', amount: 1, scale: .7, bump: 1, ...hide });
  M('beast.demon', 'Demon hide (ember cracks)', 'A', '#2a0c0a', { rough: .6, emit: '#ff3a08', glow: 1.6, emitMask: 1, pattern: 'cracks', color2: '#ff6020', amount: .12, scale: 1.2, bump: .8, ...hide });
  M('beast.ghost', 'Ghost (ectoplasm)', 'A', '#ffffff', { rough: .3, trans: .8, thin: 1, absorb: '#d0ffe8', emit: '#60ffc0', glow: .25, sss: .3, pattern: 'nebula', color2: '#ffffff', amount: 0, bump: 0, ...energy });
  M('beast.bioluminescent', 'Deep-sea creature (glowing spots)', 'A', '#080c1c', { rough: .15, coat: .8, emit: '#20e0ff', glow: 1.6, emitMask: 1, pattern: 'spots', color2: '#80f0ff', amount: .15, scale: 1.5, bump: 0, ...hide });
  /* ---- vehicles and armour: tanks ---- */
  M('tank.olive', 'Tank armour (olive drab)', 'V', '#4f5232', { rough: .82, pattern: 'armour', color2: '#33351f', amount: .7, bump: .7, ...steel });
  M('tank.sand', 'Tank armour (desert sand)', 'V', '#b89a68', { rough: .85, pattern: 'armour', color2: '#8a7048', amount: .7, bump: .7, ...steel });
  M('tank.panzer_grey', 'Tank armour (dark grey)', 'V', '#45494d', { rough: .8, pattern: 'armour', color2: '#2c2f32', amount: .7, bump: .7, ...steel });
  M('tank.winter', 'Tank armour (worn whitewash)', 'V', '#e2e2dc', { rough: .92, pattern: 'patches', color2: '#4a5038', amount: .45, bump: .25, ...steel });
  M('tank.rolled', 'Rolled armour steel (bare)', 'V', '#6e7072', { metal: 1, rough: .5, pattern: 'armour', color2: '#4a4c4e', metal2: 1, amount: .8, scale: .7, bump: .8, ...steel });
  M('tank.cast_turret', 'Cast turret steel (green)', 'V', '#4a5436', { rough: .8, pattern: 'pitted', color2: '#343c26', amount: .5, scale: .8, bump: .7, ...steel });
  M('tank.era', 'Reactive armour blocks', 'V', '#59603c', { rough: .8, pattern: 'armour', variant: 1, color2: '#23261a', amount: .9, bump: 1, ...steel });
  M('tank.era_sand', 'Reactive armour blocks (sand)', 'V', '#b49868', { rough: .82, pattern: 'armour', variant: 1, color2: '#5a4a30', amount: .9, bump: 1, ...steel });
  M('tank.track', 'Tank track (steel links)', 'V', '#5c5a58', { metal: .9, rough: .55, pattern: 'armour', variant: 2, color2: '#2a2624', metal2: .3, rough2: .9, amount: .9, bump: 1, ...steel });
  M('tank.track_pads', 'Tank track (rubber pads)', 'V', '#4a4846', { metal: .7, rough: .6, pattern: 'armour', variant: 2, color2: '#131314', metal2: 0, rough2: .9, amount: 1, scale: .7, bump: 1, ...rub });
  M('tank.track_mud', 'Tank track (caked in mud)', 'V', '#6a5236', { rough: .95, pattern: 'armour', variant: 2, color2: '#3a2c1c', amount: .7, bump: .8, ...steel });
  M('tank.zimmerit', 'Anti-magnetic paste (ridged)', 'V', '#a39468', { rough: .97, pattern: 'mesh', variant: 2, color2: '#7e7048', amount: .5, scale: 1, bump: .6, density: 2200, friction: .9, bounce: .15 });
  M('tank.slat', 'Slat armour (cage)', 'V', '#565b44', { rough: .7, pattern: 'ribs', variant: 4, color2: '#0c0d0a', amount: 1, scale: .6, bump: 1, ...steel });
  M('tank.composite', 'Composite armour (ceramic tiles)', 'V', '#c8c6be', { rough: .45, pattern: 'mesh', variant: 1, color2: '#dcdad2', amount: .05, bump: .7, density: 3900, friction: .5, bounce: .3, hit: 'ceramic' });
  M('tank.gun_barrel', 'Gun barrel (phosphate finish)', 'V', '#34373a', { metal: .7, rough: .6, pattern: 'grains', color2: '#26282a', amount: .3, scale: 2, bump: .15, ...steel });
  M('tank.muzzle', 'Scorched gun muzzle', 'V', '#6c6a70', { metal: 1, rough: .45, film: .35, filmNm: 340, pattern: 'patches', color2: '#121010', metal2: .2, rough2: .95, amount: .6, bump: .2, ...steel });
  M('tank.shell_brass', 'Shell casing (spent brass)', 'V', '#c89a48', { metal: 1, rough: .3, pattern: 'patches', color2: '#4a3218', metal2: .6, rough2: .7, amount: .35, bump: .05, density: 8500, friction: .4, bounce: .4, hit: 'metal' });
  M('tank.battle_damage', 'Battle-damaged armour', 'V', '#50543a', { rough: .8, pattern: 'spots', color2: '#8a8c8e', metal2: 1, rough2: .4, amount: .2, scale: .9, bump: .6, ...steel });
  M('tank.burnt', 'Burnt-out hull', 'V', '#6e3c22', { rough: .97, pattern: 'patches', color2: '#1a1614', amount: .55, scale: .8, bump: .4, ...steel });
  M('tank.optic', 'Periscope glass (coated)', 'V', '#101418', { rough: .02, ior: 1.7, coat: 1, coatRough: .01, film: .3, filmNm: 560, ...gls });
  M('tank.antislip', 'Anti-slip deck coating', 'V', '#474b38', { rough: 1, pattern: 'grains', variant: 1, color2: '#2c2f22', amount: .5, bump: 1, ...steel });
  /* ---- camouflage and military finishes ---- */
  M('camo.woodland', 'Woodland camouflage (vehicle)', 'V', '#5c6a3a', { rough: .85, pattern: 'camo', color2: '#6a4a2e', amount: .55, scale: .7, bump: 0, ...paintd });
  M('camo.desert', 'Desert camouflage (vehicle)', 'V', '#cbb084', { rough: .88, pattern: 'camo', color2: '#96744a', amount: .5, scale: .7, bump: 0, ...paintd });
  M('camo.winter', 'Winter camouflage (vehicle)', 'V', '#eceeee', { rough: .85, pattern: 'camo', color2: '#8c9698', amount: .4, scale: .7, bump: 0, ...paintd });
  M('camo.urban', 'Urban camouflage (vehicle)', 'V', '#a4a8aa', { rough: .85, pattern: 'camo', color2: '#54585c', amount: .55, scale: .8, bump: 0, ...paintd });
  M('camo.digital_green', 'Digital camouflage (green)', 'V', '#76804e', { rough: .88, pattern: 'camo', variant: 1, color2: '#46502e', amount: .5, bump: 0, ...paintd });
  M('camo.digital_desert', 'Digital camouflage (desert)', 'V', '#d0b88c', { rough: .88, pattern: 'camo', variant: 1, color2: '#a08058', amount: .5, bump: 0, ...paintd });
  M('camo.digital_navy', 'Digital camouflage (navy)', 'V', '#7c8c9c', { rough: .88, pattern: 'camo', variant: 1, color2: '#2c3c54', amount: .55, bump: 0, ...paintd });
  M('camo.splinter', 'Splinter camouflage', 'V', '#8a8a5c', { rough: .88, pattern: 'camo', variant: 2, color2: '#4e5a34', amount: .5, bump: 0, ...paintd });
  M('camo.tiger', 'Tiger-stripe camouflage', 'V', '#6e7444', { rough: .9, pattern: 'stripes', variant: 1, color2: '#1a1c12', amount: .7, bump: 0, ...paintd });
  M('camo.dazzle', 'Dazzle camouflage (ship)', 'V', '#e6e8e8', { rough: .6, pattern: 'camo', variant: 2, color2: '#1c2c48', amount: .5, scale: .45, bump: 0, ...paintd });
  M('mil.stealth', 'Stealth coating (radar-absorbing)', 'V', '#232528', { rough: .75, pattern: 'mesh', variant: 1, color2: '#25272a', amount: 0, scale: .4, bump: .25, density: 2200, friction: .7, bounce: .3, hit: 'plastic' });
  M('mil.crate', 'Ammunition crate (green wood)', 'V', '#4c5434', { rough: .88, pattern: 'ribs', variant: 3, color2: '#2a2f1c', amount: .7, bump: .6, ...woodp });
  M('mil.webbing', 'Webbing strap (olive nylon)', 'V', '#565a3a', { rough: .75, sheen: .2, pattern: 'ribs', color2: '#33361f', amount: .8, scale: 1.8, bump: .8, ...cloth });
  M('mil.sandbag', 'Sandbag', 'V', '#a88e62', { rough: 1, pattern: 'weave', color2: '#7a6440', scale: .8, amount: .6, bump: .8, density: 1600, friction: .9, bounce: .02, hit: 'dirt' });
  M('mil.hull_green', 'Riveted hull (green)', 'V', '#3e5a40', { rough: .7, pattern: 'armour', color2: '#25382a', amount: .6, bump: .7, ptg: 'rivets', ptgP: { paint: 'green' }, ...steel });
  M('mil.panel', 'Military equipment panel', 'V', '#565c44', { rough: .7, pattern: 'armour', color2: '#2e3224', amount: .8, bump: .8, ptg: 'scifi', ptgP: { palette: 'military' }, ...steel });
  M('mil.submarine', 'Submarine hull (rubber tiles)', 'V', '#17191b', { rough: .8, pattern: 'tiles', color2: '#0a0b0c', scale: 1.2, bump: .5, ...rub });
  /* ---- cars and lorries ---- */
  M('car.white_pearl', 'Car paint (tri-coat white)', 'V', '#f3f2ee', { rough: .3, coat: 1, coatRough: .02, film: .12, filmNm: 460, pattern: 'flakes', amount: .3, bump: 0, ...paintd });
  M('car.black', 'Car paint (jet black)', 'V', '#050506', { rough: .2, coat: 1, coatRough: .01, ...paintd });
  M('car.racing_green', 'Car paint (racing green)', 'V', '#0c3a24', { metal: .4, rough: .3, coat: 1, coatRough: .02, pattern: 'flakes', amount: .4, bump: 0, ...paintd });
  M('car.yellow', 'Taxi paint (yellow)', 'V', '#f2b20c', { rough: .35, coat: .8, coatRough: .06, ...paintd });
  M('car.faded', 'Sun-faded car paint (peeling lacquer)', 'V', '#9c4a44', { rough: .35, pattern: 'patches', color2: '#c49088', rough2: .95, amount: .5, bump: .1, ...paintd });
  M('car.dirty', 'Mud-splashed car paint', 'V', '#2c4c74', { rough: .2, coat: .3, pattern: 'spots', variant: 2, color2: '#7c6444', rough2: 1, amount: .55, scale: 1.8, bump: .3, ...paintd });
  M('car.windscreen', 'Windscreen (laminated)', 'V', '#ffffff', { rough: .01, ior: 1.52, trans: 1, thin: 1, absorb: '#dff2e8', film: .1, filmNm: 400, ...gls });
  M('car.shattered', 'Shattered windscreen', 'V', '#d8ece6', { rough: .12, sss: .4, trans: .4, absorb: '#d0f0e4', pattern: 'cracks', color2: '#fafffd', amount: .05, scale: 2.5, bump: .7, ...gls });
  M('car.privacy_glass', 'Privacy glass (dark)', 'V', '#0c0e10', { rough: .02, ior: 1.52, coat: 1, coatRough: .01, ...gls });
  M('car.tail_light', 'Tail light lens (red, lit)', 'V', '#a80810', { rough: .06, coat: 1, emit: '#ff1010', glow: .35, pattern: 'mesh', variant: 1, color2: '#e01018', amount: .1, scale: 2, bump: .8, ...plas });
  M('car.headlight', 'Headlight lens (ribbed)', 'V', '#ffffff', { rough: .03, ior: 1.58, trans: .95, pattern: 'ribs', color2: '#ffffff', amount: 0, bump: .6, ...plas });
  M('car.indicator', 'Indicator lens (amber)', 'V', '#f08a10', { rough: .08, sss: .8, sssColor: '#ffb030', coat: .8, pattern: 'ribs', color2: '#d06c04', amount: .3, bump: .4, ...plas });
  M('car.reflector', 'Reflective number plate', 'V', '#f0e8c0', { metal: .3, rough: .3, sheen: .8, pattern: 'mesh', variant: 1, color2: '#fbf6dc', amount: 0, scale: 4, bump: .2, ...plas });
  M('car.alloy', 'Alloy wheel (machined)', 'V', '#d4d6d8', { metal: 1, rough: .22, aniso: .8, pattern: 'brushed', amount: .6, bump: .2, coat: .6, density: 2700, friction: .5, bounce: .4, hit: 'metal' });
  M('car.brake_disc', 'Brake disc (worn)', 'V', '#9a9c9e', { metal: 1, rough: .35, aniso: .7, pattern: 'strata', color2: '#6c5a4c', metal2: .8, amount: .4, scale: 3, bump: .1, ...steel });
  M('car.brake_carbon', 'Carbon-ceramic brake disc', 'V', '#3a3b3e', { metal: .3, rough: .5, pattern: 'camo', variant: 2, color2: '#54565a', amount: .5, scale: 4, bump: .1, density: 2400, friction: .8, bounce: .3, hit: 'ceramic' });
  M('car.exhaust', 'Rusty exhaust pipe', 'V', '#7a5a48', { metal: .5, rough: .8, pattern: 'patches', color2: '#9a4a20', metal2: 0, rough2: .97, amount: .6, scale: 1.6, bump: .4, ...steel });
  M('car.radiator', 'Radiator fins', 'V', '#a4a8aa', { metal: 1, rough: .4, pattern: 'ribs', color2: '#1c1e20', metal2: .5, amount: 1, scale: 2, bump: 1, density: 2700, friction: .5, bounce: .2, hit: 'metal' });
  M('car.engine_block', 'Engine block (oily cast iron)', 'V', '#4a4a4a', { metal: .8, rough: .5, coat: .4, coatRough: .2, pattern: 'pitted', color2: '#1c1814', metal2: .2, amount: .6, bump: .5, ...steel });
  M('car.seat_perforated', 'Perforated car seat leather', 'V', '#2c2a2a', { rough: .5, pattern: 'motif', variant: 3, color2: '#080808', amount: 1, scale: 3, bump: .6, density: 900, friction: .7, bounce: .2, hit: 'cloth' });
  M('car.alcantara', 'Microfibre suede (steering wheel)', 'V', '#26282c', { rough: 1, sheen: .9, sheenColor: '#9098a8', pattern: 'fuzz', color2: '#1c1e22', scale: 5, amount: .3, bump: .1, ...cloth });
  M('car.seat_belt', 'Seat belt webbing', 'V', '#1c1c1f', { rough: .5, sheen: .3, pattern: 'weave', variant: 1, color2: '#333338', scale: 1, amount: .6, bump: .5, ...cloth });
  M('car.offroad_tyre', 'Off-road tyre tread', 'V', '#19191b', { rough: .88, pattern: 'armour', variant: 1, color2: '#0a0a0b', amount: .7, bump: 1, ptg: 'tyre', ptgP: { tread: 'offroad' }, ...rub });
  M('truck.tread_floor', 'Lorry bed liner (sprayed)', 'V', '#202123', { rough: .85, pattern: 'pitted', color2: '#121214', amount: .6, scale: 2, bump: .9, ...rub });
  M('truck.curtain', 'Lorry curtain (PVC tarpaulin, red)', 'V', '#b0201c', { rough: .35, pattern: 'weave', color2: '#8c1612', scale: 1.4, amount: .4, bump: .2, ...cloth });
  M('truck.chevrons', 'Hazard chevron board', 'V', '#f0b810', { rough: .4, pattern: 'motif', variant: 5, color2: '#c01c14', amount: 1, scale: .6, bump: 0, ...paintd });
  /* ---- trains, ships, aircraft, plant ---- */
  M('plane.skin', 'Aircraft skin (riveted aluminium)', 'V', '#cdd1d4', { metal: 1, rough: .22, pattern: 'armour', color2: '#9ea2a6', metal2: 1, amount: .5, bump: .3, density: 2800, friction: .4, bounce: .3, hit: 'metal' });
  M('plane.white', 'Airliner paint (white)', 'V', '#f4f5f5', { rough: .12, coat: .8, pattern: 'armour', color2: '#c8caca', amount: .3, scale: .6, bump: .12, density: 2800, friction: .4, bounce: .3, hit: 'metal' });
  M('plane.fighter', 'Fighter jet grey', 'V', '#8a939a', { rough: .55, pattern: 'armour', color2: '#6e767c', amount: .5, scale: .8, bump: .2, density: 2800, friction: .4, bounce: .3, hit: 'metal' });
  M('plane.turbine', 'Turbine blade (nickel alloy)', 'V', '#a8a498', { metal: 1, rough: .3, aniso: .4, film: .2, filmNm: 320, density: 8200, friction: .5, bounce: .3, hit: 'metal' });
  M('plane.doped_fabric', 'Doped aircraft fabric', 'V', '#d8c48c', { rough: .4, sss: .4, sssColor: '#ffe0a0', pattern: 'ribs', variant: 1, color2: '#b8a468', amount: .5, bump: .4, ...cloth });
  M('space.heat_tile', 'Heat-shield tiles (black)', 'V', '#141518', { rough: .75, pattern: 'mesh', variant: 1, color2: '#1c1d21', amount: .02, bump: .6, density: 200, friction: .6, bounce: .1, hit: 'ceramic' });
  M('space.gold_foil', 'Spacecraft gold foil', 'V', '#e8b040', { metal: 1, rough: .2, pattern: 'spangle', amount: 1, scale: .6, bump: 1, density: 1400, friction: .4, bounce: .05, hit: 'metal' });
  M('space.charred_hull', 'Re-entry scorched hull', 'V', '#b8b0a4', { rough: .8, pattern: 'strata', color2: '#1c1410', amount: .8, scale: .7, bump: .2, density: 2800, friction: .6, bounce: .2, hit: 'metal' });
  M('ship.hull_red', 'Ship hull (antifouling red)', 'V', '#7c241c', { rough: .85, pattern: 'armour', color2: '#4e1410', amount: .5, scale: .6, bump: .3, ...steel });
  M('ship.barnacles', 'Barnacled ship hull', 'V', '#3c4a44', { rough: .95, pattern: 'wrinkles', variant: 1, color2: '#d0ccbc', amount: 1, scale: 1.4, bump: 1, ...rock });
  M('ship.teak', 'Yacht varnish (high gloss)', 'V', '#a8561c', { rough: .3, coat: 1, coatRough: .02, pattern: 'ribs', variant: 3, color2: '#2a1408', amount: .7, bump: .1, ...woodp });
  M('boat.gelcoat', 'Boat gelcoat (navy)', 'V', '#0c1e44', { rough: .06, coat: 1, coatRough: .03, ...plas });
  M('boat.inflatable', 'Inflatable boat rubber (grey)', 'V', '#8a8e90', { rough: .6, pattern: 'weave', color2: '#7a7e80', scale: 2, amount: .3, bump: .15, ...rub });
  M('train.livery', 'Locomotive paint (crimson)', 'V', '#6e1018', { rough: .3, coat: .7, pattern: 'armour', color2: '#4a0a10', amount: .5, bump: .5, ...steel });
  M('train.boiler', 'Steam boiler (black, oily)', 'V', '#0e0f10', { rough: .4, coat: .4, coatRough: .25, pattern: 'armour', color2: '#24201c', amount: .7, scale: .8, bump: .7, ptg: 'rivets', ptgP: { paint: 'black', rust: .15 }, ...steel });
  M('train.moquette', 'Train seat moquette', 'V', '#24407c', { rough: 1, sheen: .5, pattern: 'motif', variant: 1, color2: '#d06a24', amount: 1, scale: 2.5, bump: .4, ...cloth });
  M('plant.excavator', 'Digger paint (worn yellow)', 'V', '#e0a010', { rough: .5, pattern: 'patches', color2: '#5a4030', rough2: .9, amount: .35, scale: 1.3, bump: .2, ...steel });
  M('plant.bucket', 'Digger bucket (scraped steel)', 'V', '#8c8a86', { metal: 1, rough: .4, aniso: .5, pattern: 'brushed', color2: '#5a4a3c', amount: 1, scale: .5, bump: .7, ...steel });
  M('plant.hydraulic', 'Hydraulic ram (hard chrome, oiled)', 'V', '#cfd2d4', { metal: 1, rough: .06, coat: .6, coatRough: .02, aniso: .3, ...steel });
  M('plant.hose', 'Hydraulic hose (braided)', 'V', '#3a3c3e', { rough: .5, metal: .6, pattern: 'carbon', color2: '#141416', metal2: 0, amount: .9, scale: 1, bump: .9, ...rub });
  /* ---- a few picks to finish: things games and scenes ask for ---- */
  M('prop.gold_coins', 'Gold coin pile', 'M', '#e8b23c', { metal: 1, rough: .28, pattern: 'scales', color2: '#6a4410', metal2: 1, amount: .8, bump: 1, density: 12000, friction: .5, bounce: .2, hit: 'metal' });
  M('prop.bowling_ball', 'Bowling ball (swirl)', 'P', '#1c2a8a', { rough: .05, coat: 1, coatRough: .01, pattern: 'veins', color2: '#c02878', amount: .9, scale: .8, bump: 0, density: 1200, friction: .2, bounce: .4, hit: 'plastic' });
  M('prop.basketball', 'Basketball', 'P', '#c8581c', { rough: .7, pattern: 'cells', color2: '#9a3c0c', amount: .3, scale: 1.6, bump: .4, density: 80, friction: .9, bounce: .85, hit: 'plastic' });
  M('prop.tennis_ball', 'Tennis ball felt', 'F', '#cfe23a', { ...cloth, rough: 1, sheen: .7, sheenColor: '#f8ffb0', pattern: 'fuzz', color2: '#a8bc20', scale: 2, amount: .3, bump: .7, bounce: .75 });
  M('prop.golf_ball', 'Golf ball', 'P', '#f6f6f2', { rough: .15, coat: .7, pattern: 'motif', variant: 8, color2: '#ecece8', amount: 1, scale: 1, bump: .7, density: 1130, friction: .3, bounce: .8, hit: 'plastic' });
  M('prop.disco', 'Mirror ball', 'C', '#e4e8ec', { metal: 1, rough: .04, pattern: 'tiles', color2: '#22242a', scale: 2, bump: .5, ...gls });
  M('prop.jack_lantern', 'Paper lantern (lit)', 'O', '#f0a030', { rough: .9, sss: .9, sssColor: '#ffc060', emit: '#ff9020', glow: .7, pattern: 'ribs', color2: '#c06010', amount: .5, scale: .6, bump: .5, density: 200, friction: .5, bounce: .1, hit: 'cloth' });
  M('prop.stained_glass', 'Stained glass (leaded)', 'C', '#c02040', { rough: .08, sss: .8, sssColor: '#ff5060', emit: '#a01830', glow: .25, emitMask: 1, pattern: 'camo', variant: 3, color2: '#2048c0', amount: .5, scale: .7, bump: .1, ...gls });
  M('prop.chainsaw_ice', 'Dry ice', 'L', '#f4f8fa', { rough: .8, sss: .7, sssColor: '#e0f4ff', pattern: 'grains', color2: '#d4e4ec', amount: .4, bump: .3, density: 1560, friction: .3, bounce: .1, hit: 'ice' });
  M('prop.pcb_black', 'Circuit board (black)', 'X', '#121416', { rough: .4, coat: .3, pattern: 'grid', variant: 2, color2: '#c8a040', metal2: 1, amount: .8, bump: .2, ptg: 'circuit', ptgP: { mask: 'black', chips: .7 }, ...plas });
  M('prop.beach_ball', 'Beach ball vinyl (striped)', 'P', '#f6f4ee', { rough: .12, coat: .5, pattern: 'motif', variant: 6, color2: '#1c6ad0', amount: 1, scale: .5, bump: 0, density: 30, friction: .5, bounce: .7, hit: 'plastic' });
  M('prop.football', 'Leather football (hexagon panels)', 'P', '#f0efea', { rough: .3, coat: .3, pattern: 'mesh', variant: 1, color2: '#f4f3ee', amount: .05, scale: .5, bump: .8, density: 80, friction: .7, bounce: .8, hit: 'plastic' });
  M('prop.cricket_ball', 'Cricket ball leather (polished)', 'F', '#8a1210', { rough: .22, coat: .7, pattern: 'leather', color2: '#5a0a08', amount: .3, scale: 2.5, bump: .1, density: 900, friction: .4, bounce: .4, hit: 'wood' });
  M('prop.yoga_mat', 'Yoga mat foam (teal)', 'P', '#1c8a88', { rough: .95, pattern: 'mesh', variant: 2, color2: '#157270', amount: .6, scale: 1.2, bump: .3, density: 150, friction: .95, bounce: .3, hit: 'cloth' });
  M('prop.sandpaper', 'Sandpaper', 'O', '#a0522a', { rough: 1, pattern: 'grains', variant: 1, color2: '#d08a58', amount: .5, scale: 1.8, bump: .7, density: 1400, friction: 1, bounce: .1 });
  M('prop.newspaper', 'Newspaper', 'O', '#d8d4c8', { rough: .95, pattern: 'motif', variant: 7, color2: '#2c2b2a', amount: .85, scale: 1, bump: .02, density: 600, friction: .5, bounce: .05, hit: 'cloth' });
  M('prop.duct_tape', 'Duct tape', 'P', '#9ea2a6', { metal: .4, rough: .4, pattern: 'mesh', variant: 2, color2: '#8a8e92', metal2: .4, amount: 0, scale: 1.6, bump: .1, ...plas });
  M('prop.crayon', 'Wax crayon (blue)', 'O', '#2456c8', { rough: .5, sss: .5, sssColor: '#5080ff', pattern: 'pitted', color2: '#1c44a0', amount: .3, bump: .2, density: 930, friction: .4, bounce: .15, hit: 'plastic' });
  M('prop.play_dough', 'Modelling dough (pink)', 'P', '#f0609a', { rough: .75, sss: .5, sssColor: '#ff90b8', pattern: 'wrinkles', color2: '#d84880', amount: .2, scale: .8, bump: .3, density: 1300, friction: .8, bounce: .05, hit: 'flesh' });
  M('prop.pencil_lead', 'Charcoal stick', 'O', '#1a1a1b', { rough: .95, pattern: 'bark', color2: '#2e2e30', amount: .4, scale: 2, bump: .4, density: 400, friction: .7, bounce: .1, hit: 'wood' });
  M('prop.sponge', 'Kitchen sponge (green scourer)', 'P', '#3f7a3c', { rough: 1, pattern: 'fuzz', variant: 1, color2: '#2a5628', amount: .5, scale: 2.2, bump: .9, density: 60, friction: .9, bounce: .3, hit: 'cloth' });
  M('prop.soap', 'Bar soap (lavender)', 'O', '#c4b0dc', { rough: .25, sss: .7, sssColor: '#e0c8ff', pattern: 'veins', color2: '#a890c8', amount: .3, scale: 1.4, bump: 0, density: 1080, friction: .15, bounce: .1, hit: 'plastic' });
  M('prop.toothpaste', 'Toothpaste (striped gel)', 'L', '#f4f8f8', { rough: .12, coat: .5, sss: .6, pattern: 'motif', variant: 6, color2: '#20a0c0', amount: 1, scale: 1, bump: 0, density: 1300, friction: .3, bounce: 0, hit: 'water' });
  M('prop.wine_cork_foil', 'Chocolate-coin foil (blue)', 'M', '#2a50c0', { metal: 1, rough: .22, pattern: 'wrinkles', color2: '#5078e0', metal2: 1, amount: .4, scale: 1.2, bump: .8, density: 2700, friction: .4, bounce: .1, hit: 'metal' });
  M('prop.magma_rock', 'Obsidian with ember veins', 'S', '#0c0b0d', { rough: .08, coat: .5, emit: '#ff5010', glow: 2, emitMask: 1, pattern: 'nebula', variant: 1, color2: '#ff7020', bump: 0, ...rock });
  M('prop.rune_stone', 'Rune stone (glowing grid)', 'S', '#4a4e50', { rough: .85, emit: '#40ffd0', glow: 1.2, emitMask: 1, pattern: 'grid', color2: '#1c3a38', scale: .4, bump: .2, ...rock });
  M('ice.popsicle', 'Ice lolly (orange)', 'L', '#f88a28', { rough: .2, sss: .9, sssColor: '#ffb050', pattern: 'patches', color2: '#ffd8a8', amount: .3, scale: 1.5, bump: .15, density: 950, friction: .15, bounce: .1, hit: 'ice' });
  M('liquid.wet_paint', 'Wet paint drip (magenta)', 'L', '#d0187c', { rough: .05, coat: .8, pattern: 'ripples', bump: .2, density: 1300, friction: .1, bounce: 0, hit: 'water' });
  M('liquid.mustard', 'Mustard', 'L', '#dca414', { rough: .25, sss: .3, sssColor: '#ffd040', pattern: 'speckle', color2: '#8a6010', amount: .15, scale: 3, bump: .05, density: 1100, friction: .1, bounce: 0, hit: 'water' });
  M('wood.bookcase', 'Pallet wood (rough pine)', 'W', '#c09a64', { rough: .95, pattern: 'ribs', variant: 3, color2: '#6a4c28', amount: .8, bump: .8, ...woodp });
  M('road.runway', 'Airport runway (rubber-marked)', 'R', '#5c5e60', { rough: .9, pattern: 'patches', color2: '#232324', amount: .4, scale: 1.2, bump: .1, density: 2400, friction: .85, bounce: .15 });
  /* ---- 801 to 860: thirty for spacecraft, thirty for vehicles, none a repeat (26 Dec 2026) ---- */
  const alu = { density: 2750, friction: .45, bounce: .35, hit: 'metal' }, foil = { density: 1400, friction: .4, bounce: .05, hit: 'metal' };
  /* ---- spacecraft: rockets ---- */
  M('space.steel_tank', 'Rocket hull (cold-rolled stainless rings)', 'K', '#cfcdca', { metal: 1, rough: .16, aniso: .5, pattern: 'strata', color2: '#a9a6a2', metal2: 1, rough2: .28, amount: .35, scale: .45, bump: .12, ...steel });
  M('space.tank_foam', 'Rocket tank insulation foam (orange)', 'K', '#b5622a', { rough: .95, pattern: 'pitted', color2: '#8a421a', amount: .45, scale: .8, bump: .7, density: 40, friction: .8, bounce: .1, hit: 'cloth' });
  M('space.cryo_frost', 'Cryogenic tank (frosted over)', 'K', '#c4cad0', { metal: .8, rough: .25, pattern: 'patches', color2: '#f4f9fd', metal2: 0, rough2: .95, amount: .68, scale: .9, bump: .35, ...alu });
  M('space.nozzle_tubes', 'Rocket nozzle (cooling tubes)', 'K', '#d2c4b2', { metal: 1, rough: .32, film: .25, filmNm: 330, pattern: 'ribs', color2: '#7a6252', metal2: .9, amount: .8, scale: 1.4, bump: .9, density: 8200, friction: .5, bounce: .3, hit: 'metal' });
  M('space.nozzle_niobium', 'Nozzle extension (niobium, oxide blue)', 'K', '#8f8fa6', { metal: 1, rough: .4, film: .75, filmNm: 270, pattern: 'strata', color2: '#5c5a78', metal2: 1, amount: .3, scale: .35, bump: .05, density: 8570, friction: .5, bounce: .3, hit: 'metal' });
  M('space.chamber_copper', 'Combustion chamber copper (scorched)', 'K', '#d98f68', { metal: 1, rough: .35, pattern: 'patches', color2: '#2a1712', metal2: .4, rough2: .9, amount: .45, scale: 1.2, bump: .25, density: 8900, friction: .5, bounce: .3, hit: 'metal' });
  M('space.grid_fin', 'Grid fin (titanium lattice)', 'K', '#a7a19a', { metal: 1, rough: .45, pattern: 'mesh', variant: 2, color2: '#0a0a0b', metal2: 0, rough2: 1, amount: .55, scale: .5, bump: 1, density: 4430, friction: .5, bounce: .4, hit: 'metal' });
  M('space.interstage', 'Carbon interstage (bare composite)', 'K', '#26282b', { rough: .45, coat: .35, coatRough: .3, pattern: 'carbon', color2: '#0e0f11', amount: .8, scale: .4, bump: .25, density: 1600, friction: .4, bounce: .4, hit: 'plastic' });
  /* ---- spacecraft: heat, light and power ---- */
  M('space.quilt_blanket', 'Thermal blanket (quilted, white)', 'K', '#eceae4', { rough: .9, sheen: .25, pattern: 'tiles', color2: '#b9b5ab', scale: 1.1, amount: 0, bump: 1, density: 150, friction: .7, bounce: .05, hit: 'cloth' });
  M('space.mli_black', 'Thermal blanket (black, crinkled)', 'K', '#1b1b1e', { metal: .35, rough: .3, pattern: 'wrinkles', color2: '#3a3a40', metal2: .5, amount: .6, scale: .8, bump: 1, ...foil });
  M('space.ablator', 'Ablative heat shield (honeycomb resin)', 'K', '#a4744a', { rough: .85, pattern: 'mesh', variant: 1, color2: '#7e5230', amount: .22, scale: 1.7, bump: .45, density: 550, friction: .7, bounce: .1, hit: 'wood' });
  M('space.ablator_char', 'Ablative heat shield (charred)', 'K', '#1d1a18', { rough: 1, pattern: 'cracks', color2: '#6e5a4c', amount: .25, scale: 1.2, bump: .9, density: 420, friction: .8, bounce: .05, hit: 'dirt' });
  M('space.solar_cells', 'Spacecraft solar cells (triple-junction)', 'K', '#231634', { rough: .12, coat: 1, coatRough: .02, film: .45, filmNm: 480, pattern: 'grid', variant: 2, color2: '#c9a86a', amount: .8, scale: 1.3, bump: 0, ...gls });
  M('space.solar_sail', 'Solar sail (aluminised film)', 'K', '#e9ecef', { metal: 1, rough: .07, pattern: 'wrinkles', color2: '#cfd4d9', metal2: 1, amount: .2, scale: .45, bump: .45, ...foil });
  M('space.radiator_mirror', 'Radiator panel (mirror tiles)', 'K', '#e6eaf0', { metal: .95, rough: .03, pattern: 'tiles', color2: '#6c727a', metal2: 0, rough2: .7, scale: 2, amount: .1, bump: .2, ...gls });
  M('space.radiator_hot', 'Radiator fins (glowing hot)', 'K', '#3a2420', { rough: .7, emit: '#ff3208', glow: .9, emitMask: 2, pattern: 'ribs', variant: 4, color2: '#120a08', amount: 1, scale: .8, bump: .8, ...steel });
  M('space.ion_grid', 'Ion thruster grid (glowing)', 'K', '#6a6e78', { metal: .8, rough: .4, emit: '#58b8ff', glow: 1.5, emitMask: 1, pattern: 'grid', variant: 1, color2: '#5a5e68', amount: 1, scale: .45, bump: .3, density: 10200, friction: .5, bounce: .3, hit: 'metal' });
  M('space.fusion_wall', 'Reactor lining (hot tungsten tiles)', 'K', '#4a4440', { metal: .8, rough: .5, emit: '#ff5a14', glow: .75, emitMask: 2, pattern: 'armour', variant: 1, color2: '#0c0a0a', metal2: .2, amount: 1, scale: .8, bump: .9, density: 19300, friction: .5, bounce: .3, hit: 'metal' });
  /* ---- spacecraft: hulls, crew and landing ---- */
  M('space.isogrid', 'Milled hull panel (pocketed aluminium)', 'K', '#c6c9c2', { metal: 1, rough: .36, pattern: 'mesh', color2: '#9a9d94', metal2: 1, rough2: .3, amount: .35, scale: .6, bump: 1, ...alu });
  M('space.station_pitted', 'Space station module (micrometeoroid pits)', 'K', '#dcdcd8', { rough: .45, pattern: 'spots', color2: '#6f7276', metal2: .9, rough2: .4, amount: .02, scale: 1.8, bump: .2, ...alu });
  M('space.docking_ring', 'Docking ring (gold anodised)', 'K', '#e4b452', { metal: 1, rough: .28, aniso: .75, pattern: 'brushed', amount: .25, bump: .12, ...alu });
  M('space.starship_hull', 'Starship hull (battleship grey)', 'K', '#7d848b', { metal: .3, rough: .5, pattern: 'armour', variant: 1, color2: '#4c5258', metal2: .3, amount: .6, scale: .4, bump: .5, ...steel });
  M('space.cargo_pod', 'Cargo pod (sun-bleached orange)', 'K', '#cf6a2e', { rough: .7, pattern: 'patches', color2: '#e2b48e', rough2: .9, amount: .45, scale: .8, bump: .1, ...alu });
  M('space.running_lights', 'Hull light strips (cyan)', 'K', '#0c1116', { rough: .3, coat: .5, emit: '#3ce8ff', glow: 1.2, emitMask: 2, pattern: 'motif', variant: 6, color2: '#14191f', amount: 1, scale: 1, bump: 0, ...alu });
  M('space.viewport', 'Spacecraft window (fused silica)', 'K', '#ffffff', { rough: .01, ior: 1.46, trans: 1, absorb: '#eef2ff', film: .35, filmNm: 520, ...gls });
  M('space.cryo_pod', 'Cryo-pod lid (iced glass)', 'K', '#dff2ff', { rough: .4, ior: 1.5, trans: .7, sss: .4, sssColor: '#a8dcff', absorb: '#b8e4ff', pattern: 'veins', color2: '#f8fdff', rough2: .85, amount: .7, scale: 1.4, bump: .25, ...gls });
  M('space.suit_fabric', 'Spacesuit outer fabric', 'K', '#f1f0ec', { rough: .95, sheen: .3, pattern: 'weave', variant: 2, color2: '#cfcdc6', scale: .7, amount: .6, bump: .7, ...cloth });
  M('space.suit_visor', 'Spacesuit visor (gold-coated)', 'K', '#f4ba50', { metal: 1, rough: .02, coat: 1, coatRough: .01, ...plas });
  M('space.inflatable_hab', 'Inflatable habitat (woven straps)', 'K', '#d9d2bd', { rough: .85, sheen: .2, pattern: 'armour', variant: 2, color2: '#a79c80', amount: .5, scale: 1.1, bump: .7, ...cloth });
  M('space.capsule_chute', 'Capsule parachute (orange and white)', 'K', '#f0ede6', { rough: .7, sheen: .4, sss: .5, sssColor: '#ffd8b0', pattern: 'motif', variant: 6, color2: '#ea5a18', amount: 1, scale: .7, bump: .05, ...cloth });
  /* ---- vehicles: bodywork ---- */
  M('car.silver', 'Car paint (liquid silver)', 'V', '#c3c7cb', { metal: .85, rough: .3, coat: 1, coatRough: .02, pattern: 'flakes', amount: .3, bump: 0, ...paintd });
  M('car.burnt_orange', 'Car paint (burnt orange metallic)', 'V', '#b2480e', { metal: .6, rough: .36, coat: 1, coatRough: .02, pattern: 'flakes', amount: .55, bump: 0, ...paintd });
  M('car.racing_stripes', 'Racing stripes (white on blue)', 'V', '#0f3f9c', { rough: .3, coat: 1, coatRough: .03, pattern: 'motif', variant: 6, color2: '#f4f5f6', amount: 1, scale: .5, bump: 0, ...paintd });
  M('car.rain_beads', 'Car paint (beaded with rain)', 'V', '#1b2230', { rough: .12, coat: 1, coatRough: .02, pattern: 'wrinkles', variant: 1, color2: '#26303f', rough2: .02, amount: .3, scale: 3.4, bump: .55, ...paintd });
  M('car.salt_crust', 'Car paint (road-salt crust)', 'V', '#5a1a20', { rough: .3, coat: .3, coatRough: .15, pattern: 'patches', color2: '#d6d4cd', rough2: 1, amount: .42, scale: 1.6, bump: .12, ...paintd });
  M('car.body_filler', 'Body shop panel (primer and filler)', 'V', '#8b8f92', { rough: .9, pattern: 'spots', variant: 2, color2: '#c99a94', rough2: .97, amount: .5, scale: .9, bump: .05, ...paintd });
  M('car.chrome_pitted', 'Chrome bumper (pitted with rust)', 'V', '#d6d8da', { metal: 1, rough: .06, pattern: 'spots', color2: '#6e3a1c', metal2: 0, rough2: .9, amount: .04, scale: 3.2, bump: .04, ...steel });
  M('car.underseal', 'Underseal (waxy brown)', 'V', '#4a3520', { rough: .4, coat: .3, coatRough: .35, pattern: 'wrinkles', variant: 1, color2: '#2e2014', amount: .4, scale: 2.4, bump: .6, density: 1100, friction: .7, bounce: .15, hit: 'rubber' });
  M('van.caravan', 'Caravan panel (dimpled aluminium)', 'V', '#d3d7da', { metal: 1, rough: .24, pattern: 'cells', color2: '#b4b9bd', metal2: 1, amount: .2, scale: 1.3, bump: .4, ...alu });
  M('truck.tanker', 'Tanker trailer (polished, banded)', 'V', '#dcdee0', { metal: 1, rough: .08, pattern: 'ribs', variant: 1, color2: '#b9bcc0', metal2: 1, rough2: .25, amount: .8, scale: .5, bump: .6, ...alu });
  /* ---- vehicles: wheels, engine and cabin ---- */
  M('car.tyre_wall', 'Tyre sidewall (ribbed)', 'V', '#202022', { rough: .75, pattern: 'ribs', color2: '#161618', amount: .5, scale: 1.8, bump: .35, ...rub });
  M('car.slick', 'Racing slick (hot, grained)', 'V', '#141415', { rough: .6, pattern: 'strata', color2: '#2e2d2d', rough2: .95, amount: .6, scale: 2.2, bump: .7, ...rub });
  M('bike.chain', 'Bicycle chain (oily links)', 'V', '#8e8c86', { metal: 1, rough: .3, coat: .5, coatRough: .2, pattern: 'armour', variant: 2, color2: '#1a1712', metal2: .4, amount: .95, scale: 2.4, bump: 1, ...steel });
  M('bike.exhaust_wrap', 'Exhaust wrap (glass-fibre tape)', 'V', '#a98f62', { rough: .95, sheen: .2, pattern: 'weave', variant: 1, color2: '#6e5834', scale: .45, amount: .7, bump: .8, ...cloth });
  M('car.grille', 'Radiator grille (gloss black mesh)', 'V', '#17181a', { rough: .15, coat: .7, pattern: 'mesh', color2: '#020202', rough2: 1, amount: .4, scale: 1, bump: 1, ...plas });
  M('car.air_filter', 'Air filter (pleated paper)', 'V', '#e4c98a', { rough: .95, sss: .3, sssColor: '#ffe6b0', pattern: 'ribs', color2: '#a8864a', amount: .6, scale: 1.5, bump: 1, density: 250, friction: .6, bounce: .05, hit: 'cloth' });
  M('car.coolant_hose', 'Coolant hose (blue silicone)', 'V', '#1550b4', { rough: .28, sss: .15, sssColor: '#4080ff', pattern: 'ribs', color2: '#0f3c8c', amount: .4, scale: .5, bump: .45, ...rub });
  M('car.motor_windings', 'Electric motor windings (enamelled copper)', 'V', '#c9672e', { metal: .9, rough: .25, coat: .8, coatRough: .05, pattern: 'ribs', color2: '#4a1a08', metal2: .6, amount: .9, scale: 1.5, bump: .8, density: 8900, friction: .4, bounce: .2, hit: 'metal' });
  M('car.caliper', 'Brake caliper enamel (yellow)', 'V', '#f0c800', { rough: .25, coat: .6, coatRough: .08, pattern: 'pitted', color2: '#c89c00', amount: .2, scale: .8, bump: .35, ...alu });
  M('car.matrix_led', 'Matrix headlight (lit)', 'V', '#0d0f12', { rough: .08, coat: 1, emit: '#eaf4ff', glow: 1.6, emitMask: 1, pattern: 'grid', variant: 1, color2: '#0d0f12', amount: 1, scale: .25, bump: 0, ...plas });
  M('car.dash_screen', 'Instrument screen (lit, amber)', 'V', '#07080a', { rough: .08, coat: 1, emit: '#ff9a20', glow: 1.5, emitMask: 1, pattern: 'grid', color2: '#1a1006', scale: 1.4, bump: 0, ...gls });
  /* ---- vehicles: air, rail and water ---- */
  M('plane.canopy', 'Fighter canopy (gold-tinted)', 'V', '#fff2cc', { rough: .02, ior: 1.49, trans: .85, absorb: '#c89a4a', film: .5, filmNm: 420, ...plas });
  M('plane.afterburner', 'Afterburner liner (glowing)', 'V', '#5a4038', { metal: .7, rough: .6, emit: '#ff4208', glow: .95, emitMask: 2, pattern: 'mesh', variant: 2, color2: '#1a0e0a', metal2: 0, amount: .75, scale: .6, bump: .7, density: 8300, friction: .5, bounce: .3, hit: 'metal' });
  M('plane.propeller', 'Wooden propeller (laminated, varnished)', 'V', '#9c5c26', { rough: .35, coat: 1, coatRough: .04, pattern: 'strata', color2: '#4e260c', amount: .7, scale: .8, bump: 0, ...woodp });
  M('air.airship', 'Airship skin (silver dope)', 'V', '#bcc1c5', { metal: .55, rough: .42, pattern: 'ribs', variant: 1, color2: '#959ba0', metal2: .5, amount: .5, scale: .45, bump: .5, ...cloth });
  M('air.balloon', 'Hot-air balloon (red and yellow spiral)', 'V', '#d8241c', { rough: .55, sheen: .4, sss: .5, sssColor: '#ff9040', pattern: 'motif', variant: 5, color2: '#f6c21c', amount: 1, scale: .45, bump: 0, ...cloth });
  M('train.fluted_steel', 'Subway car (fluted stainless)', 'V', '#c9cacb', { metal: 1, rough: .22, aniso: .4, pattern: 'ribs', color2: '#8c8e90', metal2: 1, amount: .4, scale: .7, bump: .8, ...steel });
  M('train.coal_wagon', 'Coal wagon (rust and black dust)', 'V', '#7c4226', { rough: .95, pattern: 'patches', color2: '#141212', rough2: 1, amount: .5, scale: 1.1, bump: .5, ...steel });
  M('boat.sail', 'Racing sail (carbon and film)', 'V', '#2b2b2e', { rough: .3, sss: .4, sssColor: '#fff4d8', pattern: 'mesh', color2: '#dedac8', amount: 0, scale: .7, bump: .15, ...cloth });
  M('boat.kayak', 'Kayak plastic (red and yellow swirl)', 'V', '#e8a010', { rough: .42, pattern: 'spots', variant: 2, color2: '#c8201c', amount: .3, scale: .6, bump: .03, ...plas });
  /* ---- 861 to 904: the Rig & Motion Lab's list, wraps, machine detail, hulls, organic, blades and finishes; textures in pe_ptg_rig_shared.js (27 Dec 2026) ---- */
  const gm = { density: 7850, friction: .45, bounce: .35, hit: 'metal' }, flsh = { density: 1100, friction: .5, bounce: .2, hit: 'flesh' }, rig = (id, name, color, ptg, ptgP, o) => M(id, name, 'T', color, { pattern: 'none', ptg, ptgP, ...o });
  rig('wrap.wire_gold', 'Wire wrap (twisted gold)', '#d49e3d', 'rigwire', { metal: 'gold' }, { metal: 1, rough: .3, ...gm, density: 19300 });
  rig('wrap.wire_steel', 'Wire wrap (twisted steel)', '#a8abb0', 'rigwire', { metal: 'steel' }, { metal: 1, rough: .3, ...gm });
  rig('wrap.leather_strip', 'Leather strip wrap (spiral)', '#5c331c', 'rigstrip', null, { rough: .62, density: 860, friction: .7, bounce: .15, hit: 'cloth' });
  rig('wrap.cord_diamond', 'Flat cord wrap (diamond gaps)', '#171a24', 'rigcord', null, { rough: .85, density: 900, friction: .75, bounce: .1, hit: 'cloth' });
  rig('wrap.paracord', 'Paracord wrap', '#4a4f30', 'rigpara', null, { rough: .82, density: 1000, friction: .7, bounce: .1, hit: 'cloth' });
  rig('grip.stippled', 'Grip, stippled polymer', '#161617', 'rigstipple', null, { rough: .75, ptgIso: 1, density: 1140, friction: .75, bounce: .3, hit: 'plastic' });
  rig('grip.checkered', 'Grip, checkered wood', '#5c3017', 'rigchecker', null, { rough: .5, density: 650, friction: .7, bounce: .3, hit: 'wood' });
  rig('grip.ribbed', 'Grip, ribbed rubber', '#131314', 'rigrubber', null, { rough: .8, density: 1150, friction: 1, bounce: .6, hit: 'rubber' });
  rig('mech.hex_bolts', 'Bolt rows (hex heads)', '#5c6166', 'righex', null, { rough: .5, ...gm });
  rig('mech.socket_screws', 'Screw rows (socket heads)', '#5c6166', 'rigsocket', null, { rough: .5, ...gm });
  rig('mech.flush_screws', 'Screw rows (flush, cross slot)', '#5c6166', 'rigflush', null, { rough: .5, ...gm });
  rig('mech.vent_slats', 'Vent slats', '#4c5257', 'rigslats', null, { rough: .5, ...gm });
  rig('mech.louvres', 'Pressed louvres', '#6b6e69', 'riglouvre', null, { rough: .5, ...gm });
  rig('mech.shroud_round', 'Barrel shroud (round holes)', '#33363b', 'righoles', null, { metal: .9, rough: .4, ...gm });
  rig('mech.shroud_slots', 'Barrel shroud (slots)', '#33363b', 'rigslots', null, { metal: .9, rough: .4, ...gm });
  rig('mech.cooling_fins', 'Cooling fins (machined)', '#707378', 'rigfins', null, { metal: .95, rough: .4, ...gm, density: 2700 });
  rig('mech.rail', 'Accessory rail (cross slots)', '#242526', 'rigrail', null, { metal: .75, rough: .5, ...gm, density: 2750 });
  rig('mech.braided_hose', 'Hoses in steel braid', '#999ca1', 'rigbraid', null, { metal: 1, rough: .35, density: 3000, friction: .5, bounce: .3, hit: 'metal' });
  rig('mech.cable_bundle', 'Cable bundle (strapped)', '#121213', 'rigcables', null, { rough: .45, density: 1900, friction: .6, bounce: .3, hit: 'rubber' });
  rig('mech.bellows', 'Bellows joint (rubber)', '#1a1a1b', 'rigbellows', null, { rough: .6, density: 1200, friction: .9, bounce: .6, hit: 'rubber' });
  rig('mech.panel_hatches', 'Panel lines with access hatches', '#8c9194', 'righatch', null, { rough: .5, ...gm, density: 2750 });
  rig('ship.machinery_a', 'Dense hull machinery A', '#6b7075', 'rigmachine', { part: 'a' }, { metal: .35, rough: .5, ...gm });
  rig('ship.machinery_b', 'Dense hull machinery B', '#6b7075', 'rigmachine', { part: 'b' }, { metal: .35, rough: .5, ...gm });
  rig('ship.machinery_c', 'Dense hull machinery C', '#6b7075', 'rigmachine', { part: 'c' }, { metal: .35, rough: .5, ...gm });
  rig('ship.machinery_d', 'Dense hull machinery D', '#6b7075', 'rigmachine', { part: 'd' }, { metal: .35, rough: .5, ...gm });
  rig('ship.windows_low', 'Lit window rows (sparse)', '#666b73', 'rigwindows', { decks: 6, lit: .5 }, { metal: .25, rough: .5, emit: '#ffffff', glow: 2, emitMask: 2, ...gm });
  rig('ship.windows_mid', 'Lit window rows (medium)', '#666b73', 'rigwindows', { decks: 12, lit: .62 }, { metal: .25, rough: .5, emit: '#ffffff', glow: 2, emitMask: 2, ...gm });
  rig('ship.windows_high', 'Lit window rows (dense)', '#666b73', 'rigwindows', { decks: 24, lit: .72 }, { metal: .25, rough: .5, emit: '#ffffff', glow: 2, emitMask: 2, ...gm });
  rig('ship.armour_layers', 'Hull armour, layered with seams', '#787d80', 'rigarmour', null, { metal: .3, rough: .5, ...gm });
  rig('ship.pipe_runs', 'Pipe and conduit runs', '#737575', 'rigpipes', null, { metal: .35, rough: .5, ...gm });
  rig('ship.hangar_trim', 'Hangar and docking-bay trim', '#80858a', 'righangar', null, { metal: .25, rough: .5, emit: '#ffffff', glow: 2, emitMask: 2, ...gm });
  rig('alien.carapace', 'Carapace, overlapping plates', '#33261a', 'rigcarapace', null, { rough: .4, coat: .25, coatRough: .25, ...flsh, density: 1300 });
  rig('alien.sinew', 'Sinew and tendon (ribbed)', '#9e4d40', 'rigsinew', null, { rough: .35, sss: .3, sssColor: '#d86a50', ...flsh });
  rig('alien.vein_flesh', 'Wet flesh with glowing veins', '#6b1f21', 'rigflesh', null, { rough: .2, coat: .4, coatRough: .1, sss: .25, sssColor: '#c83020', emit: '#ffc890', glow: 2.6, emitMask: 2, ...flsh });
  rig('alien.bone_cracked', 'Bone, porous and cracked', '#ccbd9c', 'rigbone', null, { rough: .6, sss: .25, sssColor: '#f0dcb0', density: 1900, friction: .5, bounce: .25, hit: 'stone' });
  rig('alien.spines', 'Rows of small spines', '#3d2e29', 'rigspines', null, { rough: .4, ...flsh });
  rig('alien.suckers', 'Rows of suckers', '#75333d', 'rigsuckers', null, { rough: .3, coat: .3, coatRough: .15, sss: .3, sssColor: '#e07060', ...flsh, friction: 1 });
  rig('blade.scrollwork', 'Engraved scrollwork (steel)', '#b3b0a8', 'rigscroll', null, { metal: 1, rough: .3, ...gm });
  rig('blade.sign_band', 'Sign band (glowing, invented marks)', '#4d4f57', 'rigrunes', null, { metal: .95, rough: .4, emit: '#59d9ff', glow: 3, emitMask: 2, ...gm });
  rig('blade.fuller', 'Blade with fuller and ground edge', '#b8babf', 'rigblade', null, { metal: 1, rough: .25, ...gm });
  rig('finish.blued', 'Gun finish, polished blue', '#131726', 'rigblued', null, { metal: 1, rough: .28, ...gm });
  rig('finish.phosphate', 'Gun finish, phosphate grey', '#454745', 'rigphos', null, { metal: .6, rough: .75, ptgIso: 1, ...gm });
  rig('finish.ceramic', 'Gun finish, ceramic coat (tan)', '#6e5e45', 'rigceramic', null, { rough: .6, ptgIso: 1, ...gm });
  rig('finish.edge_wear', 'Edge wear over dark paint', '#1f2124', 'rigwear', null, { rough: .5, ptgIso: 1, ...gm });
  /* ---- 905 to 911: seven that the library lacked (27 Dec 2026) ---- */
  M('gem.abalone', 'Abalone shell', 'C', '#7fa8a4', { rough: .14, ior: 1.6, film: 1, filmNm: 520, pattern: 'strata', color2: '#9a86a8', amount: .5, scale: 1.2, bump: .12, coat: .5, coatRough: .05, density: 2700, friction: .4, bounce: .4, hit: 'ceramic' });
  M('metal.molten_bronze', 'Molten bronze', 'M', '#ff9a3c', { metal: .6, rough: .35, pattern: 'patches', color2: '#3a2618', metal2: .7, rough2: .6, scale: .9, amount: .5, bump: .5, emit: '#ff6a14', glow: 3, emitMask: 2, density: 7700, friction: .3, bounce: 0, hit: 'lava' });
  M('gem.lava_glass', 'Lava glass (lit from inside)', 'C', '#ff8a60', { rough: .05, ior: 1.5, pattern: 'patches', color2: '#1a0a08', rough2: .05, scale: .8, amount: .62, bump: .05, coat: 1, coatRough: .03, sss: .5, sssColor: '#ff4418', emit: '#ff3208', glow: 1.3, emitMask: 2, density: 2450, friction: .3, bounce: .4, hit: 'glass' });
  M('special.fibre_optic', 'Fibre-optic bundle (carrying light)', 'X', '#0c1620', { rough: .25, pattern: 'grid', variant: 3, color2: '#04070b', rough2: .5, bump: .3, emit: '#7ae0ff', glow: 1.6, emitMask: 1, density: 1200, friction: .4, bounce: .3, hit: 'plastic' });
  M('organic.mycelium', 'Glowing mycelium', 'O', '#1a2418', { rough: .8, pattern: 'nebula', variant: 4, color2: '#2f4a2c', scale: 1.1, amount: .8, bump: .8, emit: '#8cff3c', glow: 1.9, emitMask: 1, density: 400, friction: .7, bounce: .1, hit: 'flesh' });
  M('liquid.pool', 'Swimming pool (light on the floor)', 'L', '#1c9cb4', { rough: .04, ior: 1.33, coat: 1, coatRough: .02, pattern: 'nebula', variant: 3, color2: '#1c9cb4', amount: 0, scale: 1, bump: .15, emit: '#7fe6e6', glow: .55, emitMask: 1, density: 1000, friction: .1, bounce: 0, hit: 'water' });
  M('stone.celadon', 'Celadon glaze', 'S', '#a9cdb9', { rough: .08, ior: 1.52, coat: 1, coatRough: .02, sss: .35, sssColor: '#d8f4e4', pattern: 'patches', color2: '#7fae98', rough2: .08, scale: .7, amount: .4, bump: .04, density: 2400, friction: .35, bounce: .3, hit: 'ceramic' });
  /* ---- 912 to 928: top layers, second highlights, hair and eyes (27 Dec 2026) ---- */
  const hair = (id, name, color, o) => M('hair.' + id, 'Hair (' + name + ')', 'A', color, { shade: 'Hair', rough: .32, density: 1300, friction: .4, bounce: .1, hit: 'cloth', ...o });
  const eye = (id, name, color, color2, o) => M('eye.' + id, name, 'A', color, { shade: 'Eye', color2, amount: .34, rough: .3, bump: 0, coat: 1, coatRough: .015, sss: .3, sssColor: '#ff9a80', density: 1100, friction: .1, bounce: .2, hit: 'flesh', ...o });
  M('layer.shellac', 'Walnut under amber shellac', 'I', '#6e4a30', { rough: .5, pattern: 'wood', color2: '#3a2416', amount: .7, bump: .3, layer: 1, layColor: '#e08a2c', layThick: .55, layRough: .05, layUneven: .5, density: 650, friction: .4, bounce: .3, hit: 'wood' });
  M('layer.candy_blue', 'Blue lacquer over brushed metal', 'V', '#e4e6e8', { metal: 1, rough: .28, aniso: .6, pattern: 'brushed', amount: .6, bump: .3, layer: 1, layColor: '#1450d8', layThick: .7, layRough: .03, layUneven: .15, density: 2700, friction: .35, bounce: .4, hit: 'metal' });
  M('layer.ice_rock', 'Rock under a sheet of ice', 'L', '#6a6058', { rough: .85, pattern: 'speckle', color2: '#33302c', amount: .5, bump: 1.2, layer: 1, layColor: '#a8d8ea', layThick: .7, layRough: .05, layMilk: .05, layUneven: .9, density: 2300, friction: .06, bounce: .15, hit: 'ice' });
  M('layer.frosted_steel', 'Steel behind frosted film', 'I', '#c4c6c7', { metal: 1, rough: .15, aniso: .5, pattern: 'brushed', amount: .5, bump: .3, layer: 1, layColor: '#e6f0f2', layThick: .8, layRough: .42, layMilk: .07, layUneven: 0, density: 7000, friction: .5, bounce: .4, hit: 'metal' });
  M('layer.resin_brass', 'Brass in green resin', 'X', '#d8b45c', { metal: 1, rough: .3, pattern: 'flakes', amount: .8, scale: .6, layer: 1, layColor: '#1f9a58', layThick: .9, layRough: .02, layUneven: .4, density: 1800, friction: .4, bounce: .4, hit: 'plastic' });
  M('metal.chrome_hazy', 'Hazy chrome (second highlight)', 'M', '#d6d7d9', { metal: 1, rough: .04, lob2: .5, lobRough: .42, density: 7190, friction: .45, bounce: .4, hit: 'metal' });
  M('metal.gold_rose_edge', 'Two-tone gold (pink at the edges)', 'M', '#e8b84c', { metal: 1, rough: .2, lob2: .3, lobRough: .5, edge: '#ff5a7a', density: 15000, friction: .45, bounce: .3, hit: 'metal' });
  hair('black', 'black', '#0c0a0a');
  hair('brown', 'dark brown', '#2e1a10');
  hair('auburn', 'auburn', '#6a2410', { rough: .3 });
  hair('blonde', 'blonde', '#b98d4e', { rough: .36 });
  hair('silver', 'silver', '#a9abb0', { rough: .4 });
  eye('brown', 'Eye (brown)', '#5a3014', '#8a4a18');
  eye('blue', 'Eye (blue)', '#3f7fc0', '#a8b48c');
  eye('green', 'Eye (green)', '#4f8a48', '#b08a34');
  eye('cat', 'Eye (cat, slit pupil)', '#c8b020', '#6fae30', { variant: 1, amount: .3 });
  eye('dragon', 'Eye (dragon)', '#d83a08', '#ffb400', { variant: 1, amount: .16, coatRough: .01 });
  /* ---- 929 to 932: thin leaves with the light coming through, and plain unlit colour ---- */
  const leaf = (id, name, color, color2, glow, o) => M('leaf.' + id, name, 'O', color, { shade: 'Thin leaf', color2, sssColor: glow, rough: .42, amount: .8, bump: 0, density: 600, friction: .4, bounce: .05, hit: 'cloth', ...o });
  leaf('maple', 'Maple leaf (light through)', '#a8300c', '#6a1a08', '#ff7a20');
  leaf('beech', 'Beech leaf (light through)', '#4c8420', '#2c5210', '#c4f03c');
  leaf('petal', 'Flower petal (light through)', '#e47aa4', '#b03a70', '#ffa0b8', { rough: .55, amount: .35 });
  M('special.unlit', 'Unlit white', 'X', '#e8e8e8', { shade: 'Unlit', rough: 1, spec: 0, density: 1000, friction: .5, bounce: .3, hit: 'plastic' });
  /* ---- 933 to 946: cartoons, clouds, rooms behind windows, heat, sign film, jelly that moves ---- */
  const toon = (id, name, color, o) => M('toon.' + id, 'Cartoon ' + name, 'X', color, { shade: 'Cartoon', rough: .35, density: 1000, friction: .5, bounce: .4, hit: 'plastic', ...o });
  toon('red', 'red', '#d8262a');
  toon('blue', 'blue', '#2a7ad8');
  toon('skin', 'skin', '#f0b48c', { rough: .9, toonSteps: 2 });
  toon('metal', 'metal', '#b9c0c8', { rough: .12, toonSteps: 5 });
  const cloud = (id, name, color, color2, o) => M('cloud.' + id, name, 'X', color, { shade: 'Cloud', color2, amount: .5, rough: 1, spec: 0, sss: .01, density: 1, friction: .02, bounce: 0, hit: 'cloth', ...o });
  cloud('white', 'White cloud', '#ffffff', '#9fb0c8');
  cloud('storm', 'Storm cloud', '#8c929c', '#2c313a', { amount: .85 });
  cloud('smoke', 'Orange signal smoke', '#ff8a2c', '#8a2c08', { amount: .7, scale: 1.4 });
  M('rooms.office', 'Office windows at night (rooms inside)', 'S', '#8d9096', { shade: 'Rooms behind windows', rough: .6, roomsLit: .7, density: 2300, friction: .6, bounce: .1, hit: 'glass' });
  M('rooms.brick', 'Apartment windows (rooms inside)', 'S', '#8a4632', { shade: 'Rooms behind windows', rough: .85, roomsLit: .4, density: 1900, friction: .6, bounce: .1, hit: 'glass' });
  M('heat.iron_900', 'Iron at 900 degrees', 'M', '#3a3532', { metal: .6, rough: .7, pattern: 'patches', color2: '#5a4a40', amount: .3, bump: .4, heat: 900, density: 7800, friction: .5, bounce: .1, hit: 'metal' });
  M('heat.steel_1300', 'Steel at 1,300 degrees', 'M', '#4a4540', { metal: .6, rough: .6, pattern: 'patches', color2: '#2c2622', amount: .25, bump: .4, heat: 1300, density: 7800, friction: .5, bounce: .1, hit: 'metal' });
  M('sign.film_yellow', 'Road-sign film (yellow)', 'V', '#f2b90c', { rough: .35, retro: .9, coat: .5, density: 1300, friction: .5, bounce: .2, hit: 'plastic' });
  M('sign.film_white', 'Road-sign film (white)', 'V', '#e8eaec', { rough: .35, retro: .8, coat: .5, density: 1300, friction: .5, bounce: .2, hit: 'plastic' });
  M('organic.jelly_wobble', 'Wobbling jelly', 'O', '#d81c3a', { trans: .7, ior: 1.35, depth: .9, absorb: '#e0203c', rough: .04, sss: .4, sssColor: '#ff4a5a', move: 'Jelly', moveAmt: .55, density: 1050, friction: .2, bounce: .6, hit: 'flesh' });
  const byId = new Map(list.map((m, i) => [m.id, i]));
  const byName = new Map(list.map((m, i) => [m.name.toLowerCase(), i]));
  const lin = h => {
    const n = parseInt(String(h).slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(c => Math.pow(c, 2.2));
  };
  return { list, defaults, groups: Object.values(G), lin,
    index(k) {
      const i = byId.get(k);
      return i != null ? i : byName.has(String(k).toLowerCase()) ? byName.get(String(k).toLowerCase()) : -1;
    },
    get(k) {
      const i = typeof k === 'number' ? k : this.index(k);
      return list[i] ? { ...defaults, ...list[i], rank: i + 1 } : null;
    },
    inGroup(g) {
      return list.filter(m => m.group === g).map(m => m.id);
    },
    /* the engine's named-material form (assets/pe_material_mgr.js): linear colour, rough, metal, how mirror-like, an emissive spec, and the rest as params */
    toEngine(m) {
      m = typeof m === 'string' ? this.get(m) : { ...defaults, ...m };
      const mirror = m.metal > .5 ? Math.max(0, Math.min(.95, 1 - m.rough * 1.7)) : m.trans > .5 ? .5 : Math.max(0, .12 - m.rough * .25) + m.coat * .2;
      const e = m.glow > 0 ? { color: lin(m.emit), strength: m.glow, map: m.pattern === 'cracks' ? 'lava' : 'flat', scale: 1, pulse: m.emitMask ? .2 : 0 } : null;
      return { color: lin(m.color), rough: m.rough, metal: m.metal, mirror: +mirror.toFixed(3), emissive: e, label: m.name, group: m.group, library: true,
        params: { ior: m.ior, coat: m.coat, sheen: m.sheen, sss: m.sss, trans: m.trans, aniso: m.aniso, film: m.film, density: m.density, friction: m.friction, bounce: m.bounce } };
    },
    /* the physics core's form (RP.MATERIALS in the Roll Pit core): friction, restitution, how two surfaces combine, density */
    phys(m) {
      m = typeof m === 'string' ? this.get(m) : { ...defaults, ...m };
      return { friction: m.friction, restitution: m.bounce, frictionRule: m.frictionRule, restitutionRule: m.bounceRule, density: m.density };
    } };
})();
