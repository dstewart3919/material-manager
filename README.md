# Material Manager

A material previewer: 946 known materials on eleven shapes, in 17 surroundings. It is the Material Manager mode of FX Lab, built as one self-contained page.

Live: https://dstewart3919.github.io/material-manager/

## What it does

- **946 materials in 17 groups**: metal, stone and masonry, wood, plastic and rubber, glass and gems, liquid, ice and snow, fabric and leather, ground and plants, organic, paint and special, roads and paving, walls and roofs, interior finishes, skin and creatures, vehicles and armour, spacecraft, rig and hull detail.
- **Eleven shapes**: sphere, torus, square (cube), pyramid, plane, cylinder, vase, cloth, knot, cone, cut gem.
- **One material shader**: metals, brushing, clear coat, cloth sheen, thin film, light under the surface, see-through with bending, glow, and 32 patterns.
- **Layers and blends**: varnish, lacquer, ice or film over any material; any library material laid over any other, seven ways.
- **Hair, eyes, thin leaves, cartoon, clouds, rooms behind windows**: kinds of surface with light sums of their own.
- **Moves and raised**: the surface can really move (wind, ripples, jelly, waves and more) or be pushed out by its texture, so the outline changes.
- **Glow, burning, decals**: heat in degrees, rim glow, burning away; stripes, hazard belt, star, arrow, bullet holes, paint splash.
- **Physics**: cloth falling over a ball, a flag in the wind, and any shape as a soft body that drops and squashes. Tap to push it.
- **Hair strands**: up to 40,000 real strands with length, curl and droop.
- **Rectangle light**: a panel or strip light, with its reflection in shiny materials.
- **Light comes through** a window, blinds, leaves, a fence or water.
- **Baked textures with relief** for 260 of the materials, from the Parallax Texture Generator, tiled without seams.
- **Library browser** with a picture of every material.
- **On-screen controls**: shape arrows at the top, previous / next at the bottom; tap the count for the library.
- **17 surroundings**: studio, outdoors, mountain lake, city at night, deep space and more, from the picture button on the bottom bar. Background, reflections and light all come from the same place, with a blur slider and bloom for glowing materials.
- **Finish folder**: twenty things that make materials look more real: ground to match each place, soft shadows, mirror floors, light through glass, worn edges, fingerprints, fuzz, real holes, glints, moving glow. Each can be turned off.
- **Tools** (the dots on the bottom bar): compare two side by side, undo, recolour, similar materials, save a picture, share a link, export a 3D model with its maps, clean view.
- **For buildings** (in the tools): any material as a seamless tile at its real size, cracked, scorched, wet or dirty; what is inside it, how it breaks, where it belongs, and 25 matching sets. Other apps get the same from [`kit/`](kit/README.md).
- **On a phone**: quality that adjusts itself, a frame cap, search, favourites, recent, and swipes on the name or the bottom bar.
- **Speed folder**: settings that do less work for the same picture, each one switchable.

## Using it

- Drag to turn the view, pinch or scroll to zoom.
- The arrows at the bottom step through the materials (or through one group, set in the panel).
- The arrows at the top change the shape.
- "Tweak" opens the panel: every setting of the material, the light, the texture and the view.

## What is in this repo

| Path | What |
| --- | --- |
| `index.html` | The app, one file. This is what the live link serves. |
| `kit/` | MatKit, for other apps: `matkit.js` (one file), 323 small ready-made textures in `pack/`, and a guide. |
| `rig-textures/` | 44 materials as image files for the Rig & Motion Lab: wraps, grips, machine detail, ship hulls, organic, blades and finishes, two trim sheets and a manifest. See its [README](rig-textures/README.md). |
| `src/engine/material_manager/` | The mode: shapes, the shader, the mode itself, the speed half, the surroundings, the finish, the tools, the exporter, the second speed half, the buildings panel, the list of shaders found in FX Lab. |
| `src/engine/assets/` | The material library (946 rows), the added textures and its engine system, the baker, the building facts and the kit's front. |
| `src/tools/` | Checks and builders: library table, seam check, shader scan, the one-file page builder, the library smoke test, the kit and phone texture builders, the bake check. `pe_manifest.py` is FX Lab's own, with a fix to the order new files load in. |
| `src/ptg-hook.patch` | The one line the Parallax Texture Generator needs so that more textures can join it. |
| `src/fx-lab-index-hooks.patch` | The six lines FX Lab's page needs for the mode's button. |
| `docs/materials/` | The library as a table, pictures of all 946, and the inventory of material shaders. |
| `docs/changes/material-manager.md` | What was built and what was measured, version by version. |
| `canvas-demo.html` | The small 2D demo this repo started with. |

## Building the page

`index.html` is built inside a clone of FX Lab, which has the page shell and the texture generator it runs on:

1. Copy `src/engine/` and `src/tools/` over FX Lab's `src/`, and apply `src/fx-lab-index-hooks.patch`.
2. In FX Lab's `src/`: `python3 -I tools/build.py`, then `python3 -I tools/mm_standalone.py --ptg`.
3. The result is `split/material-manager.html`; copy it here as `index.html`.

Checks, run in FX Lab's `src/`: `node tools/mm_library_doc.cjs` (946 materials, no id or name twice, every setting valid) and `node tools/mm_seam_check.cjs` (no texture with a seam). The kit: `python3 -I tools/mm_kit.py`, then `node tools/mm_bake_check.cjs` and `node tools/mm_pack.cjs` with `src/` served on port 8791.

## Status

Tested in a headless browser at phone and desktop size. Not yet tried on a real phone or graphics chip. The notes in `docs/changes/` say what was checked and what was not.
