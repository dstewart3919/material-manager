# Rig & Motion Lab textures

44 seamless materials for the 30 items on the list, as image files. `manifest.json` lists everything; start there.

| Folder or file | What is in it |
|---|---|
| `textures/<name>/` | 1024 px WebP: `color`, `detail`, `normal`, `height`, `roughness`, `metallic`, `ao`, `mask`, and `glow` where it lights up |
| `textures-2k/<name>/` | the same at 2048 px for the 20 most detailed (they share the 1024 mask) |
| `trims/machine_trim*` | group B on one 2048 sheet: 13 straight strips, and `machine_trim.json` |
| `trims/hull_trim*` | group C on one 2048 sheet: 7 straight strips, with glow, and `hull_trim.json` |
| `manifest.json` | id, name, file paths, tile size (cm), parallax depth (mm), roughness and metallic range, tint |
| `seam-check.jpg` | every one on a cylinder and a flat plate |

## How to use them

- **Normals** are glTF / OpenGL style: green points up. The first row of every image is the top.
- **Colour spaces:** `color` and `detail` are sRGB; all the others are plain numbers (linear).
- **Tinting:** use `detail` instead of `color`. In linear light: `colour = detail / 0.8 * mix(1, yourTint, mask.r)`. With the `tint` from the manifest this gives `color` back.
- **mask:** red = where the tint applies, green = raised edges, blue = hollows (dirt).
- **Size:** repeat = surface size in cm / `tileSizeCm`. On a cylinder round it to a whole number of repeats around; every wrap then closes on itself.
- **Depth:** `parallaxDepthMm` is from black to white in `height`. As a share of the tile's width: `parallaxDepthMm / (tileSizeCm[0] * 10)`. Where `normalMadeForDepthMm` is given, the real depth is too shallow to see and the normals were made for that slightly deeper one.
- **Glow:** `glow` times the colour named under `glow` in the manifest: a colour of your choice (veins, signs), or the colour map itself (windows, hangar lamps).
- **Hull machinery A to D:** the edges of all four match, so any one can sit beside or above any other.
- **Edge wear:** lay it over any metal. `worn = smoothstep(1 - amount - 0.03, 1 - amount + 0.03, mask.g)`, then move your colour, roughness and metallic towards bare metal by `worn`. `amount` runs from 0 (new) to 1 (bare).
- **Trim strips** run the full width and repeat left to right. Do not repeat them up and down; a few pixels of each strip's own content lie above and below it, so it stays clean at a distance. The JSON gives pixels, UVs for both ways of loading (`uvFromTop` for glTF, `uvFromBottom` for flipped textures) and the real size.
- Normals, heights and masks are lossless, because WebP's compression bends normals. The rest is lossy at high quality.

All were drawn from arithmetic by the Parallax Texture Generator. The signs are invented; no logos, brands or copied designs.

## Making them again

From `src/`: `node tools/mm_rig_raw.cjs <work folder> 1024`, `node tools/mm_rig_raw.cjs <work folder> 2048 2k`, `python3 -I tools/mm_rig_export.py <work folder> <this folder>`, then `python3 -I tools/mm_rig_check.py <this folder>`. The textures themselves are in `src/engine/assets/pe_ptg_rig_shared.js`, the list in `src/tools/mm_rig_list.cjs`.
