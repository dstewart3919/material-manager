# MatKit: the Material Manager's materials for other apps

One script, `matkit.js` (478 KB), and a folder of small ready-made textures, `pack/` (20 MB, loaded one material at a time). No other files, no network of its own.

```html
<script src="matkit.js"></script>
```

It makes one global, `MatKit`, and touches nothing else, so it can sit beside another copy of the library. It also runs in a worker (`importScripts`).

## 1. Bake any material into a seamless tile

```js
const T = await MatKit.bakeInto(gl, 'stone.brick', { size: 1024, srgb: true });   // your own WebGL2 context, nothing read back
// T.tex.color, T.tex.normal, T.tex.ormh (occlusion, roughness, metal, height): repeating, with mipmaps
// T.meters [0.9, 0.9] one tile covers · T.depth 0.01 m of relief
uv = position_in_metres / T.meters;

const B = await MatKit.bake('stone.brick', { size: 512 });   // or as arrays: B.maps.color, normal, orm, height, glow, and B.height16
```

`bakeInto` puts back the WebGL state it changed. Array rows start at the bottom (v = 0), ready for `texImage2D` without a flip. Normals are the OpenGL kind.

| Option | |
|---|---|
| `size` | texels across, a power of two (512) |
| `seed` | another layout of the same material |
| `damage`, `amount` | `'cracked'` `'scorched'` `'wet'` `'dirty'`, 0 to 1. Cracks follow the material: shards in glass, splits along the grain in wood, dents and scratches in metal, tears in cloth |
| `face: 'inside'` | what shows where it is broken |
| `meters` | how much one tile should cover (drawn patterns; rounded to whole repeats) |

## 2 to 5. The facts

```js
const F = MatKit.info('stone.brick');
F.real     // { meters:[0.9,0.9], depth:0.01 }
F.grain    // 'x' or 'y' for boards: which way they run on the tile
F.inside   // { core:'brick', name, color, layers:[{name:'Brick',mm:102,core:'brick'},{name:'Mortar and cavity',mm:50,core:'mortar'},...], frame:null }
           // frame, for example { kind:'rebar', every:0.2, size:[0.012], core:'steel' } or { kind:'studs', every:0.4, size:[0.045,0.09], core:'wood' }
F.breaks   // { style:'crumble', strength:3, chunk:[0.06,0.35], sharp:0.4, dust:'#a8694f', dustAmount:0.8, sparks:0.05, bits:12 }
F.places   // ['wall']        F.where ['outdoor','indoor']        F.styles ['modern','traditional',...]        F.sets ['Brick town house','Loft']
```

Any layer or core bakes by name: `MatKit.bakeInto(gl, 'inside.' + layer.core)`.
Break styles: `shatter` `splinter` `crumble` `bend` `tear` `splash` `none`. `strength` is in MPa, `chunk` in metres, `bits` is how many small pieces for each large one.

Pick by use, so new materials turn up by themselves:

```js
MatKit.find({ place: 'wall', where: 'outdoor', style: 'farm' })   // ids, the best known first
MatKit.PLACES, MatKit.STYLES
```

## 6. Matching sets

```js
MatKit.setsFor({ style: 'farm' })   // [{ name:'White farmhouse', wall, wall2, roof, trim, door, floor, inside, tiles, path }, ...]
```

## 7 and 8. On a phone

```js
const pack = await MatKit.openPack('pack/');
const T = pack.has(id) ? await pack.into(gl, id, { damage: 'cracked', amount: .5 }) : await MatKit.bakeInto(gl, id, { size: 256 });
```

323 materials at 256 px: every one with a place in a building, and the broken insides. About 60 KB to load and 1 MB of graphics memory each (1024 px: 16 MB). Damage is laid on by the graphics chip, so nothing is generated. The result has the same names as `bakeInto`.

`MatKit.free()` lets go of the kit's own graphics context and workers.

Built from `src/` by `src/tools/mm_kit.py` and `src/tools/mm_pack.cjs`; checked by `src/tools/mm_bake_check.cjs`.
