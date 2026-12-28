/* =====================================================================
   BUILDING FACTS ABOUT THE MATERIALS (PE_MATINFO). v222.   @after engine/assets/pe_matlib_shared.js
   What the look of a material does not say: how big it really is, what is inside it, how it breaks, where it belongs and what goes with it.
   Plain data and small rules, no page and no graphics: a building generator, a physics core and the baker (pe_matbake_shared.js) read the same words.

   PE_MATINFO.get(id) ->
   kind     what it is made of, for breaking: 'brick' 'concrete' 'glass' 'wood' 'sheet' ...
   grain    'x' or 'y': which way its boards or fibres run on the tile ('' for the rest)      drawn    true: baked from its drawn pattern, not its texture
   real     {meters:[w,h] one tile covers, depth (m) of its relief, units (pattern units in the tile)}
   inside   {core: what shows at a broken edge (bake(id,{face:'inside'})), name, color, layers:[{name, mm, core}] from the face inwards,
         Any core can be baked by itself as 'inside.brick', 'inside.wool' ...
         frame: null or {kind:'studs' 'rebar' 'rafters' 'battens', every (m), size:[w,d] or [diameter] (m), core}}
   breaks   {style:'shatter' 'splinter' 'crumble' 'bend' 'tear' 'splash' 'none', strength (MPa, in tension or bending), chunk:[least, most] (m), sharp 0..1,
         dust (colour), dustAmount 0..1, sparks 0..1, bits: how many small pieces for each large one}
   places   any of floor wall ceiling roof trim door window furniture structure ground        where   indoor, outdoor
   styles   any of STYLES                                                                     sets    names of the sets it is in
   PE_MATINFO.find({place, where, style, kind, tileable}) -> ids, the best known materials first         PE_MATINFO.sets / set(name) / setsFor({style, where})
   PE_MATINFO.insides: the broken faces themselves, as material records             PE_MATINFO.patternSize(m) the real size of a drawn pattern
   The strengths and sizes are typical published ones, rounded; dust, sparks and bits are for looks.
   ===================================================================== */
