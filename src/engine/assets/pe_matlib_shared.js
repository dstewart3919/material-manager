/* =====================================================================
   Predator Engine · assets · the material library (assets/pe_matlib_shared.js): PE_MATLIB. v209.  @after engine/assets/pe_material_mgr.js
   Five hundred known, real-world materials. The first hundred are in order of how common they are; 101 to 300 and then 301 to 500 are by family (roads and paving, walls and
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
    B: 'Walls and roofs' };
  const defaults = { metal: 0, rough: .5, ior: 1.5, spec: 1, coat: 0, coatRough: .06, sheen: 0, sheenColor: '#ffffff', sss: 0, sssColor: '#ffffff', trans: 0, absorb: '#ffffff', depth: 1, disp: 0, thin: 0,
    emit: '#000000', glow: 0, emitMask: 0, aniso: 0, film: 0, filmNm: 380, pattern: 'none', scale: 1, amount: .5, variant: 0, bump: .5, color2: '#808080', rough2: -1, metal2: -1, ptg: '', ptgP: null, ptgIso: 0, ptgAuto: 1, ptgMetal: -1, ptgTint: 0, ptgPuddle: 0,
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
