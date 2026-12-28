# Material Manager (v207 work, 25 Dec 2026)

A fourth mode in FX Lab, beside Effects, Game Engine and WebGPU Engine: one shape, one material, a room to reflect, and a library of 100 known materials. Built on the page's own WebGL2 helpers; the WebGPU port is not started.

## What was asked, and what was built

| Asked | Built |
|---|---|
| Another button where Effects, Game Engine and the rest are | **Material Manager** in the mode switch (`#material_manager`). On a narrow screen the button is scrolled into view on entering. |
| A simple shape tool: sphere, torus, square, pyramid, plane | `PE_SHAPES` (`engine/material_manager/pe_shapes.js`): the five shapes with normals, texture coordinates and tangents, three detail levels, all sitting on the floor and about the same size. The square is a cube with slightly rounded edges. |
| Look at all the effects and the engine; find all the shaders for materials | `tools/mm_shader_scan.cjs` parses every source, reads every piece of shader text (2,088) and lists the ones that shade a surface (285: 98 engine, 85 effects, 102 in the ported demo sets). The list is `docs/materials/shader-inventory.md` and the **Shaders found** button. |
| A library of 100 known materials, the most common first | `PE_MATLIB` (`engine/assets/pe_matlib_shared.js`): 100 materials in 10 groups, each with its look and its feel. `docs/materials/material-library.md` lists them. |

## What a material holds

Colour, metal, roughness, index of refraction, clear coat, cloth sheen, brushed highlight, thin film, light under the surface, see-through with tint depth and colour split, glow, a surface pattern with a second colour, the matching Parallax Texture Generator texture (31 of the 100), and density, friction, bounce and hit class. Density, index of refraction and the metals' reflectances are typical published values. Friction and bounce are typical game values, in the form the Roll Pit physics core reads.

## The shader and the rooms

- One shader for all 100 (`pe_mat_glsl_shared.js`): GGX reflection, clear coat, sheen, thin film, subsurface light using the shape's real thickness, refraction through the front and the back surface with Beer–Lambert tint, glow, and 21 surface patterns (wood rings, brick, marble veins, weave, flakes, cracks and so on) worked out in the shader.
- Or baked maps: colour, normal, occlusion, roughness and height from the Parallax Texture Generator library, drawn with parallax. Baked on a worker thread, with a main-thread option that gives the same maps.
- Five rooms (`mm_env.js`): studio soft boxes, outdoor sun, overcast, sunset, night neon. Each is drawn into a cube map and blurred once per roughness step on the GPU. One key light with a soft shadow; a floor.

## In the mode

Library browser with a rendered ball of each material; Previous and Next through one group or all; every number is a slider; **Save as mine** keeps a changed material in the browser; **Material JSON** shows it in the library's form and the engine's form; ten presets; drag to orbit, pinch or scroll to zoom. It is an ordinary FX Lab effect, so Preset JSON, embed links, Screen FX underlay and the shared post chain work.

## In the engine

`engine/assets/pe_matlib.js` (`MatLib`, key `matLib`) gives the material manager (`MatMgr`) the 100 by id, so `GE.addObject({material:'metal.gold'})` works. The ids carry their group in front (`metal.`, `wood.`, `stone.`), so none collides with the names the manager already had. Nothing looks different until a material is used: today's look is unchanged.

## Files

New: `src/engine/material_manager/` (`material_manager.js`, `pe_shapes.js`, `pe_mat_glsl_shared.js`, `mm_env.js`, `mm_shader_catalog.js` generated), `src/engine/assets/pe_matlib_shared.js`, `src/engine/assets/pe_matlib.js`, `src/tools/mm_shader_scan.cjs` (the shader list), `src/tools/mm_library_doc.cjs` (the library page, and a check of the table), `src/tools/mm_standalone.py` (the mode as one page of its own, 213 KB, for previews), `src/tools/smoke/matLib.js`, `docs/materials/` (the two lists and a picture of all 100).

Hooks in shared files: `src/index.html` only (the effect list and the mode switch: 7 small edits on 6 lines). `src/engine/manifest.json` is left alone: the build adds the seven new engine files by itself.

## Checked

- Build: `python3 -I tools/build.py`, `node --check split/fxlab-engine.js` and `split/fxlab-lib.js`. The engine build with the new files taken out is byte for byte the published engine; the library and WebGPU files are unchanged.
- Headless Chrome (SwiftShader): the mode opens with no shader or page errors; all 100 materials rendered and looked at on a sphere; all five shapes; all five rooms; a baked brick wall on a cube (512 px, 1.2 s on a worker); phone size (390 by 800) with the panel open and closed.
- The whole interface walked through by script: mode buttons, presets, Next and Previous in a group, the panel's material list, Save as mine, Material JSON, Shaders found, Randomize, Reset, drag and wheel, leaving to an effect and coming back, Material Manager as a Screen FX underlay, a reload keeping a changed material. No page errors.
- Game Engine, 40 s at 480 by 360: `errors recorded: 0`; `MatLib` reports 100 materials given to the material manager (127 named materials in all).
- `tools/pe_interfaces.cjs`: the new system adds no reaches (the count it prints, 1 engine reach by `water`, is the same on the untouched repo). `tools/smoke_one.cjs matLib`: PASS. `tools/pe_reload_check.cjs matLib matMgr`: both reload cleanly.
- Not run: the full `build_one.cjs --test` over every system, `pe_check` with its day and night comparison, and a real phone.

## Left

- Not released and not pushed: the root build and the live site are as before.
- The engine's objects take colour, roughness, metal, mirror and glow from a library material. The rest (coat, sheen, see-through, patterns) is carried in `params` but no engine shader reads it yet.
- The surface effects found by the scan (shields, dissolve, hologram and the rest) are listed, not shown on the shapes.
- No rename for a saved material; no export of My materials to a file.
- The generated code map (`ENGINE_INDEX.md`, folder READMEs, `INTERFACES.md`) is left for the release to refresh.
- WebGPU: nothing here is WebGPU only. The mode and its shader are WebGL2 and would need a port.

## v208: no seams, and the Parallax Texture Generator's relief (25 Dec 2026)

