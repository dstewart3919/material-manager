/* smoke test for the material library alone (tools/build_one.cjs matLib): 500 materials with ids of their own, a record comes back whole by id or by name,
   and the engine's form (colour, rough, metal, glow) and the physics core's form (friction, bounce, how two surfaces combine, density) come out of it */
async function PE_SMOKE_TEST(T){ const L=Predator.R.matLib, s=L.stats(), ids=new Set(PE_MATLIB.list.map(m=>m.id)), g=L.get('metal.gold'), e=PE_MATLIB.toEngine('liquid.lava'), p=L.phys('ice.ice');
  const ok=s.materials===500&&ids.size===500&&g&&g.metal===1&&g.rank===38&&e.emissive&&e.emissive.strength>0&&e.color.length===3&&p.frictionRule==='min'&&L.get('Oak').density===750&&L.get('nothing')===null;
  return {materials:s.materials,groups:Object.keys(s.groups).length,gold:g&&g.rank,fail:!ok}; }
