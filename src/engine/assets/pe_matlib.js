/* =====================================================================
   Predator Engine · assets · the material library in the engine (assets/pe_matlib.js): class MaterialLibrary (MatLib). v207.  @after engine/assets/pe_matlib_shared.js
   Gives the material manager (assets/pe_material_mgr.js) the library's hundred known materials (assets/pe_matlib_shared.js), each under its id
   ('metal.gold', 'wood.oak', 'stone.concrete'...), so anything that takes a material by name can use them: GE.addObject({material:'metal.gold'}).
   Nothing looks different until a material is used: a name the manager already has is left as it is (its own gold, steel, chrome and rubber stay), and the
   library's ids all carry their group in front, so none collides.
   What a material carries over: linear colour, roughness, metal, how mirror-like, an emissive spec for the two that glow, and under params the rest
   (index of refraction, coat, sheen, subsurface, see-through, density, friction, bounce) for shaders and physics that want them.
   MatLib.get(idOrName)   the full library record     MatLib.phys(idOrName)   friction, restitution, combine rules, density (the physics core's form)
   MatLib.stats() / line()     GE.materialLibrary([idOrName])     command: matlib [id or name]
   Cost: one pass over the table at start-up; nothing per frame.
   ===================================================================== */
class MaterialLibrary extends PESystem {
  static key = 'matLib';
  static needs = ['matMgr'];
  static uses = ['commands'];
  constructor() {
    super('assets.matlib', { label: 'Material library: 500 known materials, by id', file: 'assets/pe_matlib.js', groups: [] });
    this.added = 0;
    this.kept = [];
  }
  init(R) {
    this.R = R;
    for (const m of PE_MATLIB.list) {
      if (R.matMgr.has(m.id)) {
        this.kept.push(m.id);
        continue;
      }
      R.matMgr.define(m.id, PE_MATLIB.toEngine(m.id), true);
      this.added++;
    }
    if (R.commands)
      R.commands.on('matlib', a => a ? this.get(a) : this.stats(), 'matlib [id or name]: the library of known materials, or one of them');
    if (typeof GE !== 'undefined')
      GE.materialLibrary = a => a ? this.get(a) : PE_MATLIB.list.map(m => m.id);
  }
  get(k) {
    return PE_MATLIB.get(k);
  }
  phys(k) {
    const m = PE_MATLIB.get(k);
    return m ? PE_MATLIB.phys(m) : null;
  }
  stats() {
    const by = {};
    for (const m of PE_MATLIB.list)
      by[m.group] = (by[m.group] || 0) + 1;
    return { materials: PE_MATLIB.list.length, groups: by, givenToManager: this.added, namesKept: this.kept };
  }
  line() {
    return `material library: ${PE_MATLIB.list.length} known materials in ${PE_MATLIB.groups.length} groups · ${this.added} given to the material manager by id${this.kept.length ? ' · ' + this.kept.length + ' names it already had were kept' : ''}`;
  }
}
Predator.auto(MaterialLibrary, 'MatLib');