Asked: the textures must tile (a seam showed on the sphere); pull the Parallax Texture Generator if its logic was not already here; use it for close-up parallax detail, since it makes seamless textures.

What was there and what was pulled. The tool's material library (`src/lib.js` in `dstewart3919/parallax-texture-generator`) was already in FX Lab as `PTG_MAKE` in `new_effects65.js`: the two are the same text. What FX Lab did not have was the tool's viewer (`src/main.js`): its parallax occlusion mapping shader, how it lays tiles on round shapes, and how it runs the library on a pool of workers. That is what was ported.

Why there was a seam. Three causes, all in the Material Manager's own shader, none in the tool's textures: the brushed pattern (on the first material) used noise that does not repeat, so its two ends did not match where the sphere's texture coordinates meet; the flat patterns and baked tiles could repeat a fractional number of times round the shape; and the mottling inside the brick pattern was not periodic either.

What changed.

- **Whole repeats.** `PE_SHAPES` now says how big each shape is in metres along u and v and where it meets itself (`size`, `wrap`); `PE_SHAPES.repeats` turns a tile size into a whole number of repeats there, and keeps tiles square on the sphere. The five flat patterns (brushed, brick, tiles, weave, carbon) are built from periodic noise and wrap their cell numbers at the repeat count. The sixteen solid patterns never had a seam.
- **From three sides.** A second way to lay a texture: projected along the shape's x, y and z, each the right way round, blended only in a narrow band. No seam and no pinching at a sphere's poles. Used unasked on the sphere for textures without a direction or grid (17 of them: asphalt, gravel, granite, marble, soil, grass, snow, leather and so on); textures with courses, boards or ripples keep texture coordinates. Setting **Texture: laid on the shape** (Auto, whole repeats, three sides, and the old "any repeat", which can show a seam).
- **The tool's parallax.** `PE_MAT_GLSL.pom` is the tool's shader with this shader's names: offset, steep, occlusion (default) and relief walks, 8 to 48 steps by viewing angle, self-shadowing with a softness, relief fading out by mip level, puddles in the low parts and rain wetness. Settings for each, with the tool's defaults. Depth and tile size come from each texture's own `look`, as in the tool.
- **The tool's bake.** Workers run the library and are spoken to in its own messages (`gen` in row bands on up to four threads, then `post` for occlusion, normals and the height levels on one). Heights are stretched to the full range as the tool does. The height map is now a half-float texture with the library's own mip levels (8 bits showed as steps close up). The main-thread option runs the same code through a stand-in port.
- **Close up.** The camera can come to about 30 cm from the surface (each shape has a `near`). Texture size Auto bakes 512 px first and 1024 px once a texel would cover more than about a pixel and a half; 2048 px can be chosen. A fine grain fades in at close range on rough surfaces.
- **More matches, with the texture's own settings.** A library material can carry `ptgP` (which brick, which wood, plain asphalt from the black-ice texture with no ice), `ptgIso`, `ptgAuto`, `ptgMetal` and `ptgTint`. 37 materials have a texture, 35 are shown without asking (cast iron's manhole cover and lake ice are there on request). **Surface from** is now Auto: the texture where there is a match, the shader pattern otherwise.

Differences from the tool, on purpose: the height stretch is capped at 8 times, so a polished slab (marble, granite, terrazzo) stays nearly flat instead of becoming deep relief; puddles start at 0 (a ball does not hold water); occlusion and crevice shading are weaker on materials that let light under the surface (snow).

Defaults that change today's look: 35 materials now show a baked texture instead of their shader pattern (Surface from: Shader pattern gives the old look); flat patterns repeat a whole number of times on the sphere and torus (the same counts as before at pattern size 1); the brushed and brick patterns' fine noise is a different, periodic one; settings `texMode`, `texRes` and `texTile` are replaced by `texFrom`, `texSize` and `tile` (a tile size in metres), so a saved panel picks up the new defaults.

Checked (headless Chrome, SwiftShader): no shader or page errors; brushed steel, brick, tiles, weave and carbon looked at from the side where the texture coordinates meet, and from above; baked brick from the seam side; gravel and marble at the corner where three lays blend; close-ups of asphalt, brick and gravel at 1024 px; puddles and rain; lava's glow; all five shapes; every parallax method, the three step counts, self-shadow on and off; all 100 materials rendered again (36 bakes, no errors) and the picture in `docs/materials/` remade. Worker and main-thread bakes compared value for value on four textures, with one worker and with four in bands: colour, roughness, occlusion, normals and all height levels identical. The interface walk-through, the Game Engine 40 s run (`errors recorded: 0`), `pe_interfaces.cjs`, `smoke_one.cjs matLib` and `pe_reload_check.cjs matLib matMgr` pass as before. `tools/mm_library_doc.cjs` now also checks every `ptgP` against the texture's own settings. The standalone page with the texture library is 407 KB.

Not checked: a real phone or GPU (frame rate with 48-step parallax and self-shadow on a phone is the open question; Parallax steps: Low and Relief shadows itself: off are the levers), and more than two CPU cores (bakes here ran on one worker; the four-band path was run by pretending to have five cores).

Left: the library browser's small pictures still show the shader pattern, not the baked texture. A texture's own sliders (bricks per row, wear, moss) are not in the panel; only the settings in `ptgP` are used. Three-sided lay costs up to three parallax walks in the blend bands. WebGPU: nothing here is WebGPU only.

The shader list now reads 286 of 2,089 shader texts (the parallax block is one more).

## v209: 300 materials (25 Dec 2026)

Asked: get the library to 300, after the count of what a complete library would still need.

What the 200 new ones are.