const PE_MATINFO = (() => {
  const STYLES = ['modern', 'traditional', 'rustic', 'industrial', 'commercial', 'luxury', 'farm', 'medieval', 'desert', 'tropical', 'military', 'scifi', 'play'];
  /* ---------- 2: real sizes ---------- */
  /* textures of the Parallax Texture Generator: metres across from what is on the tile (p its settings), and the true depth of the relief in millimetres */
  const PTG_REAL = { road: [p => p.lanes * 3.5, 12], zebra: [6, 10], parking: [p => p.stalls * 2.5, 12], snowroad: [p => p.lanes * 3.5, 60], manhole: [p => .3 / p.radius, 15], rail: [p => p.sleepers * .6, 180], dirt: [3, 80], gravel: [p => p.size * .03, 15], cobble: [p => p.count * .1, 18],
    pavers: [p => p.units * .1, 6], hex: [p => ({ large: 1.6, medium: 1.2, small: .5 })[p.size], 5], slabs: [p => p.slabs * .6, 10], tactile: [p => p.slabs * .4, 5], grasspave: [p => p.cells * .1, 40], planks: [p => p.boards * .14, 8], tiles: [p => p.tiles * .2, 2], brickwall: [p => p.bricks * .225, 10], wall: [p => p.count * .22, 35],
    roof: [p => p.cols * .22, 45], shingles: [p => p.tabs * .333, 6], corrugated: [p => p.waves * .076, 18], plate: [p => p.lugs * .035, 2], grating: [p => p.bars * .03, 30], scifi: [2, 25], mud: [p => p.plates * .1, 20], sand: [p => p.ripples * .07, 12], cliff: [4, 200], mudroad: [3, 90], parquet: [p => p.units * .07, 1], pebbles: [p => p.count * .035, 14],
    cmu: [p => p.blocks * .4, 8], slate: [p => p.cols * .25, 8], stucco: [1.5, 4], ice: [2, 8], footpath: [2, 25], ploughed: [p => p.rows * .3, 120], formwork: [p => p.boards * .15, 5], logs: [p => p.logs * .25, 90], rivets: [p => p.plates * .8, 10], rocky: [1.5, 50], clay: [2, 25], trampled: [1.2, 40], lawn: [1, 30], meadow: [1.5, 60],
    savanna: [1.5, 50], patchy: [2, 35], grassrocks: [2, 80], wetbeach: [2, 15], dunes: [8, 300], sandprints: [1.6, 25], seaweed: [1.5, 25], desertpave: [.8, 15], powder: [2, 40], snowprints: [1.6, 90], sastrugi: [3, 90], melting: [2, 45], skitracks: [2, 40], frozenleaves: [.6, 5], glacier: [6, 250], hoarfrost: [.3, 6], blackice: [2.5, 5], rink: [4, 1],
    lilypads: [1.5, 8], duckweed: [.5, 3], peatbog: [2, 90], reedbed: [1.5, 60], swamproots: [2, 120], leaflitter: [.8, 20], pineneedles: [.4, 10], treeroots: [1.5, 100], mosscarpet: [.6, 25], mulch: [.6, 22], tramtrack: [2.9, 30], speedbump: [3, 70], brickroad: [p => p.units * .1, 10], gravelroad: [3.5, 70], concreteroad: [p => p.slabs * 3, 8],
    flagstone: [p => p.count * .35, 14], ashlar: [p => p.rows * .3, 20], perforated: [p => p.holes * .012, 2], welded: [p => p.panels * .6, 4], circuit: [.12, 1], hazard: [1.5, 2], tyre: [.3, 9], carpet: [.8, 6], terrazzo: [1, .4], marble: [p => p.tiles > 1 ? p.tiles * .6 : 1.5, .6], mosaic: [p => p.tiles * .02, 1.5], floorboards: [p => p.boards * .12, 2],
    rubberfloor: [p => p.studs * .05, 2.5], burlap: [p => p.threads * ({ jute: .0025, canvas: .0016, wool: .002, denim: .001 })[p.cloth], .8], leather: [.25, .6], quilted: [p => p.size * .12, 18], lava: [3, 120], rockface: [4, 220], scoria: [.6, 25], crystals: [.4, 60], seafloor: [2, 90], scales: [p => p.rows * .05, 6], bark: [.8, 35],
    honeycomb: [p => ({ large: .06, medium: .08, small: .1 })[p.size], 6], organic: [.8, 25], chippedpaint: [1, 1.5], fancobble: [p => p.fans * .6, 14], interlock: [p => p.units * .2, 6], thatch: [1.6, 60], siding: [p => p.boards * ({ clap: .12, shake: .15, batten: .28 })[p.style], 14], facade: [p => p.floors * 3.5, 120], mossycliff: [4, 220], moon: [20, 900],
    granite: [.6, .2], travertine: [p => p.tiles > 1 ? p.tiles * .6 : 1.5, 1], plaid: [p => p.repeat * .15, .7], wicker: [p => p.strands * .014, 6], fracturedice: [1.2, 8],
    rigwire: [.024, 1.2], rigstrip: [.06, 1.8], rigcord: [.045, 2.6], rigpara: [.032, 2], rigstipple: [.03, .8], rigchecker: [.03, .9], rigrubber: [.04, 2.2], righex: [.12, 9], rigsocket: [.12, 10], rigflush: [.12, 3], rigslats: [.16, 16], riglouvre: [.16, 11], righoles: [.06, 3.5], rigslots: [.096, 4], rigfins: [.06, 12], rigrail: [.06, 5],
    rigbraid: [.048, 7], rigcables: [.06, 11], rigbellows: [.08, 9], righatch: [1.2, 12], rigmachine: [4, 260], rigwindows: [24, 220], rigarmour: [8, 160], rigpipes: [2, 170], righangar: [6, 240], rigcarapace: [.12, 6], rigsinew: [.08, 4], rigflesh: [.1, 5], rigbone: [.08, 2], rigspines: [.04, 5], rigsuckers: [.12, 7],
    rigscroll: [.08, .5], rigrunes: [.09, 1.2], rigblade: [.05, 2.4], rigblued: [.05, .015], rigphos: [.05, .06], rigceramic: [.05, .05], rigwear: [.5, .4] };
  /* drawn patterns: metres in one pattern unit (at pattern size 1), units on a tile, relief in millimetres at full bump. By pattern, then by pattern and variant */
  const PAT = { none: [[1, 1], [1, 1], 0], brushed: [[.3, .3], [2, 2], .3], pitted: [[.11, .11], [6, 6], 2.5], patches: [[.45, .45], [3, 3], 1.5], spangle: [[.11, .11], [6, 6], 1.2], speckle: [[.16, .16], [6, 6], 1.5], brick: [[.675, .45], [2, 3], 10], veins: [[.5, .5], [3, 3], .5],
    strata: [[.4, .4], [3, 3], 10], wood: [[.2, .6], [3, 2], .8], tiles: [[.8, .8], [1, 1], 2], weave: [[.05, .05], [5, 5], .7], fuzz: [[.09, .09], [4, 4], 3], leather: [[.06, .06], [6, 6], .6], flakes: [[.1, .1], [2, 2], 0], carbon: [[.056, .056], [6, 6], .3], cracks: [[.45, .45], [3, 3], 15], grains: [[.14, .14], [6, 6], 4],
    bark: [[.4, .4], [2, 2], 25], ripples: [[.5, .5], [4, 4], 15], cells: [[.07, .07], [6, 6], 2], stones: [[.18, .18], [6, 6], 14], stripes: [[.6, .6], [3, 3], 1], spots: [[.4, .4], [4, 4], 1], scales: [[.2, .2], [4, 4], 4], camo: [[1, 1], [3, 3], 0], wrinkles: [[.2, .2], [5, 5], 2], nebula: [[.6, .6], [3, 3], 0],
    'mesh0': [[.42, .42], [2, 2], 5], 'mesh1': [[.35, .35], [4, 4], 3], 'mesh2': [[.35, .35], [3, 3], 5], 'mesh3': [[.25, .25], [2, 2], .8], 'ribs0': [[.4, .4], [2, 2], 9], 'ribs1': [[1.8, 1.8], [1, 1], 28], 'ribs2': [[1.2, 1.6], [2, 1], 60], 'ribs3': [[.72, .72], [2, 2], 5], 'ribs4': [[.3, .3], [3, 3], 9],
    'armour0': [[1.2, 1.2], [2, 2], 7], 'armour1': [[1, 1.2], [2, 2], 22], 'armour2': [[1, 1.2], [2, 2], 45], 'grid0': [[1.6, 1.6], [2, 2], 0], 'grid1': [[.09, .09], [6, 6], 0], 'grid2': [[.8, .8], [2, 2], 1], motif: [[1, 1], [1, 1], 1], 'motif0': [[1.2, 1.2], [1, 1], .3], 'motif1': [[.8, .8], [2, 2], 5], 'motif2': [[.12, .12], [5, 5], .5],
    'motif3': [[.6, .6], [2, 2], 1.5], 'motif4': [[.8, .8], [1, 1], .5], 'motif5': [[.9, .9], [2, 2], 0], 'motif6': [[.6, .6], [2, 2], 0], 'motif7': [[.4, .3], [2, 2], 0], 'motif8': [[.032, .032], [6, 6], .3], 'cells1': [[.055, .055], [8, 8], 1], 'cells2': [[.07, .07], [6, 6], 2.5], 'speckle1': [[.2, .2], [5, 5], .5], 'fuzz1': [[.11, .11], [6, 6], 12] };
  /* the ones whose true size is nothing like their pattern's usual one: [metres in one unit, units on a tile, relief mm] */
  const SIZE = { 'wood.plywood': [[.4, 1.2], [3, 1], .4], 'wood.osb': [[.3, .3], [4, 4], 1.5], 'wood.mdf': [[.08, .08], [6, 6], .2], 'wood.cork': [[.06, .06], [8, 8], .8], 'wood.barn': [[.2, .8], [4, 2], 4], 'wood.charred': [[.35, .5], [3, 2], 9], 'wood.bookcase': [[.6, .9], [2, 2], 6], 'wood.burl': [[.3, .3], [3, 3], .2],
    'stone.drywall': [[.12, .12], [8, 8], .25], 'stone.polished_concrete': [[.3, .3], [5, 5], .3], 'stone.cracked_concrete': [[.9, .9], [2, 2], 8], 'stone.aggregate': [[.12, .12], [8, 8], 6], 'stone.adobe': [[.3, .3], [5, 5], 8], 'stone.rammed_earth': [[.7, .7], [3, 3], 9], 'stone.zellige': [[.4, .4], [3, 3], 1.5], 'stone.venetian_plaster': [[.6, .6], [3, 3], .3],
    'stone.quartz': [[.1, .1], [8, 8], .1], 'stone.basalt': [[.2, .2], [4, 4], 5], 'stone.limestone': [[.6, .6], [3, 3], 2], 'stone.sandstone': [[.6, .6], [3, 3], 3], 'stone.plaster': [[.35, .35], [6, 6], .8], 'interior.linoleum': [[.35, .35], [4, 4], .1], 'interior.laminate': [[.07, .07], [8, 8], .05], 'interior.ceiling_tile': [[.15, .15], [4, 4], 3], 'interior.walnut_panel': [[.48, .48], [2, 2], 10], 'interior.stained_concrete': [[.9, .9], [3, 3], .3], 'interior.cork_board': [[.06, .06], [8, 8], .5],
    'interior.venetian_blind': [[.42, .42], [2, 2], 9], 'interior.wallpaper_stripe': [[.4, .4], [2, 2], 0], 'interior.wallpaper_dots': [[.5, .5], [2, 2], .1], 'interior.grout': [[.05, .05], [6, 6], .5], 'interior.tongue_groove': [[.6, .6], [2, 2], 5], 'wall.acoustic_foam': [[.2, .2], [5, 5], 40], 'wall.glass_block': [[.8, .8], [1, 1], 8], 'wall.insulation': [[.3, .3], [4, 4], 25],
    'wall.chain_link': [[.36, .36], [3, 3], 4], 'wall.foil_board': [[.12, .12], [6, 6], .1], 'wall.flint': [[.8, .8], [2, 2], 30], 'roof.green': [[.12, .12], [10, 10], 25], 'roof.bitumen': [[.05, .05], [10, 10], 1], 'roof.solar': [[.8, .8], [2, 2], 1], 'roof.pantile': [[1.2, 1.6], [2, 1], 60], 'roof.pantile_blue': [[1.2, 1.6], [2, 1], 60],
    'paint.wall': [[.06, .06], [10, 10], .15], 'paint.chalkboard': [[.7, .7], [3, 3], 0], 'paint.gold_leaf': [[.32, .32], [4, 4], .05], 'metal.lead_flashing': [[1.2, 1.2], [1, 1], 2], 'metal.corten': [[.6, .6], [4, 4], .8], 'metal.hammered_copper': [[.12, .12], [8, 8], 1.2], 'metal.honeycomb_panel': [[.1, .1], [6, 6], 6], 'metal.wire_rope': [[.05, .05], [4, 4], 1.5],
    'metal.patina': [[.7, .7], [3, 3], .4], 'metal.knurled': [[.03, .03], [8, 8], .5], 'metal.chain_mail': [[.4, .4], [1, 1], 2], 'metal.steel_wool': [[.04, .04], [6, 6], 2], 'fabric.persian_rug': [[1.2, 1.2], [1, 1], 5], 'fabric.corduroy': [[.12, .12], [3, 3], 1.2], 'fabric.rib_knit': [[.07, .07], [4, 4], 1.5], 'fabric.knit': [[.2, .2], [2, 2], 2.5], 'fabric.rope': [[.5, .5], [1, 1], 5],
    'fabric.crocodile': [[.25, .25], [2, 2], 1.5], 'fabric.brocade': [[.06, .06], [6, 6], .5], 'plastic.turf': [[.08, .08], [10, 10], 25], 'plastic.tarp': [[.12, .12], [5, 5], .4], 'plastic.fibreglass': [[.12, .12], [6, 6], .5], 'road.playground': [[.05, .05], [12, 12], 3], 'road.running_track': [[.06, .06], [10, 10], 2.5], 'road.clay_court': [[.1, .1], [8, 8], 1.5],
    'road.hard_court': [[.08, .08], [8, 8], .6], 'road.runway': [[1.5, 1.5], [3, 3], 3], 'ground.crushed_stone': [[.2, .2], [6, 6], 20], 'ground.salt_flat': [[1, 1], [3, 3], 20], 'plant.hedge': [[.2, .2], [6, 6], 60], 'plant.straw': [[.2, .2], [4, 4], 12], 'mil.sandbag': [[.12, .12], [5, 5], 2], 'mil.crate': [[.72, .72], [2, 2], 5], 'mil.submarine': [[2.4, 2.4], [1, 1], 6],
    'mil.stealth': [[1.2, 1.2], [2, 2], 1], 'mil.webbing': [[.05, .05], [4, 4], 1], 'ship.teak': [[.36, .36], [3, 3], 2], 'truck.tanker': [[2, 2], [1, 1], 8], 'train.fluted_steel': [[.7, .7], [2, 2], 7], 'air.airship': [[4, 4], [1, 1], 10], 'air.balloon': [[2.4, 2.4], [1, 1], 0], 'van.caravan': [[.12, .12], [6, 6], .8], 'space.isogrid': [[1.4, 1.4], [1, 1], 12],
    'space.grid_fin': [[1.4, 1.4], [1, 1], 60], 'space.quilt_blanket': [[.6, .6], [2, 2], 9], 'space.starship_hull': [[4, 4.8], [1, 1], 40], 'space.solar_cells': [[.4, .4], [3, 3], .3], 'space.running_lights': [[.4, .4], [2, 2], 0], 'space.fusion_wall': [[.8, .8], [2, 2], 12], 'space.radiator_hot': [[.9, .9], [2, 2], 20], 'space.radiator_mirror': [[.4, .4], [3, 3], .5],
    'prop.stained_glass': [[.35, .35], [4, 4], 3], 'prop.disco': [[.04, .04], [6, 6], .3], 'prop.pcb_black': [[.12, .12], [1, 1], 1], 'fx.holo_grid': [[1.6, 1.6], [1, 1], 0], 'organic.paper': [[.03, .03], [6, 6], .03], 'organic.cardboard': [[.05, .05], [6, 6], .1], 'organic.kraft': [[.04, .04], [6, 6], .05], 'prop.newspaper': [[.4, .5], [1, 1], 0] };
  /* ---------- 3: what is inside. Each is a small material of its own, so it can be baked like one ('own' takes the material's colour) ---------- */
  const C = { rough: .95, density: 2000, friction: .8, bounce: .1 }, IN = {
    brick: ['Broken brick', '#a4573c', { rough: .97, pattern: 'pitted', color2: '#6f3422', amount: .7, bump: 1 }, [[.05, .05], [8, 8], 9]],
    concrete: ['Broken concrete, stones showing', '#a7a39b', { rough: .97, pattern: 'speckle', variant: 1, color2: '#7b7368', amount: .55, bump: 1 }, [[.13, .13], [6, 6], 14]],
    block: ['Broken concrete block', '#9b9890', { rough: .98, pattern: 'pitted', color2: '#6c6962', amount: .9, bump: 1 }, [[.07, .07], [8, 8], 7]],
    mortar: ['Broken mortar', '#b4aea1', { rough: .98, pattern: 'grains', color2: '#8c867a', amount: .5, bump: 1 }, [[.06, .06], [8, 8], 4]],
    stone: ['Broken stone', 'own', { rough: .95, pattern: 'spangle', color2: 'own', amount: .55, bump: 1 }, [[.3, .3], [4, 4], 9]],
    marble: ['Broken marble, sugary', 'own', { rough: .8, pattern: 'grains', variant: 1, color2: 'own', amount: .3, bump: .8 }, [[.05, .05], [8, 8], 4]],
    plaster: ['Broken plaster', '#e6e1d6', { rough: .98, pattern: 'pitted', color2: '#c9c3b5', amount: .4, bump: .8 }, [[.05, .05], [8, 8], 3]],
    gypsum: ['Plasterboard core', '#efede6', { rough: 1, pattern: 'grains', color2: '#d8d4c8', amount: .4, bump: .7 }, [[.05, .05], [8, 8], 3]],
    clay: ['Broken fired clay', '#b5653f', { rough: .95, pattern: 'pitted', color2: '#8e4527', amount: .4, bump: .9 }, [[.04, .04], [8, 8], 3]],
    porcelain: ['Broken tile body', '#e9e4da', { rough: .85, pattern: 'pitted', color2: '#cdc6b8', amount: .25, bump: .6 }, [[.03, .03], [8, 8], 1.5]],
    slate: ['Split slate', 'own', { rough: .85, pattern: 'strata', color2: 'own', amount: .6, bump: 1 }, [[.12, .05], [4, 8], 5]],
    glass: ['Glass edge', '#7fb8a4', { rough: .12, pattern: 'ripples', color2: '#4f8f7c', amount: .5, bump: .4 }, [[.05, .05], [4, 4], 1.5]],
    wood: ['Splintered raw wood', '#c79a62', { rough: .95, pattern: 'bark', color2: '#8a5f34', amount: .6, bump: 1 }, [[.09, .5], [6, 2], 9]],
    darkwood: ['Splintered dark wood', '#7d5434', { rough: .95, pattern: 'bark', color2: '#4b2e1a', amount: .6, bump: 1 }, [[.09, .5], [6, 2], 9]],
    ply: ['Plywood layers', '#c9a672', { rough: .95, pattern: 'strata', color2: '#8f6a3e', amount: .8, bump: 1 }, [[.12, .017], [4, 12], 2.5]],
    board: ['Pressed wood fibre', '#a98458', { rough: 1, pattern: 'grains', color2: '#7f5f3b', amount: .6, bump: 1 }, [[.04, .04], [8, 8], 3]],
    steel: ['Torn steel', '#a9abad', { metal: 1, rough: .42, pattern: 'bark', color2: '#7d7f82', amount: .5, bump: .6 }, [[.03, .1], [6, 3], 1.5]],
    metal: ['Torn metal', 'own', { metal: 1, rough: .4, pattern: 'bark', color2: 'own', amount: .4, bump: .6 }, [[.03, .1], [6, 3], 1.5]],
    iron: ['Broken cast iron, crystals showing', '#77787b', { metal: .8, rough: .7, pattern: 'spangle', color2: '#4d4e51', amount: 1, bump: 1 }, [[.04, .04], [8, 8], 3]],
    plastic: ['Snapped plastic', 'own', { rough: .75, pattern: 'pitted', color2: 'own', amount: .15, bump: .6 }, [[.06, .06], [6, 6], 1.5]],
    foam: ['Torn foam', '#e8dfb8', { rough: 1, pattern: 'cells', color2: '#c9bd90', bump: 1 }, [[.05, .05], [8, 8], 3]],
    rubber: ['Torn rubber', 'own', { rough: .97, pattern: 'pitted', color2: 'own', amount: .5, bump: .8 }, [[.04, .04], [8, 8], 3]],
    fibre: ['Torn threads', 'own', { rough: 1, pattern: 'fuzz', color2: 'own', amount: .5, bump: 1 }, [[.04, .04], [6, 6], 4]],
    hide: ['Raw leather edge', '#b98c5e', { rough: 1, pattern: 'fuzz', color2: '#8f6840', amount: .5, bump: .7 }, [[.03, .03], [6, 6], 1.5]],
    asphalt: ['Broken asphalt', '#2f2e2d', { rough: .95, pattern: 'speckle', variant: 1, color2: '#6d6963', amount: .5, bump: 1 }, [[.1, .1], [8, 8], 11]],
    felt: ['Torn roofing felt', '#26241f', { rough: 1, pattern: 'fuzz', color2: '#4a443a', amount: .5, bump: .8 }, [[.05, .05], [6, 6], 3]],
    earth: ['Earth', '#5e4630', { rough: 1, pattern: 'grains', color2: '#8a6d4c', amount: .6, bump: 1 }, [[.2, .2], [5, 5], 25]],
    sand: ['Sand', '#c2a878', { rough: 1, pattern: 'grains', color2: '#9c845a', amount: .4, bump: .5 }, [[.1, .1], [8, 8], 5]],
    ice: ['Broken ice', '#d3e8f2', { rough: .25, pattern: 'spangle', color2: '#f3fafd', amount: .45, bump: 1 }, [[.35, .35], [3, 3], 7]],
    snow: ['Snow', '#f2f6fa', { rough: 1, pattern: 'grains', variant: 1, color2: '#dfe8f0', amount: .3, bump: .7 }, [[.12, .12], [6, 6], 9]],
    straw: ['Reed ends', '#b99a5a', { rough: 1, pattern: 'cells', variant: 2, color2: '#6d5628', amount: .8, bump: 1 }, [[.06, .06], [8, 8], 6]],
    card: ['Torn paper', '#cdb48c', { rough: 1, pattern: 'fuzz', color2: '#a98f66', amount: .4, bump: .6 }, [[.03, .03], [6, 6], 1.5]],
    composite: ['Broken fibre composite', '#3a3b3d', { rough: .8, pattern: 'bark', color2: '#8c8c88', amount: .6, bump: 1 }, [[.03, .25], [8, 2], 4]],
    wool: ['Insulation wool', '#e8b7b4', { rough: 1, pattern: 'fuzz', variant: 1, color2: '#c98f8c', amount: .5, bump: 1 }, [[.12, .12], [6, 6], 20]],
    flesh: ['Inside', '#8c2f2c', { rough: .5, pattern: 'ribs', color2: '#c9807a', amount: .5, bump: .4 }, [[.08, .08], [6, 6], 3]],
    own: ['The same all through', 'own', { rough: .9, pattern: 'grains', color2: 'own', amount: .4, bump: .7 }, [[.08, .08], [6, 6], 4]]
  };
  /* ---------- 3 and 4: kinds: [core, style, strength MPa, chunk least and most (m), sharp, dust, dust amount, sparks, bits] ---------- */
  const KIND = { brick: ['brick', 'crumble', 3, .06, .35, .4, '#a8694f', .8, .05, 12], block: ['block', 'crumble', 2, .08, .4, .35, '#a9a59c', .85, 0, 12], concrete: ['concrete', 'crumble', 4, .08, .6, .5, '#b1ada5', .8, .1, 14], stone: ['stone', 'crumble', 10, .1, .7, .6, 'own', .5, .15, 8], softstone: ['stone', 'crumble', 4, .06, .45, .35, 'own', .7, 0, 14],
    marble: ['marble', 'shatter', 9, .05, .5, .7, 'own', .4, 0, 10], plaster: ['plaster', 'crumble', 1, .03, .25, .2, '#e4dfd4', 1, 0, 18], drywall: ['gypsum', 'crumble', 2, .05, .5, .2, '#ecebe6', .9, 0, 10], tile: ['clay', 'shatter', 25, .02, .15, .8, '#cdb7a5', .3, 0, 14], porcelain: ['porcelain', 'shatter', 40, .02, .18, .9, '#e2ddd3', .25, 0, 14],
    glass: ['glass', 'shatter', 40, .01, .35, 1, '#dfeee9', .1, 0, 24], tempered: ['glass', 'shatter', 120, .006, .015, .3, '#dfeee9', .1, 0, 60], laminated: ['glass', 'bend', 45, .02, .5, .7, '#dfeee9', .1, 0, 20], gem: ['stone', 'shatter', 60, .01, .1, .9, 'own', .1, .05, 14],
    wood: ['wood', 'splinter', 80, .05, 1.2, .8, '#c7a06a', .25, 0, 16], darkwood: ['darkwood', 'splinter', 100, .05, 1.2, .8, '#7b563a', .2, 0, 14], ply: ['ply', 'splinter', 45, .06, .8, .7, '#c2a070', .25, 0, 14], board: ['board', 'crumble', 25, .05, .5, .3, '#b08e62', .5, 0, 12],
    sheet: ['steel', 'bend', 350, .2, 1.5, .7, '#8a8a8a', .03, .7, 3], metal: ['metal', 'bend', 300, .15, 1.2, .6, '#8a8a8a', .02, .6, 3], solidmetal: ['metal', 'bend', 450, .2, 1, .4, '#8a8a8a', .02, .9, 2], iron: ['iron', 'shatter', 200, .06, .5, .7, '#6d6e70', .1, .8, 6], armour: ['steel', 'bend', 1000, .3, 1.5, .6, '#7a7a78', .05, 1, 3],
    plastic: ['plastic', 'shatter', 45, .02, .3, .6, 'own', .05, 0, 8], softplastic: ['plastic', 'bend', 25, .05, .6, .2, 'own', .02, 0, 3], composite: ['composite', 'splinter', 600, .04, .6, .8, '#3b3b3d', .2, 0, 12], foam: ['foam', 'crumble', .3, .02, .25, 0, '#ebe4c8', .2, 0, 20], rubber: ['rubber', 'tear', 15, .05, .5, 0, 'own', .02, 0, 3],
    cloth: ['fibre', 'tear', 30, .05, .8, 0, 'own', .05, 0, 4], leather: ['hide', 'tear', 25, .05, .5, 0, '#a98a62', .02, 0, 3], paper: ['card', 'tear', 20, .03, .4, 0, '#d8c8a8', .1, 0, 8], asphalt: ['asphalt', 'crumble', 2, .06, .5, .3, '#4a4846', .5, 0, 12], shingle: ['felt', 'tear', 5, .08, .35, .2, '#4b4742', .3, 0, 8], slate: ['slate', 'shatter', 50, .04, .25, .9, 'own', .3, 0, 10],
    thatch: ['straw', 'tear', .5, .1, .5, 0, '#c0a468', .6, 0, 20], wool: ['wool', 'tear', .05, .05, .4, 0, '#f0cfcc', .4, 0, 10], earth: ['earth', 'crumble', .05, .02, .25, 0, '#80664a', .8, 0, 20], sand: ['sand', 'crumble', .01, .005, .06, 0, '#cdb68a', 1, 0, 30], plant: ['earth', 'tear', .5, .02, .3, 0, '#6a7040', .2, 0, 14], gravel: ['stone', 'crumble', .02, .02, .06, .2, 'own', .6, .05, 30],
    ice: ['ice', 'shatter', 1.5, .03, .5, .8, '#eaf4fa', .4, 0, 16], snow: ['snow', 'crumble', .05, .03, .4, 0, '#f4f8fc', 1, 0, 20], liquid: ['own', 'splash', 0, .01, .1, 0, 'own', 0, 0, 20], flesh: ['flesh', 'tear', 2, .03, .3, 0, 'own', 0, 0, 6], food: ['own', 'crumble', .3, .01, .1, 0, 'own', .05, 0, 10], energy: ['own', 'none', 0, 0, 0, 0, 'own', 0, 0, 0] };
  /* which kind each group is, unless a rule below says otherwise */
  const GROUP = { Metal: 'metal', 'Stone and masonry': 'stone', Wood: 'wood', 'Plastic and rubber': 'plastic', 'Glass and gems': 'gem', 'Liquid, ice and snow': 'liquid', 'Fabric and leather': 'cloth', 'Ground and plants': 'earth', Organic: 'food', 'Paint and special': 'metal', 'Roads and paving': 'concrete', 'Walls and roofs': 'concrete', 'Interior finishes': 'board', 'Skin and creatures': 'flesh', 'Vehicles and armour': 'sheet', Spacecraft: 'metal', 'Rig and hull detail': 'metal' };
  /* said by name where a rule would guess wrong */
  const NAMED = { gem: 'gem.diamond', food: 'food.strawberry prop.play_dough', plastic: 'plastic.toy_brick car.tail_light car.headlight car.indicator car.reflector car.matrix_led car.grille special.led', sheet: 'plane.skin plant.excavator plant.bucket plant.hydraulic ship.barnacles paint.enamel train.coal_wagon', cloth: 'truck.curtain space.quilt_blanket space.mli_black space.gold_foil space.solar_sail boat.sail wood.wicker wood.white_wicker',
    liquid: 'special.oil_slick', plant: 'organic.leaf', leather: 'car.seat_perforated', rubber: 'boat.inflatable prop.basketball prop.football prop.beach_ball', flesh: 'organic.skin special.alien special.toxic special.beetle organic.scales organic.snake', wood: 'paint.piano special.urushi', composite: 'special.circuit prop.pcb_black tank.composite', board: 'paint.whiteboard', softplastic: 'plastic.polycarbonate fabric.bubble_wrap',
    ice: 'ground.hail', glass: 'space.cryo_pod car.dash_screen', laminated: 'space.suit_visor', metal: 'prop.wine_cork_foil' };
  Object.assign(NAMED, { wood: (NAMED.wood || '') + ' layer.shellac', cloth: NAMED.cloth + ' wrap.cord_diamond wrap.paracord', leather: NAMED.leather + ' wrap.leather_strip', plastic: NAMED.plastic + ' grip.stippled mech.cable_bundle', darkwood: 'grip.checkered', rubber: NAMED.rubber + ' grip.ribbed mech.bellows', flesh: NAMED.flesh + ' alien.carapace alien.sinew alien.vein_flesh alien.spines alien.suckers', softstone: 'alien.bone_cracked',
    armour: 'ship.armour_layers', sheet: NAMED.sheet + ' mech.vent_slats mech.louvres mech.panel_hatches ship.machinery_a ship.machinery_b ship.machinery_c ship.machinery_d ship.windows_low ship.windows_mid ship.windows_high ship.hangar_trim', solidmetal: 'blade.scrollwork blade.sign_band blade.fuller finish.blued finish.phosphate finish.ceramic mech.rail' });
  const byName = new Map(Object.entries(NAMED).flatMap(([k, v]) => v.split(' ').filter(Boolean).map(id => [id, k])));
  const RULE = [[/^skin|^hide|^scale|^feather|^insect|^sea\.|^beast\.(?!ghost)/, 'flesh'], [/brick(?!_street)|sooty|pave\.basket|pave\.charcoal/, 'brick'], [/road\.brick_street|pave\.brick/, 'brick'], [/cmu|split_block|hazard_painted/, 'block'], [/concrete|aggregate|pave\.(slabs|hex|interlock|tactile|grass)|road\.(railway|tram)|interior\.grout|special\.hazard|pebbledash/, 'concrete'], [/^stone\.asphalt|^road\.(asphalt|zebra|parking|speed|snowy|manhole|drain|runway|hard_court)/, 'asphalt'],
    [/^road\.(gravel|dirt|muddy|clay)/, 'earth'], [/^road\.(playground|running)/, 'rubber'], [/plaster(?!_peel)|stucco|render|^paint\.(wall|chalkboard)|plaster_peel|wallpaper/, 'plaster'], [/drywall|ceiling_tile/, 'drywall'], [/tile_(slate|terracotta|checker)|ceramic|zellige|mosaic|subway|penny|raku|terracotta/, 'tile'], [/porcelain|china|enamel$/, 'porcelain'],
    [/marble|onyx|travertine|alabaster|terrazzo|quartz$|granite/, 'marble'], [/limestone|sandstone|chalk|pumice|adobe|rammed|coal|soapstone|sulphur/, 'softstone'], [/^stone\.slate|fish_slate/, 'slate'], [/pantile|stone\.terracotta/, 'tile'], [/^glass|mirror|curtain|glass_block|stained_glass|disco|solar/, 'glass'], [/windscreen|canopy|optic|viewport/, 'laminated'], [/shattered|privacy/, 'tempered'], [/^wall\.facade|stained_concrete/, 'concrete'],
    [/^wood\.(walnut|ebony|mahogany|rosewood|wenge|charred|purpleheart)|walnut_panel|propeller/, 'darkwood'], [/plywood/, 'ply'], [/mdf|osb|cork|cardboard|laminate|parchment|cork_board/, 'board'], [/^wood|siding|shakes|clapboard|batten|barn|logs|tongue_groove|crate|ship\.teak|peeling_wood|decking/, 'wood'], [/wicker/, 'cloth'],
    [/shingle|bitumen/, 'shingle'], [/thatch|straw/, 'thatch'], [/insulation/, 'wool'], [/foil|leaf$|sail$|blanket|mli/, 'metal'], [/rusty_tin|container|seam|galvan|corrugat|perforat|grating|metal\.(steel|stainless)$|diamond|riveted|welded|chipped_steel|paint\.(enamel|powder|primer|hammered|wrinkle|car|candy|matte|chamel|pearl)|scifi|panel$|barrier|venetian|chain_link/, 'sheet'], [/iron_cast|engine_block|manhole/, 'iron'], [/platinum|tungsten|coins|nugget|boiler_plate/, 'solidmetal'],
    [/^tank|armour|hull(?!_light)|rolled|gun|submarine/, 'armour'], [/^rubber|tyre|slick|hose|track_pads|neoprene|yoga|latex|mat$/, 'rubber'], [/foam|styrofoam|sponge|tank_foam/, 'foam'], [/carbon|fibreglass|kevlar|gelcoat|interstage|nose|ablator|heat_tile/, 'composite'], [/^plastic\.(pp|hdpe|ptfe|vinyl|nylon|cling|tarp|pet)|linoleum|vinyl|kayak|turf|duct/, 'softplastic'],
    [/^fabric\.(leather|red_leather|crocodile|ostrich|patent|quilted_leather|suede)|seat_perforated/, 'leather'], [/moquette|webbing|sandbag|curtain$|seat_belt|suit_fabric|chute|balloon|airship|hab$|doped|alcantara|boat\.sail|exhaust_wrap/, 'cloth'], [/paper|kraft|papyrus|washi|parchment|newspaper|air_filter/, 'paper'],
    [/^ground\.(sand|dunes|wet_beach|desert|coral_sand|salt|shells|ash|sawdust)|^ground\.moon|^ground\.mars/, 'sand'], [/gravel|pebbles|crushed|^pave\.(cobble|fan|flag|patio)|stones/, 'stone'], [/pea_gravel|ground\.gravel|crushed_stone/, 'gravel'], [/^ground\.(mossy_cliff|sandstone|asteroid|coral_reef)/, 'stone'], [/^plant|^ground\.(grass|moss|frosted|green)/, 'plant'],
    [/^ice\.snow|sastrugi|melting|ski_tracks/, 'snow'], [/^ice/, 'ice'], [/roof\.green/, 'plant'], [/^organic\.(bone|horn|ivory|antler|shell|eggshell)/, 'porcelain'], [/^fx|force_field|glow$|plasma|embers|hologram|neon|ghost/, 'energy'], [/^gem|obsidian|geode|crystal/, 'gem'], [/^stone\.stucco|venetian_plaster/, 'plaster'], [/^wall\.(stone|ashlar|flint)|basalt_cliff|rock_face|cliff/, 'stone'], [/acoustic_foam/, 'foam']];
  /* walls and floors as they are built: what lies behind the face, millimetres from the face inwards, and what holds it up */
  const BACK = { brickwork: { layers: [['Brick', 102, 'brick'], ['Mortar and cavity', 50, 'mortar'], ['Concrete block', 100, 'block']], frame: null }, blockwork: { layers: [['Concrete block', 200, 'block']], frame: ['rebar', .8, [.012], 'steel'] }, cast: { layers: [['Concrete', 200, 'concrete']], frame: ['rebar', .2, [.012], 'steel'] },
    render: { layers: [['Render', 15, 'plaster'], ['Brick or block', 200, 'block']], frame: null }, studwall: { layers: [['Plasterboard', 13, 'gypsum'], ['Insulation wool', 90, 'wool']], frame: ['studs', .4, [.045, .09], 'wood'] }, tiled: { layers: [['Tile', 8, 'own'], ['Adhesive', 4, 'mortar'], ['Plasterboard', 13, 'gypsum']], frame: ['studs', .4, [.045, .09], 'wood'] },
    clad: { layers: [['Boards', 20, 'wood'], ['Sheathing', 12, 'ply'], ['Insulation wool', 90, 'wool']], frame: ['studs', .4, [.045, .14], 'wood'] }, solidwood: { layers: [['Timber', 200, 'wood']], frame: null }, masonry: { layers: [['Stone', 300, 'own'], ['Rubble and mortar', 200, 'mortar']], frame: null }, panel: { layers: [['Sheet metal', 1, 'steel'], ['Insulation wool', 60, 'wool']], frame: ['studs', .6, [.05, .1], 'steel'] },
    glazed: { layers: [['Glass', 6, 'glass']], frame: null }, boards: { layers: [['Boards', 20, 'wood'], ['Subfloor', 18, 'ply']], frame: ['studs', .4, [.045, .2], 'wood'] }, tilefloor: { layers: [['Tile', 10, 'own'], ['Bedding', 20, 'mortar'], ['Concrete slab', 150, 'concrete']], frame: ['rebar', .2, [.012], 'steel'] }, slab: { layers: [['Concrete slab', 150, 'concrete']], frame: ['rebar', .2, [.012], 'steel'] },
    soft: { layers: [['Covering', 8, 'own'], ['Underlay', 8, 'foam'], ['Subfloor', 18, 'ply']], frame: ['studs', .4, [.045, .2], 'wood'] }, tiledroof: { layers: [['Tiles', 12, 'own'], ['Roofing felt', 2, 'felt']], frame: ['rafters', .6, [.045, .15], 'wood'] }, metalroof: { layers: [['Sheet metal', 1, 'steel'], ['Roofing felt', 2, 'felt'], ['Decking', 18, 'ply']], frame: ['rafters', .6, [.045, .2], 'wood'] },
    flatroof: { layers: [['Roofing felt', 5, 'felt'], ['Insulation board', 100, 'foam'], ['Concrete slab', 150, 'concrete']], frame: ['rebar', .2, [.012], 'steel'] }, road: { layers: [['Surface', 60, 'own'], ['Crushed stone', 200, 'mortar'], ['Earth', 1000, 'earth']], frame: null } };
  /* ---------- 5: where it belongs. place(s) : indoor i, outdoor o or both : styles : the ends of the ids ---------- */
  const PLACE = `
wall:o:modern traditional industrial:stone.brick stone.brick_brown stone.brick_yellow stone.brick_white
wall:io:industrial modern rustic:stone.brick stone.brick_white wall.sooty_brick stone.blue_brick
wall floor:io:modern industrial commercial:stone.concrete
wall:o:modern industrial commercial military:wall.cmu wall.split_block stone.cracked_concrete
wall:i:commercial industrial:wall.hazard_painted
wall:o:traditional luxury medieval:wall.ashlar stone.limestone stone.sandstone wall.flint
wall:o:rustic farm medieval traditional:wall.stone wall.flint
wall:o:modern traditional desert tropical:stone.stucco_cream stone.plaster wall.render_terracotta
wall:o:traditional:wall.pebbledash
wall:o:desert rustic:stone.adobe stone.rammed_earth wall.render_terracotta
wall:o:traditional farm modern:wall.siding wall.clapboard_white wall.shakes wall.batten
wall:o:farm rustic:wall.barn_red wall.batten wood.barn wall.logs
wall:i:rustic:wall.logs wood.barn wood.pine
wall window:o:modern commercial:wall.curtain
wall:o:commercial:wall.facade
wall:io:industrial military:wall.container metal.corrugated_red metal.galvanized roof.rusty_tin metal.rust
wall:o:modern industrial:metal.corten metal.honeycomb_panel plastic.fibreglass
wall:io:scifi:special.scifi special.scifi_white space.starship_hull space.isogrid space.running_lights space.fusion_wall
wall:o:military:tank.olive tank.sand mil.sandbag mil.hull_green mil.panel mil.stealth mil.submarine camo.woodland camo.desert
wall:i:modern traditional commercial:stone.plaster paint.wall stone.drywall
wall:i:luxury:stone.venetian_plaster stone.marble stone.travertine interior.walnut_panel interior.wallpaper_damask fabric.brocade stone.onyx stone.marble_green stone.marble_black paint.gold_leaf stone.mosaic_gold
wall:i:traditional:interior.wallpaper_damask interior.wallpaper_stripe interior.tongue_groove interior.wallpaper_dots
wall:i:modern commercial:wall.subway stone.ceramic_tile stone.zellige interior.penny_tile wall.glass_block
wall floor:io:tropical modern:stone.mosaic
wall:i:tropical desert:stone.zellige stone.mosaic_warm wood.bamboo stone.tile_terracotta
wall:i:commercial:wall.acoustic_foam paint.chalkboard paint.whiteboard interior.cork_board
wall:i:play:paint.chalkboard interior.wallpaper_dots prop.stained_glass
wall window:io:medieval luxury:prop.stained_glass
wall:i:industrial:wall.plaster_peel wall.insulation wall.foil_board wood.osb wood.plywood metal.riveted metal.boiler_plate
wall floor:i:industrial:metal.welded
floor:i:traditional modern luxury:wood.oak wood.oak_parquet wood.walnut wood.maple interior.laminate_floor wood.grey_boards
floor:i:rustic farm:wood.pine wood.barn wood.grey_boards pave.flagstone
floor:io:modern:stone.tile_slate stone.polished_concrete interior.stained_concrete stone.terrazzo
floor:i:commercial:stone.terrazzo stone.terrazzo_pink interior.linoleum interior.checker_vinyl fabric.carpet_tiles rubber.flooring rubber.ribbed_mat stone.polished_concrete stone.ceramic_tile fabric.striped_carpet
floor:i:luxury:stone.marble stone.marble_black stone.marble_rose stone.travertine stone.granite stone.granite_black wood.walnut fabric.persian_rug stone.tile_checker stone.mosaic_warm
floor:i:traditional modern:fabric.carpet stone.tile_checker interior.penny_tile
floor:io:desert tropical traditional:stone.tile_terracotta pave.terracotta_hex stone.mosaic_warm
floor:i:play:road.playground prop.yoga_mat fabric.carpet interior.checker_vinyl
floor:io:industrial military:metal.diamond_plate metal.grating special.hazard tank.antislip metal.welded
floor:io:scifi:special.scifi metal.grating special.scifi_white fx.holo_grid
floor:i:medieval:pave.flagstone stone.tile_slate wood.barn
floor:o:modern tropical:wood.teak_decking wood.decking_grey pave.patio pave.hex
floor ground:o:traditional rustic:pave.brick_pavers pave.basket pave.flagstone pave.patio wood.decking_grey
floor ground:o:modern commercial:pave.slabs pave.interlock pave.charcoal pave.hex road.concrete_highway pave.tactile pave.grass_pavers
ground:o:medieval traditional:pave.cobblestone pave.fan_cobble road.brick_street
ground:o:commercial modern industrial:road.asphalt_lanes road.parking stone.asphalt road.zebra road.speed_bump
ground:o:industrial:road.railway road.tram road.manhole road.drain
ground:o:rustic farm:road.gravel_road road.dirt_track road.muddy_ruts ground.gravel ground.pea_gravel ground.crushed_stone ground.ploughed plant.straw ground.footpath
ground:o:traditional modern farm:ground.grass plant.meadow plant.patchy_grass plant.mulch ground.soil ground.red_mulch plant.leaf_litter plant.tall_grass
ground:o:desert:ground.sand ground.sand_desert ground.desert_pavement ground.dunes ground.laterite
ground:o:tropical:ground.sand ground.coral_sand ground.wet_beach
ground:o:play:road.playground road.running_track road.hard_court road.clay_court plastic.turf
ground:o:military:road.runway ground.trampled ground.mud
ground:o:scifi:ground.moon ground.mars ground.asteroid
roof:o:traditional modern:roof.shingles roof.shingle_red roof.fish_slate stone.slate
roof:o:traditional desert tropical:stone.terracotta roof.pantile roof.pantile_blue
roof:o:rustic medieval tropical:roof.thatch wall.shakes stone.slate
roof:o:modern farm industrial:roof.standing_seam metal.galvanized metal.corrugated_red
roof:o:luxury traditional:roof.copper_seam metal.patina metal.lead_flashing
roof:o:industrial farm:roof.rusty_tin
roof:o:commercial modern:roof.bitumen roof.green roof.solar
roof:o:scifi:roof.solar space.solar_cells space.isogrid space.radiator_mirror
ceiling:i:modern traditional commercial luxury:stone.plaster paint.wall stone.drywall
ceiling:i:commercial:interior.ceiling_tile
ceiling:i:rustic traditional farm:interior.tongue_groove wood.pine wood.barn wood.cedar
ceiling:i:industrial:stone.concrete metal.galvanized
ceiling:i:luxury:paint.gold_leaf stone.venetian_plaster
ceiling:i:scifi:special.scifi_white space.running_lights
trim door:i:traditional modern farm:wood.painted_white wood.limed_oak wood.birch wood.ash wood.beech
trim door:io:luxury traditional:wood.mahogany wood.varnished wood.rosewood wood.redwood
trim:io:modern commercial industrial:metal.aluminium metal.stainless_satin paint.powder_coat metal.stainless paint.matte_black
trim:o:traditional luxury medieval:stone.limestone stone.sandstone wall.ashlar
trim:io:luxury:metal.brass metal.brass_brushed metal.gold stone.marble metal.bronze_oiled wood.ebony
trim:o:rustic farm:wood.barn wood.cedar wood.driftwood
trim door:io:industrial military:metal.steel metal.wrought_iron metal.steel_blasted paint.chipped_steel metal.gunmetal
trim door:io:scifi:special.scifi paint.powder_coat space.steel_tank metal.anodized special.led
trim door:o:rustic farm traditional:paint.peeling_wood paint.enamel
trim:o:desert:stone.sandstone wood.driftwood
trim:i:play:plastic.toy_brick plastic.abs plastic.hdpe
structure:io:industrial modern:metal.steel metal.mill_scale paint.primer metal.riveted stone.concrete metal.rust
structure:io:rustic farm medieval:wood.barn wood.driftwood wood.cedar wall.logs
window:io:modern traditional commercial luxury:glass.window glass.tinted
window:i:traditional commercial:glass.frosted wall.glass_block interior.venetian_blind
furniture:i:modern traditional:wood.birch wood.ash wood.beech wood.maple fabric.wool fabric.linen fabric.cotton fabric.tweed plastic.abs plastic.pp metal.chrome
furniture:i:luxury:wood.mahogany wood.rosewood wood.ebony wood.zebrawood wood.burl fabric.velvet fabric.silk fabric.quilted fabric.quilted_leather fabric.leather stone.marble gem.malachite paint.piano special.urushi metal.gold
furniture:i:traditional rustic:fabric.leather fabric.leather_tan fabric.tartan fabric.gingham fabric.corduroy wood.pine wood.spalted_maple fabric.quilt_navy fabric.towel fabric.shearling wood.wicker
furniture:i:modern commercial:interior.laminate stone.quartz fabric.leather_black fabric.houndstooth wood.plywood wood.mdf plastic.acrylic glass.tinted metal.stainless train.moquette
furniture:io:industrial:metal.steel wood.bookcase metal.perforated metal.wrought_iron mil.crate
furniture:o:tropical farm:wood.wicker wood.white_wicker wood.bamboo fabric.canvas wood.redwood
furniture:i:play:plastic.toy_brick plastic.pu_foam fabric.fleece fabric.baize prop.beach_ball
furniture:i:scifi:plastic.carbon special.scifi_white plastic.polycarbonate special.led space.cryo_pod
furniture:o:military:mil.crate mil.webbing fabric.camo fabric.canvas`;
  /* ---------- 6: sets that look good together ---------- */
  const SET = {
    'Brick town house': ['traditional', { wall: 'stone.brick', wall2: 'stone.limestone', roof: 'stone.slate', trim: 'wood.painted_white', door: 'paint.enamel', floor: 'wood.oak', inside: 'stone.plaster', tiles: 'stone.tile_checker', path: 'pave.brick_pavers' }],
    'White farmhouse': ['farm', { wall: 'wall.clapboard_white', wall2: 'wall.batten', roof: 'roof.standing_seam', trim: 'wood.painted_white', door: 'wood.barn', floor: 'wood.pine', inside: 'interior.tongue_groove', tiles: 'wall.subway', path: 'ground.pea_gravel' }],
    'Red barn': ['farm', { wall: 'wall.barn_red', wall2: 'wall.stone', roof: 'metal.galvanized', trim: 'wood.painted_white', door: 'wood.barn', floor: 'stone.concrete', inside: 'wood.barn', path: 'road.dirt_track' }],
    'Log cabin': ['rustic', { wall: 'wall.logs', wall2: 'wall.stone', roof: 'wall.shakes', trim: 'wood.cedar', door: 'wood.barn', floor: 'wood.pine', inside: 'wood.pine', tiles: 'pave.flagstone', path: 'ground.gravel' }],
    'Stone cottage': ['rustic', { wall: 'wall.stone', wall2: 'stone.plaster', roof: 'roof.thatch', trim: 'wood.driftwood', door: 'paint.peeling_wood', floor: 'pave.flagstone', inside: 'stone.plaster', tiles: 'stone.tile_terracotta', path: 'pave.cobblestone' }],
    'Mediterranean villa': ['desert', { wall: 'stone.stucco_cream', wall2: 'wall.render_terracotta', roof: 'roof.pantile', trim: 'stone.sandstone', door: 'wood.varnished', floor: 'stone.tile_terracotta', inside: 'stone.venetian_plaster', tiles: 'stone.zellige', path: 'pave.terracotta_hex' }],
    'Desert adobe': ['desert', { wall: 'stone.adobe', wall2: 'stone.rammed_earth', roof: 'roof.bitumen', trim: 'wood.driftwood', door: 'wood.driftwood', floor: 'stone.tile_terracotta', inside: 'stone.plaster', tiles: 'stone.mosaic_warm', path: 'ground.desert_pavement' }],
    'Modern white house': ['modern', { wall: 'stone.plaster', wall2: 'wood.cedar', roof: 'roof.bitumen', trim: 'metal.aluminium', door: 'wood.varnished', floor: 'stone.polished_concrete', inside: 'paint.wall', tiles: 'stone.tile_slate', path: 'pave.slabs' }],
    'Concrete and wood': ['modern', { wall: 'stone.concrete', wall2: 'wall.batten', roof: 'roof.green', trim: 'paint.matte_black', door: 'wood.cedar', floor: 'wood.oak_parquet', inside: 'stone.concrete', tiles: 'stone.terrazzo', path: 'pave.charcoal' }],
    'Rusted steel studio': ['modern', { wall: 'metal.corten', wall2: 'stone.concrete', roof: 'roof.standing_seam', trim: 'paint.matte_black', door: 'metal.steel', floor: 'interior.stained_concrete', inside: 'wood.plywood', tiles: 'wall.subway', path: 'ground.crushed_stone' }],
    'Glass office': ['commercial', { wall: 'wall.curtain', wall2: 'metal.aluminium', roof: 'roof.bitumen', trim: 'metal.stainless_satin', door: 'glass.window', floor: 'fabric.carpet_tiles', inside: 'paint.wall', ceiling: 'interior.ceiling_tile', tiles: 'stone.granite', path: 'pave.slabs' }],
    'School': ['commercial', { wall: 'stone.brick_yellow', wall2: 'stone.concrete', roof: 'roof.bitumen', trim: 'paint.powder_coat', door: 'wood.birch', floor: 'interior.linoleum', inside: 'wall.hazard_painted', ceiling: 'interior.ceiling_tile', tiles: 'interior.penny_tile', path: 'pave.interlock' }],
    'Shop and mall': ['commercial', { wall: 'stone.travertine', wall2: 'wall.curtain', roof: 'roof.bitumen', trim: 'metal.stainless', door: 'glass.window', floor: 'stone.terrazzo', inside: 'paint.wall', ceiling: 'stone.drywall', tiles: 'stone.ceramic_tile', path: 'pave.charcoal' }],
    'Brick factory': ['industrial', { wall: 'wall.sooty_brick', wall2: 'metal.riveted', roof: 'roof.rusty_tin', trim: 'metal.wrought_iron', door: 'paint.chipped_steel', floor: 'stone.concrete', inside: 'stone.brick_white', ceiling: 'metal.galvanized', tiles: 'metal.diamond_plate', path: 'road.brick_street' }],
    'Metal warehouse': ['industrial', { wall: 'metal.galvanized', wall2: 'wall.cmu', roof: 'roof.standing_seam', trim: 'metal.steel', door: 'paint.powder_coat', floor: 'stone.polished_concrete', inside: 'wall.foil_board', tiles: 'special.hazard', path: 'stone.asphalt' }],
    'Loft': ['industrial', { wall: 'stone.brick', wall2: 'metal.steel', roof: 'roof.bitumen', trim: 'paint.matte_black', door: 'metal.steel', floor: 'wood.grey_boards', inside: 'stone.brick_white', ceiling: 'stone.concrete', tiles: 'wall.subway', path: 'pave.slabs' }],
    'Marble bank': ['luxury', { wall: 'wall.ashlar', wall2: 'stone.marble', roof: 'roof.copper_seam', trim: 'metal.brass', door: 'metal.bronze_oiled', floor: 'stone.marble', inside: 'stone.marble', ceiling: 'stone.venetian_plaster', tiles: 'stone.marble_black', path: 'pave.fan_cobble' }],
    'Grand hotel': ['luxury', { wall: 'stone.limestone', wall2: 'stone.marble_rose', roof: 'roof.copper_seam', trim: 'metal.brass_brushed', door: 'wood.mahogany', floor: 'wood.walnut', inside: 'interior.wallpaper_damask', ceiling: 'paint.gold_leaf', tiles: 'stone.marble_green', path: 'pave.charcoal' }],
    'Victorian': ['traditional', { wall: 'stone.brick_brown', wall2: 'wall.siding', roof: 'roof.fish_slate', trim: 'wood.painted_white', door: 'paint.enamel', floor: 'wood.walnut', inside: 'interior.wallpaper_stripe', tiles: 'interior.penny_tile', path: 'pave.basket' }],
    'Castle': ['medieval', { wall: 'wall.ashlar', wall2: 'wall.flint', roof: 'stone.slate', trim: 'metal.wrought_iron', door: 'wood.barn', floor: 'pave.flagstone', inside: 'wall.stone', ceiling: 'wood.barn', path: 'pave.cobblestone' }],
    'Beach house': ['tropical', { wall: 'wall.shakes', wall2: 'wall.clapboard_white', roof: 'roof.standing_seam', trim: 'wood.painted_white', door: 'paint.peeling_wood', floor: 'wood.grey_boards', inside: 'interior.tongue_groove', tiles: 'stone.mosaic', path: 'wood.decking_grey' }],
    'Tropical resort': ['tropical', { wall: 'stone.stucco_cream', wall2: 'wood.bamboo', roof: 'roof.thatch', trim: 'wood.redwood', door: 'wood.redwood', floor: 'wood.teak_decking', inside: 'stone.plaster', tiles: 'stone.mosaic', path: 'ground.coral_sand' }],
    'Bunker': ['military', { wall: 'stone.cracked_concrete', wall2: 'mil.sandbag', roof: 'stone.concrete', trim: 'metal.steel_blasted', door: 'mil.hull_green', floor: 'stone.concrete', inside: 'wall.cmu', tiles: 'metal.diamond_plate', path: 'ground.trampled' }],
    'Space station': ['scifi', { wall: 'special.scifi_white', wall2: 'space.isogrid', roof: 'space.solar_cells', trim: 'metal.anodized', door: 'special.scifi', floor: 'metal.grating', inside: 'special.scifi_white', ceiling: 'space.running_lights', tiles: 'rubber.flooring', path: 'ground.moon' }],
    'Playground and nursery': ['play', { wall: 'stone.brick_yellow', wall2: 'paint.powder_coat', roof: 'roof.shingle_red', trim: 'plastic.toy_brick', door: 'plastic.abs', floor: 'interior.checker_vinyl', inside: 'interior.wallpaper_dots', tiles: 'interior.penny_tile', path: 'road.playground' }]
  };
  /* the library's texture for these is a whole cliff or a heavy stucco: on a building the plain drawn one is right (bake with source 'texture' for the other) */
  const DRAWN = new Set(['stone.limestone', 'stone.sandstone', 'stone.plaster', 'stone.basalt', 'metal.iron_cast']);
  /* which way the boards run on the tile: x across it, y up it */
  const GRAIN = { floorboards: () => 'x', siding: p => p.style === 'clap' ? 'x' : 'y', logs: () => 'x' };
  const L = PE_MATLIB, memo = new Map(), where = new Map();
  let sets = null;
  const ptgDef = id => {
    if (typeof PTG !== 'undefined')
      return PTG.defaults(id);
    ptgDef.lib = ptgDef.lib || (typeof PTG_MAKE !== 'undefined' ? PTG_ALL.make({}, () => { }) : { defaults: () => ({}) });
    return ptgDef.lib.defaults(id);
  };
  const patternSize = m => {
    if (m.unit)
      return { units: m.unit[1], meters: m.unit[0].map((v, i) => +(v * m.unit[1][i]).toFixed(4)), depth: +(m.unit[2] * m.bump / 1000).toFixed(6) };
    const p = m.pattern || 'none', S = SIZE[m.id], q = S || PAT[p + (m.variant || 0)] || PAT[p] || PAT.none, k = S || p === 'none' ? 1 : 1 / Math.max(.2, m.scale || 1);
    return { units: q[1], meters: q[0].map((v, i) => +(v * k * q[1][i]).toFixed(4)), depth: +(q[2] * (S ? 1 : Math.min(2, k)) * (m.bump || 0) / 1000).toFixed(6) };
  };
  const kindOf = m => {
    if (byName.has(m.id))
      return byName.get(m.id);
    for (const [r, k] of RULE)
      if (r.test(m.id))
        return k;
    return GROUP[m.group] || 'stone';
  };
  const backOf = (m, k, pl) => {
    const w = pl.includes('wall'), f = pl.includes('floor'), id = m.id;
    if (pl.includes('roof'))
      return /bitumen|green|solar/.test(id) ? 'flatroof' : k === 'sheet' || k === 'metal' ? 'metalroof' : 'tiledroof';
    if (/^road|^pave/.test(id) || (pl.includes('ground') && k === 'asphalt'))
      return 'road';
    if (w && k === 'brick')
      return 'brickwork';
    if (k === 'block')
      return 'blockwork';
    if (/logs/.test(id))
      return 'solidwood';
    if (w && k === 'glass')
      return 'glazed';
    if (w && !f && k === 'concrete')
      return 'cast';
    if (w && (k === 'stone' || k === 'softstone'))
      return 'masonry';
    if (/stucco|render|pebbledash/.test(id))
      return 'render';
    if (w && (k === 'plaster' || k === 'drywall' || k === 'board'))
      return 'studwall';
    if (w && (k === 'tile' || k === 'porcelain' || k === 'marble'))
      return 'tiled';
    if (w && (k === 'wood' || k === 'darkwood' || k === 'ply'))
      return 'clad';
    if (w && (k === 'sheet' || k === 'metal'))
      return 'panel';
    if (f)
      return /wood|darkwood|ply|board/.test(k) ? 'boards' : /cloth|softplastic|rubber/.test(k) ? 'soft' : k === 'concrete' ? 'slab' : k === 'sheet' ? '' : 'tilefloor';
    return '';
  };
  const parse = () => {
    for (const row of PLACE.trim().split('\n')) {
      const [p, w, s, ids] = row.split(':');
      for (const id of ids.split(' ')) {
        const real = L.index(id) >= 0;
        if (!real)
          continue;
        const o = where.get(id) || { places: new Set(), where: new Set(), styles: new Set() };
        p.split(' ').forEach(x => o.places.add(x));
        if (w.includes('i'))
          o.where.add('indoor');
        if (w.includes('o'))
          o.where.add('outdoor');
        s.split(' ').forEach(x => o.styles.add(x));
        where.set(id, o);
      }
    }
    sets = Object.entries(SET).map(([name, [style, S]]) => ({ name, style, ...S }));
  };
  const get = id => {
    const m = L.get(id);
    if (!m)
      return null;
    if (memo.has(m.id))
      return memo.get(m.id);
    if (!sets)
      parse();
    const W = where.get(m.id), places = W ? [...W.places] : [], k = kindOf(m), K = KIND[k], own = c => c === 'own' ? m.color : c;
    let real = patternSize(m);
    let grain = /wood|ply|board/.test(k) ? 'y' : '';
    if (m.ptg && PTG_REAL[m.ptg] && !DRAWN.has(m.id)) {
      grain = GRAIN[m.ptg] ? GRAIN[m.ptg]({ ...ptgDef(m.ptg), ...(m.ptgP || {}) }) : grain;
      const [f, mm] = PTG_REAL[m.ptg], w = typeof f === 'function' ? f({ ...ptgDef(m.ptg), ...(m.ptgP || {}) }) : f;
      real = { units: null, meters: [+(w || 1).toFixed(4), +(w || 1).toFixed(4)], depth: mm / 1000 };
    }
    const b = BACK[backOf(m, k, places)], core = K[0], one = c => c === 'own' ? core : c;
    const r = { id: m.id, name: m.name, kind: k, real, grain, drawn: DRAWN.has(m.id), inside: { core, name: IN[core][0], color: own(IN[core][1]), layers: b ? b.layers.map(([n, mm, c]) => ({ name: n, mm, core: one(c) })) : [], frame: b && b.frame ? { kind: b.frame[0], every: b.frame[1], size: b.frame[2], core: b.frame[3] } : null },
      breaks: { style: K[1], strength: K[2], chunk: [K[3], K[4]], sharp: K[5], dust: own(K[6]), dustAmount: K[7], sparks: K[8], bits: K[9] }, places, where: W ? [...W.where] : [], styles: W ? [...W.styles] : [], sets: sets.filter(s => Object.values(s).includes(m.id)).map(s => s.name) };
    memo.set(m.id, r);
    return r;
  };
  /* a broken face as a material record: the core's own look, in this material's colour where the core is the same stuff. core: another one, by name */
  const insideRecord = (id, core) => {
    if (id.startsWith('inside.')) {
      core = id.slice(7);
      id = 'stone.brick';
    }
    const m = core && !L.get(id) ? null : { ...L.get(id), ...(core ? { color: '#9b9b98' } : {}) }, I = get(id), c = core || I.inside.core, [name, col, o, unit] = IN[c], shade = (h, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
    return { ...L.defaults, ...C, ...o, id: core ? 'inside.' + c : m.id + '/inside', name: core ? name : m.name + ': ' + name.toLowerCase(), group: 'Inside', color: col === 'own' ? m.color : col, color2: o.color2 === 'own' ? shade(m.color, .72) : o.color2, unit };
  };
  return { STYLES, KINDS: Object.keys(KIND), PLACES: ['floor', 'wall', 'ceiling', 'roof', 'trim', 'door', 'window', 'furniture', 'structure', 'ground'], get, insideRecord, patternSize,
    get sets() {
      if (!sets)
        parse();
      return sets;
    },
    set(name) {
      return this.sets.find(s => s.name === name) || null;
    },
    setsFor(q = {}) {
      return this.sets.filter(s => !q.style || s.style === q.style);
    },
    insides: Object.fromEntries(Object.entries(IN).map(([k, v]) => [k, { name: v[0], color: v[1], ...v[2], unit: v[3] }])),
    find(q = {}) {
      if (!sets)
        parse();
      return L.list.map(m => m.id).filter(id => {
        const I = get(id);
        return (!q.place || I.places.includes(q.place)) && (!q.where || I.where.includes(q.where)) && (!q.style || I.styles.includes(q.style)) && (!q.kind || I.kind === q.kind) && (!q.tileable || L.get(id).trans < .5);
      });
    },
    /* for the checks: names in the tables that the library does not have */
    problems() {
      const bad = [], known = id => L.index(id) >= 0;
      for (const row of PLACE.trim().split('\n'))
        row.split(':')[3].split(' ').forEach(id => known(id) || bad.push('place: ' + id));
      for (const [n, [st, S]] of Object.entries(SET)) {
        if (!STYLES.includes(st))
          bad.push('style: ' + st);
        for (const [k, id] of Object.entries(S))
          known(id) ? get(id).places.length || bad.push('set ' + n + ': ' + id + ' has no place') : bad.push('set ' + n + ', ' + k + ': ' + id);
      }
      Object.keys(SIZE).forEach(id => known(id) || bad.push('size: ' + id));
      L.list.forEach(m => m.ptg && !PTG_REAL[m.ptg] && bad.push('no size for texture ' + m.ptg));
      return bad;
    } };
})();