- **Every texture of the Parallax Texture Generator now has a material.** 83 of its 115 textures had none; each has one now (roads, paving, walls and roofs, metal plates, fields, grass, beach, snow, ice, wetland, forest floor, rock, cloth, scales and so on).
- **37 more are the same textures with other settings**, where that makes a different material: yellow, white and brown brick; black, green and rose marble; pink and black granite; onyx and agate; slate, terracotta and checker tiles; desert and black sand; teak decking; birch and pine bark; black and tan leather; gingham and tweed; a painted corrugated sheet; chipped and peeling paint; Mars; flowing lava.
- **80 are everyday materials with no texture in the generator**, drawn by the shader's patterns: zinc, pewter, tungsten, wrought iron, weathering steel, gunmetal, rose gold, foil, hammered copper, Damascus steel; polished concrete, quartz, soapstone, chalk, coal, drywall, alabaster; cedar, birch, MDF, chipboard, charred wood, driftwood, painted wood; PET, PTFE, vinyl, epoxy, fibreglass, neoprene, Bakelite; mirror, tinted and cobalt glass, lead crystal, amethyst, garnet, rose quartz, opal, turquoise, lapis; sea water, crude oil, wine, coffee, blood, ink, juice, slime; linen, satin, corduroy, knit, fur, patent leather, towel; ash, straw; ivory, horn, shell, eggshell, beeswax, leaf, cheese, bread, orange peel; enamel, powder coat, pearlescent paint, gold leaf, chalkboard, matte black, neon, glow in the dark, hologram foil, oil slick, graphite, beetle shell.

Two new groups, Roads and paving (22) and Walls and roofs (10); twelve groups in all. Numbers 1 to 100 are unchanged and still in order of how common they are; 101 to 300 are by family. 157 of the 300 have a baked texture (155 shown without asking).

Changes to the code.

- `pe_matlib_shared.js`: the 200 rows; a new field `ptgPuddle` (water standing in a texture's low parts, for ponds, wet mud and melting snow), which picking a material puts into Texture: Puddle water level.
- `material_manager.js`: the library browser's small pictures now show the baked texture where a material has one. A 128 px set is baked for each, one at a time, drawn once and freed; pictures from the shader pattern still appear at once. Counts in the labels read 300.
- `tools/mm_seam_check.cjs` (new): asks the generator for rows of every library texture at 1024 across and compares the edges that meet when the tile repeats, at two scales, against the biggest step between neighbours inside. It first tests itself on six textures with a strip cut off, which it must catch. Result: 157 textures, none with a seam; 3 reported (fan cobblestones, asphalt shingles, thatch) have a course ending exactly on the tile edge, were drawn with the join mid-picture and looked at, and are recorded in the tool with the reason. Run with `--all` it also found the one real mismatch in the generator at default settings that this library avoids: stucco's dirt streaks do not repeat top to bottom (the library sets dirt to 0).
- `tools/mm_library_doc.cjs`, `tools/smoke/matLib.js`, `pe_matlib.js`, `tools/mm_standalone.py`: 300 where they said 100.

Checked (headless Chrome, SwiftShader): all 200 new materials rendered on the sphere and looked at (120 bakes, no errors); 19 fixed after looking (grey specks where a pattern's second colour had been left at its default, hammered copper, charred wood, coffee, patent leather, matte black, diamond plate). Library browser at phone size: 22 of 22 pictures in Roads and paving drawn from baked textures. Interface walk-through: no page errors. Game Engine 40 s: `errors recorded: 0`, 300 materials given to the material manager by id (327 names in all). `pe_interfaces.cjs` reads as before, `smoke_one.cjs matLib` passes (300 materials, 12 groups), `pe_reload_check.cjs matLib matMgr` 2 of 2. The standalone page with the texture library is 453 KB (134 KB compressed) and was opened at phone size: a pond material starts with its water, the browser draws its pictures. The table check passes (300 materials, ids and names unique, every `ptgP` valid).

Not tuned by eye one at a time the way the first hundred were: the 80 pattern-only materials were each looked at once at 220 px. Known weak ones: Corduroy and Straw (the brushed pattern stands in for ribs and stalks), Linen (moiré at small sizes), Diamond plate (dark). Friction and bounce are typical game values, as before.

Pictures: `docs/materials/library-100.jpg`, `library-200.jpg`, `library-300.jpg`.

## v210: Previous and Next on the screen (25 Dec 2026)

Asked: a quick previous / next, with those controls moved onto the screen.

- A small bar on the view itself: previous, where this material is among the ones being stepped through ("2 / 300", or "2 / 22" inside a group), next. Tapping the middle opens the library. It sits centred at the bottom of the part of the view the panel leaves free, above the status line and the Tweak button, and moves up when the panel opens as a sheet on a phone.
- The two buttons are no longer in the panel's button row; stepping itself (`step`, the group setting) is unchanged. Setting View: Previous / Next on screen hides the bar (default on); it is hidden in embed view like the read-out.
- A press on the bar does not start a drag on the view behind it.

Checked with real taps (phone 390 by 800, touch) and clicks (1280 by 760): next, next, previous give Oak, then Concrete; the count follows; the orbit angle does not move; the bar clears the Tweak button and the open panel at both sizes; the middle opens the library; inside a group the count is the group's; the setting hides it; no page errors. The interface walk-through passes. The standalone page is 456 KB.

## v211: the shape on the screen too (25 Dec 2026)

Asked: move the shape selection to the top, with arrows like Previous / Next.

- A second bar at the top right of the view, on the line of the material's name: previous shape, the shape's name, next shape. It steps Sphere, Torus, Square, Pyramid, Plane and round again, exactly as picking in the panel would.
- The Shape row is hidden in the panel while the arrows show (Shape detail and Spin stay there). Setting View: Shape arrows on screen (default on) turns the arrows off and the row comes back.
- Same rule now for Previous / Next: with View: Previous / Next on screen turned off, the two buttons are back in the panel's button row, so nothing is lost either way.
- On a narrow screen the material's name keeps to the left of the arrows (it wraps to a second line if long) and the rest of the read-out starts under them. Both bars are hidden in embed view and when leaving the mode.

Checked with real taps (390 by 800) and clicks (1280 by 760), on the full page and the standalone page: five taps on next give Torus, Square, Pyramid, Plane, Sphere with the mesh changing each time; the bar does not touch the top row, the read-out text, the panel or the bottom bar, panel open or shut; both settings off hides both bars, shows the Shape row and puts Previous / Next in the panel, where Next still steps; back on reverses it; leaving the mode and embed view hide both; no page errors. Interface walk-through passes; Game Engine 40 s: errors recorded: 0. The standalone page is 460 KB.

## v212: twenty ways to go faster (25 Dec 2026)

Asked: 20 ways to improve performance with little or no loss of look, then "do all 20". All twenty are built, each a setting in the new Speed folder; with every one off the 14 test pictures are identical, pixel for pixel, to the build before. New file `src/engine/material_manager/mm_fast.js`; the shader's switches are in `pe_mat_glsl_shared.js` (`uFast`, `uFast2`).

Measured on the software renderer here (480 by 360, 14 fixed views, frames stepped by hand; no real graphics chip, so the numbers show direction, not what a phone will do):

- A frame that has to be drawn takes 28% less time over the 14 views (6% to 43% by view), all defaults on.
- A frame where nothing changed costs nothing: with Spin at 0, 240 of 242 frames in four seconds were skipped (one is drawn every two seconds as a safeguard) and the picture stayed.
- Picture against the build before, all defaults on: mean difference at most 0.53 of 255 levels in every view. Almost all of it is the relief self-shadow, whose edges come out smoother (about 2% of pixels more than 8 levels apart in the two close relief views; 0.5% or less elsewhere).

| # | What | Setting | Picture | Note |
| --- | --- | --- | --- | --- |
| 1 | Draw only when something changed | Draw only on change | same | the page's finishing step is skipped too |
| 2 | Shader per material | Shader per material | same (1 level in 1 view) | parts a material does not use are compiled out; up to 14 kept |
| 3 | Depth first | Depth first | same | the torus only: the one shape that covers itself |
| 4 | Shadow map reuse | Reuse shadow map | same | redrawn when the light, shape or its turn changes; a ball never needs it for turning |
| 5 | Shadow probes | Shadow: probes first | at most 6 levels on 0.02% of pixels | four of the twelve reads first |
| 6 | Floor shadow reads | (with 5) | same | reads outside the shadow's box were already skipped; the rest of the saving comes from 5, and from 7 hiding the floor behind the shape |
| 7 | Backdrop last | Backdrop drawn last | same | shape, floor, then backdrop |
| 8 | Lighter colour buffer | Lighter colour buffer, **off** | nearly every pixel 1 level off, up to 5 | no gain could be measured here; left off |
| 9 | Noise by pixel size | Noise by size on screen | same in the test views | only acts when a pattern's fine layers are smaller than a pixel |
| 10 | Fewer pixels while dragging | Size while dragging (75%) | softer only during a drag | Full turns it off |
| 11 | Cone map | Relief: cone map, **off** | same | measured: it saves no relief steps (the search already takes 2 to 8 a pixel, not the 48 I assumed), so it is off and not baked unless turned on |
| 12 | Relief self-shadow | Relief shadow: faster | smoother shadow edges, see above | 5 to 12 reads of wider levels in place of up to 32 |
| 13 | Packed maps | Packed maps | same | roughness rides with the colour, occlusion with the normal |
| 14 | Relief steps by size | Relief steps by size | at most 0.04% of pixels over 8 levels | steps a pixel: gravel 6.5 to 3.5, floorboards 2.0 to 1.3, cobbles on the torus 8.5 to 7.1 |
| 15 | Keep baked textures | Keep baked textures | same | 512 px: 0.16 s from storage against 0.70 s baked; 1024 px: 0.31 s against 2.1 s; 160 MB at most, oldest dropped |
| 16 | Keep library pictures, make those in view | Keep library pictures | same | 24 of 300 made on opening; all 24 there at once after a reload |
| 17 | Pause behind the library | Pause behind library | the shape stops turning while the library is open | small pictures are made twice as fast |
| 18 | Big textures bit by bit | Big textures bit by bit | same | 1024 px and up: one texture a frame; the packing moved to the worker |
| 19 | Shaders in the background | Shaders in background | same | where the browser has parallel compiling; otherwise as before |
| 20 | Reuse per-frame work | Reuse per-frame work | same | camera, light, material numbers and layout are worked out on change only |

The worker and the main thread give the same bytes for the last step of a bake (colour, normal, occlusion and cone map compared by checksum).

Checked: every setting off against the build before (14 views, identical); each setting on alone (5 views); all defaults on (14 views); still frames, dragging, the library, reload, worker against main thread, on the full page and the standalone page; on-screen controls at phone and desktop size; interface walk-through; Game Engine 40 s: errors recorded: 0; interfaces: 0 new reaches. The standalone page is 497 KB.

Not checked: any real phone or graphics chip. Storage may be refused inside some embedded pages; then nothing is kept and everything else works.

## v213: 200 more materials, 500 in all (25 Dec 2026)

Asked: 200 more materials, none repeating one the library already has.

- Materials 301 to 500, by family: metal 18, stone and masonry 18, wood 14, plastic and rubber 16, glass and gems 22, liquid and ice 14, fabric and leather 20, ground and plants 14, organic and food 24, paint and special 18, roads and paving 10, walls and roofs 12.
- 161 are drawn by the shader's patterns; 39 use a Parallax Texture Generator texture with settings no earlier material uses (bare riveted boiler plate, tractor tread, fish-scale slate, glass curtain wall, pebble-dash and so on). No texture or pattern code was added.
- No repeats: the library check refuses an id or a name used twice (it caught one, "Ash", already the volcanic ash; the wood is "Ash wood"), and each new one is a different real material or surface from the first 300, not a recolour of one.
- All 200 were drawn on the sphere and looked at; 19 were tuned afterwards (weaves too fine to show, a foam and a cake with black pits, two waters too dark, thin-film gems too loud).
- The seam check now covers 196 textures: 0 with a seam, 6 with a joint lying on the tile edge. Three of the six are new and were drawn with the join in the middle and looked at (riveted plate edge, tractor tread blocks, a course of fish-scale slates).

Checked: library table (500, unique, every pattern and texture setting valid); all 200 rendered with no error; library smoke test (500); reload of the library and material manager systems; Game Engine 40 s: errors recorded: 0, 500 given to the material manager; interface walk-through; the standalone page lists 500 in 12 groups (538 KB). Pictures: `docs/materials/library-400.jpg` and `library-500.jpg`.

Not checked: on a real phone.

## v214: 300 more materials, 800 in all, and 11 new patterns (25 Dec 2026)

Asked: 300 more: the gaps listed in chat, skins and creatures, tank materials, vehicles, and free picks.

- 501 to 585 gaps: interior finishes, walls and roofs, food, fabric, sci-fi and effects, metal, minerals, ground. 586 to 685 skins and creatures. 686 to 769 tanks, camouflage, cars, lorries, trains, ships, aircraft and diggers. 770 to 800 free picks (props).
- Three new groups: Interior finishes, Skin and creatures, Vehicles and armour (15 groups).
- Eleven new shader patterns (32 in all): stripes, spots (round, rosettes, blotches), scales (round, feathers, pointed), camo (soft, digital, splinter, leaded glass), mesh (chain-link, honeycomb, square, lace), ribs (round, standing seam, roof tiles, boards, slats), armour (bolted plates, blocks, track links), wrinkles (folds, warts), nebula (cloud and stars, lightning, vortex), grid (lines, pixels, solar cells), motif (damask, rug, houndstooth, dots, argyle, bars, print, dimples).
- Pattern variant slider now goes to 8. The fitted-shader key was widened, as pattern numbers now pass 31.
- 20 more use a baked texture, each with settings no earlier material uses.

Checked: 800 unique ids and names, every setting valid, no two materials with the same baked texture and settings; all 300 drawn on the sphere and looked at, 21 changed afterwards and drawn again; the 14 fixed views identical, pixel for pixel, to v212; new flat patterns looked at where the surface joins; seam check on 216 textures: one flagged (painted blocks), a mortar line on the tile edge, looked at and recorded, check not rerun in full after that; library smoke test (800); Game Engine: errors recorded: 0; interface walk-through. The page is 602 KB.

Limits: lace, chain-link and mesh are drawn over a dark backing (no real holes); fur has no strands. Not checked: a real phone, or frame rate with the longer all-in-one shader.

## v215: for phones (26 Dec 2026)

Asked: other updates or performance for phone; build them if the performance loss is minimal. New file `src/engine/material_manager/mm_phone.js`. Settings are in the Speed folder.

- Automatic quality: under about 40 drawn frames a second, moving pictures are drawn at 85, 70, then 60% size (the last also without 4x smoothing and with fewer relief steps). A still picture is always drawn in full. Stops trying if going smaller does not help.
- Frames a second: Full (default), 60 or 30.
- Quick textures first: a 256 px set, then 512. With 4 GB of memory or less (or a touch device that does not say), two workers and a smaller texture cache.
- Big shader only if needed: the fitted shader is built at the start, the one-for-all only when the library is opened. Only where the browser builds shaders in the background; otherwise as before.
- No needless shadow reads on the sphere, cube, pyramid and plane.
- Finer materials: rough metal keeps its brightness, hollows keep their colour, no reflections from below the surface, less sparkle on bumps. Smoother fine patterns: relief finer than a pixel eases out. Both change the picture on purpose.
- Library search, favourites (star), recent, swipe on the name or the bottom bar, and a restart when the browser takes the graphics away.

Measured on the software renderer, back to back, 8 materials: all picture settings on, 4% less time a frame than off (finer materials alone 1.5% more, fine patterns 1.3% more, shadow reads 1.8% less; these are near the noise). With the new settings off the 14 fixed views are identical, pixel for pixel, to v214.

Checked with real touches at 390 by 800: every feature above, a forced loss of graphics (page came back with its settings), and the cap (60 full, 30 capped, in a small window). The background shader path was checked with a stand-in for the browser feature, which this test browser lacks. Interface walk-through passes; Game Engine: errors recorded: 0.

Not checked: a real phone.

## v216: surroundings, focus and glow (26 Dec 2026)

Asked: bloom for the emissive materials, a better display, focus on the sphere with the background blurred, different skyboxes, and reflections that show them. New files `mm_sky.js` and `mm_sky_pics.js`.

- Twelve painted rooms beside the five: Golden clouds, Mountain lake, Desert dunes, Tropical beach, Forest clearing, City at night, Northern lights, Deep space, Nebula cloud, Under the sea, Old warehouse, Art gallery. Backdrop, reflections, light through glass, soft light and key light all come from the same function, so they agree.
- Focus: the backdrop is blurred over a disc, bright lights kept bright, worked out once per room or blur into a cube. Slider: Background blur; 0 draws the room directly.
- Smooth surfaces and glass show the floor they stand on, with the shape's shadow on it. Sharper mirrors: the room at 256 px in place of 128.
- Glow: the shader marks how much of a pixel is its own light, and the bloom spreads that light whatever its brightness. Glowing materials also light the floor.
- A button on the bottom bar opens the rooms with pictures. Library pictures are now always taken in the studio, so changing room does not remake them.
- Old look: Backdrop "Room, very soft", Glow of lit materials 0, Floor in reflections, Glow lights the floor and Sharper reflections off.

Measured on the software renderer, 6 materials and rooms: all on 2% more time a frame than all off (floor in reflections 5%, blurred backdrop 2% less); a sharp backdrop costs 12% more. A change of room took 1.1 to 1.3 s there (no graphics chip). With the old look set, the 14 fixed views are identical, pixel for pixel, to v215.

Not checked: a real phone. The shape does not reflect itself, and its glow does not light nearby walls.

## v217: the finish (26 Dec 2026)

Twenty changes that make materials look more real, each a setting in the new Finish folder. New files: `mm_look_glsl_shared.js` (shader text), `mm_look.js` (settings, drawing). Hooks in `pe_mat_glsl_shared.js`, `material_manager.js`, `mm_fast.js` (fitted-shader key), `pe_shapes.js` (finer level, rounded pyramid), `tools/mm_standalone.py`.

| Setting | What it does |
| --- | --- |
| Ground to match the room | paving, damp or wet tarmac, deck boards, grass, pebbles, sand ripples, leaves and moss, snow, stained concrete, gallery boards; the studio stays plain |
| Mirror in smooth floors | the shape drawn again upside down at a half or a third of the size, read wider the rougher the floor |
| Shadow softens with distance | looks for what is in the way (7 reads), then reads that wide (12) |
| Shade under the real shape | 128 px map worked out on the processor once a shape (20 to 82 ms on the test computer) |
| Light through glass and gems | 144 by 144 rays bent through the shape and gathered on the floor; only again when something moved. Check: with no bending the middle value is 0.94 to 0.99 of the light that went in (should be 1) |
| Worn edges and dirt, Fingerprints dust scratches, Slow colour variation | sliders, only for materials they suit |
| Fuzz at the outline | 4 to 9 shells on a coarser copy of the shape, hairs only near the outline |
| Real holes | chain-link, lace, sports mesh, perforated metal, bar grating; the shadow has the holes too |
| Glints, Softer skin with pores, Chalky surfaces lit as rough, Calmer rainbow films, Glow moves | in the material shader |
| Rounded pyramid edges, Rounder outline close up | shapes; checked for gaps and flipped triangles: none |
| No bands in smooth skies, Textures join by height, No step lines in relief | clean-up |

All of them off: 35 views compared with v216, 34 the same pixel for pixel, one with a single pixel one level different.
The default look changes (asked for). Library pictures do not use the finish.

Frame time, software renderer, 480 by 360, median ms (before / all on):

| Material / room | Before | All on |
| --- | --- | --- |
| Oak cube / Outdoor sun | 65.1 | 71.4 |
| Cobblestone / Mountain lake | 127.4 | 127.5 |
| Lava / Old warehouse | 115.8 | 131.1 |
| Gold pyramid / Studio | 38.2 | 47.5 |
| Human skin / Art gallery | 74.9 | 92.4 |
| Tank armour cube / Desert dunes | 41.6 | 53.3 |
| Bottle glass torus / Tropical beach | 71.1 | 93.3 |
| Steel / Studio | 47.0 | 62.9 |
| Chrome / City at night | 45.6 | 62.4 |
| Grass cube / Golden clouds | 78.2 | 107.5 |
| Fur / Forest clearing | 66.1 | 117.3 |
| Tiger fur torus / Outdoor sun | 65.5 | 153.0 |

The nine without fuzz: 626.7 to 741.8 ms, 18% more. The three with fuzz: 209.8 to 377.8 ms, 80% more. Automatic quality drops the mirror and halves the shells when frames are slow.

Tested: every distinct combination of shader switches in the library (300) built and drawn, no errors; the one-for-all shader too; phone, button, flow and loading tests; the engine page (errors recorded: 0).
The phone test failed about 2 runs in 5 at first: a tap on the bottom bar within half a second of a swipe got a finger down and up from the browser but no click, so the library stayed shut. It was seen only on this version (previous version: no failures in 5 runs). The bar now presses the button itself when no click follows: 16 of 16 after that, and 20 quick taps gave 20 steps.
Not tested: a real phone or graphics chip.
Limits: fuzz is only at the outline, not over the front; its shadow is the plain shape's. Stones cut by the height join can have a ragged edge. Lights through glass follow the key light only.

## v218: ten tools (26 Dec 2026)

New files: `mm_tools.js` (the dots on the bottom bar), `mm_export.js`. Changed: `pe_shapes.js` (three shapes), `mm_look*.js` (cheaper fuzz, shade under the new shapes, edge wear on the cylinder), one-line changes in `material_manager.js` and `mm_phone.js`.

1. Compare: two materials on the same shape with a divider to drag. Costs nothing when off; about 58% more a frame while on and moving (116 to 183 ms, software renderer), nothing while still.
2. Undo and redo: 60 steps of anything in the panel except the camera; also Ctrl+Z.
3. Colours: 24 colours and the original. Tints a texture, a clear material's inside or a glow.
4. Similar: the twelve nearest materials by look.
5. Picture: the view without buttons, at its size or twice that.
6. Share: a link or code, and a box to open one. Values from a code are checked against the setting they are for; names lose anything that could be markup.
7. Export: a zip with model.glb, maps, material.json and three.js code. About 0.35 s at 512 px and 1.2 s at 1024 px when the view is still.
8. Shapes: cylinder, vase, cloth.
9. Clean view: hides all buttons until the picture is tapped.
10. Fuzz a third cheaper: from 39% to 26% more a frame, five materials.

Tested: every tool by touch at 390 by 800 and by mouse at 1280 by 760, no errors; a shared link opens the same settings; damaged and hostile codes refused or cleaned. Six exported models checked by a separate script (file structure, surfaces facing outwards, texture directions, pictures decode). 17 views of the old shapes with fuzz off: identical to v217. Phone, button and flow tests, engine page (errors recorded: 0).
Not tested: the exported model in Blender, Unity or three.js itself; saving a file inside the Claude app; a real phone.
Limits: export leaves out light under the surface, the bumps of drawn patterns, and the Finish settings; the README in the zip says which.

## v219: ten for speed (26 Dec 2026)

New file: `mm_speed.js`. Every part has a switch in the Speed folder. All off: 4 views identical to v218; nothing else differs but texture timing.

| Setting | What | Result (software renderer, 390 by 800) |
| --- | --- | --- |
| Compare: half each | each side draws its own part | 175 to 110 ms with the rest |
| Keep floor and background | drawn once under a round shape; for other shapes only the floor near them is redrawn | with the next two, 25% off a frame |
| Smooth edges at the shape only | four samples only in the shape's box | |
| Lighter finishing | one full-screen copy and the widest blur step fewer | |
| Cheaper relief reads | the height map's level worked out once a search | no gain measured here; same picture |
| Ground worked out once | for a view standing still | about 3% |
| Quicker start | quick background first; the big shader and one unused one not built | first picture 2.95 s to 1.26 s |
| Keep last surroundings | five rooms, four blurs | going back: 900 ms to 80 ms |
| Lighter vase and cloth | vase points only where it bends; cloth directions from its neighbours; made shapes kept | vase again 158 to 126 ms, cloth again 155 to 104 ms |
| Half rate when calm | on touch screens, after 1.5 s without a touch | 60 to 30 frames a second, same turning speed |

Nine cases, ms a frame: turning 970 to 732 (25% less), camera moving 966 to 821 (15% less).

Checked: kept parts against a full redraw in 11 cases: 5 the same, 6 with one level of rounding. Against v218 in 24 views: at most 4 levels out of 255 apart from thin edges on the vase. Fewer relief steps were tried and dropped: 3% for visible stairs in lava. All 300 kinds of material drawn without errors; phone test 3 of 3; tools, buttons, effect switching, engine page.
Exports now pause the view: a turning shape made them several times slower.
Not tested: a real phone or graphics chip.

## v220: clean-up and optimization pass (26 Dec 2026)

No setting or feature removed, no change to the picture: 18 views against v219 are identical, pixel for pixel (material movement off).

- Shape change: the next and previous shapes, and the shade under them, are made between frames in slices of a few milliseconds (`ahead`, `aoSome`). Wait at 4x slower processor: 42 to 357 ms before, 0 to 1 ms now.
- Leaving the mode frees surroundings, shapes, mirror, caustics and every texture set but the one showing (77 to 21 textures left, the shell's own included). Shader programs are kept, for speed.
- Room shaders' source objects are freed once linked (64 to 30 shader objects).
- The page: 863 to 763 KB (285 to 258 KB compressed). `tools/mm_lean.cjs` leaves out notes and indentation and checks the syntax tree is the same; `--full` keeps them. 17 room pictures lost a repeated colour profile.
- Less garbage in the screen-box sums. Frame time is unchanged.
- Out: the first room builder in `mm_env.js` (replaced by `mm_sky.js` since v216, unreachable), unused locals, a repeated piece of shader text. File headers brought up to date.

Tested: kept parts against a forced redraw (at most one level), phone, tools, layout, whole app, engine log "errors recorded: 0".
Not tested: a real phone. The 300-kind shader run was not repeated: the material shader's text did not change.

## v221: 60 more materials, 860 in all (26 Dec 2026)

30 for spacecraft (new group Spacecraft: rockets, heat shields, power, hulls, crew and landing) and 30 for vehicles (bodywork, wheels, engine, cabin, air, rail and water). Data only: no new shader or pattern. `mm_look.js` treats Spacecraft like Vehicles for edge wear.

Checked: 860 unique ids and names, table valid, all 60 looked at on the sphere (17 changed after the first look) and seven more views on other shapes and rooms; 52 shader kinds, none failed; engine log "errors recorded: 0"; whole-app test passes.

## v222: materials for buildings (26 Dec 2026)

Asked for by the building app. New files: `engine/assets/pe_matbake_shared.js` (the baker), `pe_matinfo_shared.js` (the facts), `pe_matkit_shared.js` (both under one name, and the phone pack's reader), `engine/material_manager/mm_build.js` (the panel); tools `mm_kit.py`, `mm_pack.cjs`, `mm_bake_check.cjs`. Guide: `docs/kit/README.md`.

1. Bake: any of the 860 as a seamless tile (colour, normal, height, roughness, metal, occlusion, glow). 216 come from the texture library; the rest are painted, the solid patterns from noise that wraps. Limestone, sandstone, plaster, basalt and cast iron use the drawn pattern: their texture is a cliff, heavy stucco or a manhole.
2. Real size: metres a tile covers and depth of relief, for all.
3. Inside: 36 broken faces, wall and floor build-ups in millimetres, studs, rafters and rebar.
4. Breaking: style, strength, piece size, sharpness, dust, sparks, small pieces. 46 kinds.
5. Places: 287 materials tagged with use, indoor or outdoor, and 13 building styles. `find()`.
6. 25 matching sets.
7. Damage: cracked (by material: shards, splits, dents, tears, wall cracks), scorched, wet, dirty, any amount.
8. Phone pack: 323 at 256 px, 20 MB in all, 60 KB and 1 MB of graphics memory each; damage works on them too.

Checked: 1,470 bakes (all 860, the insides, 574 damaged), no seams; a caller's WebGL state comes back; pack against live bakes; the panel by touch at phone size, on the page and in the full app; the old view identical to v221 in 7 views; engine log "errors recorded: 0".
Also fixed: `tools/pe_manifest.py` ignored `@after` when the named file was itself new, so in the full app (not the standalone page) the speed file loaded before the finish and tools files. `mm_library_doc.cjs` works again.
Not tested: a real phone; the building app itself.

## v223: 44 materials for the Rig & Motion Lab, as files and in the library (27 Dec 2026)

- **New textures** for the Parallax Texture Generator in `engine/assets/pe_ptg_rig_shared.js` (38 generators, 44 materials for the 30 items asked for). They join through one new line in the generator (`PTG.more`, also in `tools/mkptg.py`); the generator's own textures are unchanged.
- **Library 860 -> 904**, new group "Rig and hull detail". Repeats were looked for first: none. Near ones kept apart: Gunmetal (no texture), Gun barrel (phosphate), Hydraulic hose (braided), car radiator, sci-fi panel.
- **Metal and glow maps:** these textures carry their own metal and glow for each texel, in the viewer (`uTOrh.b` and `.a`), the baker, MatKit and the 3D-model export. Their bumps and shade use the true depth; all other textures as before.
- **Files:** `rig-textures/` in the material-manager repo. 1024 px for all, 2048 for 20, two trim sheets, one manifest.
- **Changed look, a fix:** the sphere, cylinder, vase and cloth showed textures mirrored (writing read backwards). They are now the right way round, so a picture with a direction is flipped from before.
- **Checked:** 524 files, no seams (the raw tiles; lossy WebP moves an edge by about one level of 255), green up in all, the four hull tiles meet each other, 20 strips repeat. 1,514 bakes at 128 px without a seam. Before the mirror fix 11 of 12 old views were identical to v222 pixel by pixel (lava moves by itself and differs from itself as much). Phone, tools, flow and full-app tests pass, engine "errors recorded: 0". Not tested: a real phone, a graphics chip, the Rig & Motion Lab itself.

## v224: the useful ideas from LUCENT (27 Dec 2026)

LUCENT (the user's shader studio, 176 shaders) was read and drawn; six ideas were worth having. All of it is written fresh here, none of its code is used.

- **Patchy rainbow** (`lkPatch`, on): opal, pearls, mother of pearl, oil slick and beetle shell have a film of uneven thickness. 0 = one even film as before.
- **Light travels along lines** (`lkPulse`, on): force field, holographic grid, rune stone, sign band, veins, threads. Off = as before.
- **Lying on top** (`lkTop`, off): snow, moss or dust on the sides that face up, on any material, with an amount.
- **Check view** (`lkView`): plain clay, surface direction, texture squares with a letter F (a mirrored or stretched texture shows at once).
- **Three shapes**: knot, cone, cut gem. Eleven in all.
- **Seven materials**, 904 -> 911: abalone shell, molten bronze, lava glass, fibre-optic bundle, glowing mycelium, swimming pool, celadon glaze. New pattern kinds: grid 3 (threads), nebula 3 (pool light) and 4 (branching threads).
- New files `mm_extra.js`, `mm_extra_glsl_shared.js`; one-line hooks elsewhere.
- **Checked:** 11 of 12 old views identical to v223 pixel by pixel (lava moves by itself: at most 2 levels of 255). Every covering on brick, glass, chain-link, velvet and lava builds and draws without an error. 1,521 bakes without a seam. Phone, tools, flow and full-app tests pass, engine "errors recorded: 0". Not tested: a real phone. The 3D-model export and the kit do not carry the coverings or the patches.

## v225: layers, blending, second highlight, hair, eyes and leaves (27 Dec 2026)

From the comparison with Unreal's materials. All of it is off unless a material or a setting asks for it.

- **Top layer** (`layer`, colour, thickness, roughness, milkiness, uneven thickness): varnish, lacquer, ice, frosted film over any material. It tints by thickness, blurs what is under it when rough, and has its own reflection.
- **Blend with another** (`mixWith`): any library material over any other, with its own texture, relief and shine, laid seven ways (patches, streaks, from the bottom, top sides, speckle, bands, half and half). The shape is drawn twice while one is chosen. Not in 3D-model export, library pictures or MatKit bakes.
- **Second highlight** (`lob2`, `lobRough`) and **reflection colour at the edges** (`edge`).
- **Kind of surface** (`shade`): Normal, Hair, Eye, Thin leaf, Unlit. Hair has two highlights along the strands and light from behind; an eye has a clear bulge over an iris that shifts with the view, and follows the viewer.
- **21 materials**, 911 -> 932. Three presets with blends.
- New files `mm_more.js`, `mm_more_glsl_shared.js`; one-line hooks elsewhere; `apply` split so `fill` can be used alone; the export note lists what a model leaves out.
- **Cost**, whole frame on a software renderer (no GPU here): plain 34 ms, second highlight 36, layer 38, hair 41, leaf 43, eye 45; brick 51, brick with moss 79. Nothing is added when unused.
- **Checked:** 11 of 12 old views identical to v224 pixel by pixel; lava moves with the clock. 1,542 bakes without a seam. Blends of solid on solid, glass on glass, lava on gold, with snow on top: no GL error. Phone, tools, flow and full-app tests pass, engine "errors recorded: 0". Not tested: a real phone.
- **Still not here, Unreal has it:** fog or cloud as a material inside a shape; a surface that really moves or gets displaced (its outline stays the shape's own); in the engine: live bounced light, automatic detail for any mesh, cloth, soft bodies, ragdolls, foot IK, hair made of strands, rectangle lights, virtual textures, a cutscene timeline, gamepad, VR, reverb, save games.

## v226: the second, closer look at Unreal's materials (27 Dec 2026)

All of it is off unless a material or a setting asks for it. New files `mm_plus.js`, `mm_plus_glsl_shared.js`; short hooks elsewhere.

- **Kinds of surface**: Cartoon (steps of light, inked outline), Cloud (twenty steps through the shape, see-through against what is behind), Rooms behind windows (a room worked out behind every pane, some lit).
- **Moves** (`move`): wind, ripples, breathing, jelly, waves, twist. Shadow and mirror image move with it. Flat shapes get more corners first.
- **Raised by its texture** (`raise`): the height of the texture or pattern pushes the surface out, so the outline changes. Heights are read once from the graphics card for a finer copy (up to 140,000 triangles, 40,000 in low memory mode), 20 to 75 ms.
- **Glow and burning**: heat in degrees, rim glow, burnt away with a glowing edge (the shadow has the holes too).
- **Decals** (six), **close-up detail**, **hide the texture's repeats**, **sign film**, **other colour on the back**.
- **Light comes through** (a view setting): window, blinds, leaves, fence, water; on the shape and the floor; can move.
- **14 materials**, 932 -> 946. Four presets. Presets now keep what they set for v225's and v226's settings.
- **Cost**, whole frame on a software renderer: plain 34 ms; cartoon, rooms, heat, decal 33 to 36; leaves in the light 49; cloud 59; burnt away 71; moving 75. Brick 46, repeats hidden 53, raised 92.
- **Checked:** 11 of 12 old views identical to v225 pixel by pixel, lava at most 2 levels (moves by itself). 1,556 bakes without a seam. Raised on all eleven shapes, five new kinds on all eleven shapes, everything switched on at once: no GL error. Phone, tools, flow, blend and full-app tests pass, engine "errors recorded: 0". Not tested: a real phone.
- **Engine**, separately: game controllers and the echo of the place, on a branch of their own (`pad-and-echo`).

## v227: cloth, soft bodies, real strands, a rectangle light (27 Dec 2026)

Third pass over Unreal's list, now the bigger pieces. All off unless asked for. New files `mm_phys.js`, `mm_phys_glsl_shared.js`; short hooks elsewhere.

- **Physics**: cloth falling over a ball, a flag in the wind, and any shape as a soft body that drops and squashes. A tap pushes it; "Drop again" starts over. Fixed steps of 1/120 s on the processor (cloth 1.7 ms, soft body .4 ms a step here), at rest nothing is worked out or drawn.
- **Hair strands**: up to 40,000 (12,000 in low memory mode) ribbons with length, curl and droop, in the material's colours, lit as hair, with shadows. Not on moving or physics shapes, in library pictures or in 3D-model export.
- **Rectangle light**: panel, strip or tall strip; exact light on matt surfaces, its mirror image in shiny ones. It has no shadow on the shape itself, a soft round one on the floor.
- Four presets.
- **Checked:** 11 of 12 old views identical to v226 pixel by pixel; lava identical with its clock frozen. Soft body on all eleven shapes, tap, switching off, together with raised, blends and presets: no GL error. 1,556 bakes, phone, tools, flow, blend, v226 and full-app tests pass. Not tested: a real phone.
- **Engine**, on a branch of its own (`cuts-and-saves`): cutscenes and save games.
