/* =====================================================================
   Predator Engine · material manager · the material shader (material_manager/pe_mat_glsl_shared.js): PE_MAT_PATTERNS, PE_MAT_GLSL. v220.
   One shader that can be any of the library's 946 materials (assets/pe_matlib_shared.js). No system in here: only shader text and the pattern table.
   What it adds up, per pixel:
   base       a metal reflects in its own colour and has no body colour; a non-metal reflects white (how strongly comes from its index of refraction)
     and scatters its body colour. GGX highlight, Smith shadowing, Schlick Fresnel; stretched highlights for brushed surfaces (anisotropy).
   clear coat a second, sharp, colourless reflection on top (car paint, varnish, lacquer)
   sheen      the soft glow at the edge of cloth          thin film   the angle-dependent rainbow of a soap bubble or pearl
   subsurface light wraps round and shines through thin parts (skin, wax, milk, marble, snow), using how thick the shape is behind each pixel
   see-through light bends going in and again coming out (the back of the shape is drawn first, so the shader knows where and how it leaves),
     is tinted by how far it travelled inside (Beer–Lambert) and can split into colours (gems)
   glow       light the surface gives off, all over or only in the pattern's cracks
   pattern    32 patterns that move the colour, roughness, metalness, height (as a bump) and glow: PE_MAT_PATTERNS. Twenty-one are solid (worked out from
     the point in space, so they have no seam on any shape); eleven are laid out flat (brushed, brick, tiles, weave, carbon, scales, mesh, ribs, armour, grid, motif) and repeat exactly.
   textures   instead of a pattern: the Parallax Texture Generator's tileable maps (colour, normal, occlusion, roughness, height), drawn with that tool's
     parallax occlusion mapping: the view ray is walked down into the height map (occlusion, relief, steep or offset), the surface shadows
     itself, the relief fades out with distance, low parts can hold puddles, rain darkens and smooths, and a fine grain appears close up.
   mapping    how flat things are laid on the shape (uMap): by the shape's own texture coordinates, a whole number of times round wherever the surface
     meets itself, or from three sides at once (no join and no pinching at a sphere's poles; right for textures without a direction).
   Light comes from a prefiltered environment cube (reflections by roughness), an irradiance cube (soft light) and one key light with a shadow map.
   PE_MAT_PATTERNS[name] = {id, f:[cells, slow noise, medium noise, fine noise] (how many per metre), uv (laid out flat), mult (repeats must be a multiple)}
   PE_MAT_GLSL.vs / fs        the shape and its material          PE_MAT_GLSL.floorFs   the floor the shape stands on
   PE_MAT_GLSL.bgFs           the backdrop                        PE_MAT_GLSL.backFs    the back of the shape: its normal and distance
   PE_MAT_GLSL.depthFs        the key light's shadow map          PE_MAT_GLSL.lib       noise, patterns, the reflection maths and the light lookups
   PE_MAT_GLSL.pom            the parallax walk on its own (the Parallax Texture Generator's, with this shader's names)
   ===================================================================== */
const PE_MAT_PATTERNS = {
  none: { id: 0, f: [0, 0, 0, 0] },
  brushed: { id: 1, f: [0, 0, 0, 0], uv: 1 },
  pitted: { id: 2, f: [26, 14, 5, 70] },
  patches: { id: 3, f: [0, 2.6, 11, 45] },
  spangle: { id: 4, f: [7, 0, 0, 0] },
  speckle: { id: 5, f: [16, 2.4, 9, 60] },
  brick: { id: 6, f: [0, 0, 0, 0], uv: 1 },
  veins: { id: 7, f: [0, 1.6, 6, 0] },
  strata: { id: 8, f: [0, 1.4, 5, 55] },
  wood: { id: 9, f: [0, 1.2, 4, 0] },
  tiles: { id: 10, f: [0, 0, 0, 50], uv: 1 },
  weave: { id: 11, f: [0, 0, 0, 0], uv: 1 },
  fuzz: { id: 12, f: [9, 4, 0, 70] },
  leather: { id: 13, f: [15, 2.5, 0, 80] },
  flakes: { id: 14, f: [0, 0, 0, 380] },
  carbon: { id: 15, f: [0, 0, 0, 0], uv: 1 },
  cracks: { id: 16, f: [4.6, 5, 9, 0] },
  grains: { id: 17, f: [0, 3, 2.2, 120] },
  bark: { id: 18, f: [0, 1.5, 3, 40] },
  ripples: { id: 19, f: [0, .8, 0, 0] },
  cells: { id: 20, f: [14, 3, 0, 60] },
  stones: { id: 21, f: [9, 0, 0, 40] },
  /* added with materials 501 to 800 (v214): hides, scales, camouflage, armour, glowing and printed patterns */
  stripes: { id: 22, f: [0, 1.3, 4, 60] },
  spots: { id: 23, f: [4.5, 1.6, 7, 60] },
  scales: { id: 24, f: [0, 0, 0, 40], uv: 1 },
  camo: { id: 25, f: [3, 2.2, 9, 60] },
  mesh: { id: 26, f: [0, 0, 0, 40], uv: 1 },
  ribs: { id: 27, f: [0, 0, 0, 40], uv: 1 },
  armour: { id: 28, f: [0, 0, 0, 60], uv: 1 },
  wrinkles: { id: 29, f: [7, 2, 8, 60] },
  nebula: { id: 30, f: [0, 1.2, 3, 0] },
  grid: { id: 31, f: [0, 0, 0, 40], uv: 1 },
  motif: { id: 32, f: [0, 0, 0, 60], uv: 1 }
};
const PE_MAT_GLSL = (() => {
  const head = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; precision highp sampler2DShadow;
uniform vec4 uFast,uFast2;
${MM_LOOK_GLSL.decl}${MM_EXTRA_GLSL.decl}${MM_MORE_GLSL.decl}${MM_PLUS_GLSL.decl}`;
  /* uFast  = shadow: four probes first; relief shadow: fewer, wider reads; relief: cone-map jumps; layered noise: layers finer than a pixel left out
     uFast2 = occlusion and roughness read from the colour and normal maps' fourth channels; relief steps limited by the pixels the ray crosses;
    (for measuring) the picture is the count of relief steps
     All 0: every shader works exactly as it did before v212. */
  /* ---- noise, and the 21 patterns ---- */
  const noise = `
float mmH(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 mmH3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));
  return fract(sin(p)*43758.5453123); }
float mmN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(mmH(i),mmH(i+vec3(1,0,0)),f.x),mix(mmH(i+vec3(0,1,0)),mmH(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(mmH(i+vec3(0,0,1)),mmH(i+vec3(1,0,1)),f.x),mix(mmH(i+vec3(0,1,1)),mmH(i+vec3(1,1,1)),f.x),f.y),f.z); }
float mmF(vec3 p,int oc){ float a=.5,s=0.,n=0.;
  float fw=uFast.w>.5?max(max(fwidth(p.x),fwidth(p.y)),fwidth(p.z)):0.;   /* how many cells of this layer one pixel covers */
  for(int i=0;i<6;i++){ if(i>=oc) break; float k=1.-smoothstep(.5,1.,fw);   /* a layer finer than a pixel is its own average, .5 */
    if(k>0.) s+=a*mix(.5,mmN(p),k); else s+=a*.5;
    n+=a; p=p*2.03+vec3(1.7,9.2,3.1); fw*=2.03; a*=.5; } return s/n; }
/* flat noise that repeats: the lattice wraps every per cells, so a pattern built from it has no seam where it meets itself */
float mmNp(vec2 x,vec2 per,float s){ vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); vec2 a=mod(i,per), b=mod(i+1.,per);
  return mix(mix(mmH(vec3(a,s)),mmH(vec3(b.x,a.y,s)),f.x),mix(mmH(vec3(a.x,b.y,s)),mmH(vec3(b,s)),f.x),f.y); }
float mmFp(vec2 x,vec2 per,float s){ return mmNp(x,per,s)*.5+mmNp(x*2.,per*2.,s+3.)*.3+mmNp(x*4.,per*4.,s+7.)*.2; }
/* cells: x distance to the nearest centre, y to the second nearest, z a random number for the nearest cell */
vec3 mmV(vec3 x){ vec3 i=floor(x), f=fract(x); float d1=8., d2=8., id=0.;
  for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++) for(int c=-1;c<=1;c++){
    vec3 g=vec3(float(a),float(b),float(c)), o=mmH3(i+g), r=g+o-f; float d=dot(r,r);
    if(d<d1){ d2=d1; d1=d; id=o.x; } else if(d<d2) d2=d; }
  return vec3(sqrt(d1),sqrt(d2),id); }
`;
  const pattern = `
uniform int uPat; uniform vec4 uPatP,uPatF; uniform vec2 uPatR;
/* what a pattern says about one point: h height 0..1, m how much of the second colour, v a brightness factor, e glow 0..1,
   n a small tilt of the surface (flakes, sparkle), t 1 where the brushing direction turns a quarter (carbon weave) */
struct MMPat{ float h; float m; float v; float e; vec3 n; float t; };
MMPat mmPat0(){ MMPat P; P.h=.5; P.m=0.; P.v=1.; P.e=0.; P.n=vec3(0.); P.t=0.; return P; }
bool mmFlat(){ return uPat==1||uPat==6||uPat==10||uPat==11||uPat==15||uPat==24||(uPat>=26&&uPat<=28)||uPat>=31; }
/* the patterns laid out flat. u counts tiles (one tile is a metre at pattern size 1); uPatR is how many tiles there are before the
   surface meets itself, so every cell number wraps there and the two ends match. n3 is a fine solid noise for the grout. */
MMPat mmPat2(vec2 u,float n3){
  MMPat P=mmPat0(); float am=uPatP.y, va=uPatP.z;
  if(uPat==1){ /* brushed: long fine scratches along u */
    float a=mmNp(u*vec2(2.,46.),uPatR*vec2(2.,46.),3.), b=mmNp(u*vec2(5.,140.),uPatR*vec2(5.,140.),11.);
    float k=1.-smoothstep(.25,.7,fwidth(u.y)*140.);
    P.h=.5+(a-.5)*.2+(b-.5)*.12*k; P.v=1.+((a-.5)*.7+(b-.5)*.5*k)*.3*am; }
  else if(uPat==6){ /* brick: courses in running bond, mortar between */
    vec2 b=u*vec2(3.,6.), per=uPatR*vec2(3.,6.); float row=floor(b.y); b.x+=.5*mod(row,2.); vec2 f=fract(b), id=mod(floor(b),per);
    float w=.035+.05*am, d=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y)), mo=1.-smoothstep(w,w+.035,d);
    float r=mmH(vec3(id,7.)), g=mmFp(u*vec2(27.,54.)+r*9.,uPatR*vec2(27.,54.),2.);
    P.m=mo; P.v=mix(.78+.4*r,1.,mo)*(.9+.2*g); P.h=mix(.75+.2*g,.2+.2*g,mo); }
  else if(uPat==10){ /* tiles: square tiles, grout between */
    vec2 b=u*4.; vec2 f=fract(b), id=mod(floor(b),uPatR*4.); float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y)), w=.02+.03*am;
    float gr=1.-smoothstep(w,w+.02,d);
    P.m=gr; P.v=mix(.97+.06*mmH(vec3(id,3.)),.9+.2*n3,gr); P.h=mix(.6+.4*smoothstep(w,w+.09,d),.2,gr); }
  else if(uPat==11){ /* weave: threads over and under; variant 1: twill (denim), 2: satin */
    float th=va<1.5?48.:50.; vec2 b=u*th; vec2 id=floor(b), f=fract(b), fw=fwidth(b); float k=1.-smoothstep(.12,.9,max(fw.x,fw.y));
    float ov=va<.5?mod(id.x+id.y,2.):va<1.5?step(mod(id.x+id.y,4.),2.5):step(mod(id.x*2.+id.y,5.),3.5);
    float a=sin(f.x*3.14159), c=sin(f.y*3.14159), avg=va<.5?.5:va<1.5?.75:.8; /* too fine to see: the threads blend into their average */
    P.h=mix(.6,mix(c*(.55+.3*a),a*(.7+.3*c),ov),k); P.m=mix(1.-avg,1.-ov,k)*am;
    P.v=(.9+.14*P.h)*(.95+.1*mmNp(u*18.,uPatR*18.,1.)); }
  else if(uPat==15){ /* carbon: a 2 by 2 twill of flat tows; each tow reflects along its own fibres */
    vec2 b=u*28.; vec2 id=floor(b), f=fract(b); float ov=step(mod(id.x+id.y,4.),1.5);
    vec2 q=ov>.5?vec2(b.x*36.,id.y):vec2(b.y*36.,id.x), qp=ov>.5?uPatR*vec2(1008.,28.):uPatR.yx*vec2(1008.,28.);
    float fl=mmNp(q,qp,1.);
    P.t=ov; P.h=(ov>.5?sin(f.x*3.14159):sin(f.y*3.14159))*.6+fl*.2; P.m=(1.-ov)*am; P.v=.88+.24*fl; }
  else if(uPat==24){ /* scales: rows lying over one another, tips down; variant 1: feathers, 2: pointed scales */
    vec2 b=u*(va>.5&&va<1.5?vec2(6.,8.):vec2(10.,14.)), per=uPatR*(va>.5&&va<1.5?vec2(6.,8.):vec2(10.,14.));
    float r=floor(b.y), fy=b.y-r, bx=b.x+.5*mod(r,2.), x=fract(bx)-.5, ax=abs(x)*2.;
    float lo=va>1.5?ax*.95:va>.5?ax*ax*.9:1.-sqrt(max(1.-ax*ax,0.)), d=fy-lo, t=fy*.5;
    if(d<0.){ r-=1.; bx=b.x+.5*mod(r,2.); x=fract(bx)-.5; t=(fy+1.)*.5; }   /* past the tip: the row underneath shows */
    vec2 id=mod(vec2(floor(bx),r),per); float rn=mmH(vec3(id,5.));
    float rim=d<0.?smoothstep(.22,0.,-d):smoothstep(.12,.0,d);
    P.h=.95-t*.8+(n3-.5)*.06; P.m=clamp(rim*am*(d<0.?1.:.6)+(rn-.5)*.3*am,0.,1.); P.v=(.8+.4*rn)*(d<0.?1.-.35*rim:1.);
    if(va>.5&&va<1.5){ float sh=1.-smoothstep(.015,.05,abs(x)), ba=sin((t*2.+abs(x)*1.4)*70.), k=1.-smoothstep(.02,.08,max(fwidth(b.x),fwidth(b.y)));
      P.h+=sh*.12+ba*.05*k; P.v*=1.+ba*.12*k+sh*.25; } }
  else if(uPat==26){ /* mesh: wires over a dark backing; variant 0 chain-link diamonds, 1 honeycomb panel, 2 square mesh, 3 lace */
    float w=.03+.14*am, d;
    if(va<.5){ vec2 b=abs(fract(vec2(u.x+u.y,u.x-u.y)*7.)-.5); d=min(b.x,b.y); }
    else if(va<1.5){ vec2 q=u*7., s2=vec2(1.,1.75), a=mod(q,s2)-s2*.5, c=mod(q-s2*.5,s2)-s2*.5, g=abs(dot(a,a)<dot(c,c)?a:c);
      d=.5-max(g.x,dot(g,vec2(.5,.866))); }
    else if(va<2.5){ vec2 b=abs(fract(u*14.)-.5); d=min(b.x,b.y); }
    else { vec2 b=fract(u*5.)-.5; float r=length(b), a=atan(b.y,b.x); vec2 g=abs(fract(u*40.)-.5);
      d=min(abs(r-.3-.06*cos(a*8.)),abs(r-.13-.04*cos(a*4.))); d=min(d,min(g.x,g.y)*.45+.02); w*=.55; }
    P.m=smoothstep(w,w+.05,d); P.h=.9*(1.-P.m); P.v=.94+.12*n3; }
  else if(uPat==27){ /* ribs (five kinds): variant 0 round ribs, 1 standing seams, 2 curved roof tiles, 3 flat boards with grooves */
    if(va>3.5){ float f=fract(u.y*12.), g=1.-smoothstep(.0,.03,f-.62); P.h=g*(.45+.5*sin(clamp(f/.65,0.,1.)*3.14159)); P.m=(1.-g)*am; P.v=.95+.1*n3; }   /* 4 level slats */
    else if(va<.5){ float c=cos(u.x*16.*6.2831853)*.5+.5; P.h=c; P.m=(1.-c)*am; P.v=.95+.1*n3; }
    else if(va<1.5){ float f=abs(fract(u.x*4.)-.5), s1=1.-smoothstep(.02,.05,f); P.h=.3+s1*.6; P.m=s1*am; P.v=.96+.08*n3; }
    else if(va<2.5){ vec2 b=u*vec2(6.,5.), f=fract(b), id=mod(floor(b),uPatR*vec2(6.,5.)); float c=sin(f.x*6.2831853)*.5+.5;
      P.h=c*.6+(1.-f.y)*.4; P.m=(1.-smoothstep(.0,.07,1.-f.y))*am; P.v=(.78+.4*mmH(vec3(id,4.)))*(.7+.3*c); }
    else { vec2 b=vec2(u.x*6.,u.y); float f=fract(b.x), g=smoothstep(.0,.05,min(f,1.-f)), id=mod(floor(b.x),uPatR.x*6.);
      P.h=.2+.6*g; P.m=clamp((1.-g)+(mmNp(u*vec2(90.,3.),uPatR*vec2(90.,3.),id)-.5)*.8,0.,1.)*am; P.v=.88+.24*mmH(vec3(id,2.,9.)); } }
  else if(uPat==28){ /* armour: variant 0 welded plates with bolts, 1 add-on armour blocks, 2 track links */
    if(va<.5){ vec2 f=fract(u*2.), c=mod(floor(u*10.),5.), g=fract(u*10.)-.5; float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
      float we=1.-smoothstep(.012,.03,d), at=(c.x<.5||c.x>3.5||c.y<.5||c.y>3.5)?1.:0., bo=(1.-smoothstep(.2,.27,length(g)))*at;
      P.h=.5+bo*.35+we*(.2+.2*sin((u.x+u.y)*200.))+(n3-.5)*.08; P.m=clamp(we*.8+(1.-smoothstep(.0,.09,abs(length(g)-.29)))*at*.7,0.,1.)*am;
      P.v=.93+.14*mmH(vec3(mod(floor(u*2.),uPatR*2.),6.)); }
    else if(va<1.5){ vec2 b=u*vec2(4.,6.), f=fract(b); float d=min(min(f.x,1.-f.x)*1.5,min(f.y,1.-f.y)), e=smoothstep(.05,.14,d);
      float bo=1.-smoothstep(.07,.1,length(vec2(abs(f.x-.5)-.3,(f.y-.5)*.67)));
      P.h=e*.75+bo*.2; P.m=clamp(1.-e+bo*.5,0.,1.)*am; P.v=.9+.2*mmH(vec3(mod(floor(b),uPatR*vec2(4.,6.)),8.)); }
    else { vec2 b=u*vec2(2.,8.), f=fract(b); float ga=smoothstep(.02,.07,min(f.y,1.-f.y))*smoothstep(.01,.03,min(f.x,1.-f.x));
      float pad=smoothstep(.02,.05,.33-abs(f.y-.5))*smoothstep(.01,.03,.17-abs(abs(f.x-.5)-.24));
      P.h=ga*.4+pad*.5; P.m=clamp(1.-ga+pad*.6,0.,1.)*am; P.v=.85+.3*n3; } }
  else if(uPat==31){ /* grid: variant 0 thin glowing lines, 1 screen pixels, 2 solar cells */
    if(va<.5){ vec2 f=abs(fract(u*8.)-.5); float d=.5-max(f.x,f.y); P.e=1.-smoothstep(.02,.06,d); P.m=P.e; }
    else if(va<1.5){ vec2 b=u*30., f=abs(fract(b)-.5); float r=mmNp(u*5.,uPatR*5.,3.); P.e=(1.-smoothstep(.3,.42,max(f.x,f.y)))*(.25+1.1*r); P.m=1.-P.e; }
    else if(va>2.5){ vec2 b=u*vec2(1.,44.); float id=mod(floor(b.y),uPatR.y*44.), y=abs(fract(b.y)-.5), k=1.-smoothstep(.2,.7,fwidth(b.y)), h=mmH(vec3(id,7.,2.)), g=fract(u.x-uPatP.w*(.16+.12*h)+h*7.); g=exp(-g*9.)*smoothstep(0.,.02,g);   /* 3 light-carrying threads */
      float s=mix(.4,1.-smoothstep(.1,.42,y),k); P.e=s*(.22+.3*h+3.*g); P.m=1.-s; P.h=s; }
    else { vec2 f=fract(u*5.), g=fract(u*vec2(5.,60.)); float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y)), k=1.-smoothstep(.2,.6,fwidth(u.y)*60.);
      P.m=clamp(1.-smoothstep(.012,.025,d)+(1.-smoothstep(.01,.02,abs(abs(f.x-.5)-.18)))*.8+mix(.12,1.-step(.18,g.y),k)*.35,0.,1.)*am; P.h=.5; } }
  else if(uPat==32){ /* motif: variant 0 damask, 1 rug, 2 houndstooth, 3 dots, 4 argyle */
    if(va<.5){ vec2 b=u*vec2(4.,3.); b.x+=0.; vec2 f=fract(b)-.5, g=fract(b+.5)-.5; float r=length(f), a=atan(f.x,f.y), r2=length(g), a2=atan(g.x,g.y);
      float k=1.-smoothstep(.0,.025,r-(.24+.12*cos(a*4.)+.05*cos(a*12.))); k*=smoothstep(.0,.02,abs(r-.13)-.015);
      float l=1.-smoothstep(.0,.02,r2-(.13+.08*cos(a2*6.))); P.m=max(k,l)*am; P.h=.5+.25*P.m; }
    else if(va<1.5){ vec2 b=u*vec2(2.,3.), f=fract(b)-.5; float d=abs(f.x)+abs(f.y), z=floor(d*14.); vec2 g=fract(u*vec2(16.,24.))-.5;
      float bd=step(.43,max(abs(f.x),abs(f.y))); P.m=mix(step(.5,mmH(vec3(z,3.,1.))),step(abs(g.x)+abs(g.y),.3),max(bd,step(.6,d)))*am;
      P.v=.75+.5*mmH(vec3(z,8.,2.)); P.h=.4+n3*.5; }
    else if(va<2.5){ vec2 b=u*48., id=floor(b); float ov=step(mod(id.x+id.y,4.),1.5); P.m=(ov>.5?step(4.,mod(id.x,8.)):step(4.,mod(id.y,8.)))*am;
      P.h=.4+n3*.3+ov*.1; P.v=.95+.1*n3; }
    else if(va<3.5){ vec2 b=u*6.; b.x+=.5*mod(floor(b.y),2.); P.m=(1.-smoothstep(.2,.225,length(fract(b)-.5)))*am; P.h=.3+.5*(1.-smoothstep(.0,.24,length(fract(b)-.5))); }
    else if(va<4.5){ vec2 f=abs(fract(u*vec2(4.,3.))-.5), g=abs(fract(u*vec2(4.,3.)+.25)-.5); float ln=1.-smoothstep(.01,.025,abs(g.x-g.y));
      P.m=step(f.x+f.y,.5)*am; P.v=1.-.4*ln; P.h=.4+n3*.4; }
    else if(va<6.5){ float x=va<5.5?u.x*4.+u.y*4.:u.x*3., f=abs(fract(x)-.5), w=max(fwidth(x),.004); P.m=smoothstep(.25-w,.25+w,f)*am; }   /* 5 slanting bars, 6 upright bars */
    else if(va<7.5){ vec2 b=u*vec2(60.,40.), f=fract(b), id=mod(floor(b),uPatR*vec2(60.,40.)); float co=step(.05,abs(fract(u.x*3.)-.5)-.0)*step(abs(fract(u.x*3.)-.5),.45);
      float wd=step(.22,mmH(vec3(floor(id.x/2.),id.y,3.)))*step(.25,f.y)*step(f.y,.72)*step(.12,f.x), hd=step(.84,fract(u.y*2.));   /* 7 columns of print under a headline */
      P.m=mix(wd*co,step(.3,mmH(vec3(floor(u.x*24.),floor(u.y*2.),5.)))*step(.88,fract(u.y*2.))*step(fract(u.y*2.),.97),hd)*am; }
    else { vec2 b=u*8.; b.x+=.5*mod(floor(b.y),2.); float r=length(fract(b)-.5); P.h=.9-.7*(1.-smoothstep(.0,.42,r)); } }   /* 8 dimples */
  if(uSurf2.w>.5&&uPat>=24){ /* finer than the pixels: relief and colour ease into their average, so nothing shimmers */
    float fq=uPat==24?12.:uPat==26?(va<.5?14.:va<1.5?9.:va<2.5?14.:20.):uPat==27?(va<.5?16.:va<2.5?6.:va<3.5?8.:14.):uPat==28?14.:uPat==32?(va>7.5?8.:va>6.5?30.:va>1.5&&va<2.5?16.:4.):8.;
    float sz=max(length(dFdx(u)),length(dFdy(u)))*fq, k=1.-smoothstep(.12,.5,sz), av=uPat==26?.75:uPat==27?.5*am:P.m;
    P.h=mix(.5,P.h,k*k); P.m=mix(av,P.m,uPat==26||uPat==27?k:1.); }
  return P; }
/* the solid patterns: p is the point in the shape's own space */
MMPat mmPattern(vec3 p){
  MMPat P=mmPat0();
  float sc=uPatP.x, am=uPatP.y, va=uPatP.z, tm=uPatP.w; vec3 q=p*sc;
  vec3 V=uPatF.x>0.?mmV(q*uPatF.x):vec3(1.,1.,0.);
  float n1=uPatF.y>0.?mmF(q*uPatF.y,5):.5, n2=uPatF.z>0.?mmF(q*uPatF.z,3):.5, n3=uPatF.w>0.?mmN(q*uPatF.w):.5;
  if(uPat==2){ /* pitted: fine grain with small pits (cast metal, plaster, rubber, paper) */
    float pit=smoothstep(.34,.0,V.x)*step(.45,V.z);
    P.h=n1*.6+n3*.4-pit*1.6*am; P.m=clamp(pit*am*2.,0.,1.); P.v=.92+.16*n2; }
  else if(uPat==3){ /* patches: rust, patina, scale; the second colour spreads from the low spots */
    float k=(n1*.7+n2*.3)*1.15, a=1.-am; P.m=smoothstep(a-.1,a+.1,k);
    P.h=.45+P.m*(.2+.5*n3); P.v=1.+(n2-.5)*.6*P.m; }
  else if(uPat==4){ /* spangle: zinc crystals, each a little brighter or darker and tilted its own way */
    P.v=1.+(V.z-.5)*.5*am; P.n=(mmH3(vec3(V.z*91.,V.z*37.,1.))-.5)*.16*am; P.h=.5+.15*smoothstep(.0,.06,V.y-V.x); }
  else if(uPat==5){ /* speckle: blotchy stone with flecks (concrete, asphalt, granite); variant 1: big chips (terrazzo) */
    float th=1.-am*.8;
    float fl=va>.5?step(1.-am,V.z)*smoothstep(.02,.1,V.y-V.x):smoothstep(th,th+.12,V.z)*smoothstep(.55,.2,V.x);
    P.m=fl; P.v=(.86+.28*n1)*(va>.5?(.72+.56*fract(V.z*7.3)):1.);
    P.h=n1*.5+n3*.3-(va>.5?0.:.7*smoothstep(.8,1.,n2*1.3)*(1.-fl)); }
  else if(uPat==7){ /* veins: marble, jade, the white cracks inside ice */
    float t=dot(q,vec3(.8,.45,.3))+(n1-.5)*2.6+(n2-.5)*.5, v1=pow(1.-abs(sin(t*3.14159)),9.);
    float t2=dot(q,vec3(-.5,.9,1.3))+(n1-.5)*3.4+(n2-.5)*.9, v2=pow(1.-abs(sin(t2*3.14159)),18.)*.55;
    P.m=clamp((v1+v2)*am*1.5+(n1-.5)*.5*am,0.,1.); P.v=.94+.12*n2; P.h=.5-.3*P.m; }
  else if(uPat==8){ /* strata: layers laid down one on another (sandstone, slate, limestone) */
    float y=q.y*7.+(n1-.5)*5., band=mmN(vec3(y,3.7,1.3))*.6+mmN(vec3(y*3.1,9.1,4.))*.4;
    P.m=clamp((band-.5)*am*3.2+.5,0.,1.)*min(1.,am*2.); P.v=.92+.16*n2; P.h=band*.5+n3*.5; }
  else if(uPat==9){ /* wood: growth rings round the trunk, seen where the surface cuts them; variant 1: bamboo */
    float fib=mmN(vec3(q.x*70.,q.y*2.5,q.z*70.));
    if(va>.5){ float node=1.-smoothstep(.0,.035,abs(fract(q.y*.9+.3)-.5));
      P.m=clamp(node*.85+(fib-.35)*.6*am,0.,1.); P.h=.5+node*.4-fib*.2; P.v=.95+.1*n2; }
    else { vec2 c=q.xz+vec2(.37,.21); float r=length(c)*6.+(n1-.5)*2.4+q.y*.25, ring=fract(r);
      float late=smoothstep(.45,.9,ring)*(1.-smoothstep(.93,1.,ring));
      P.m=clamp(late*am*1.4+(fib-.5)*.35,0.,1.); P.v=.93+.14*n2; P.h=.5-late*.35+(fib-.5)*.3; } }
  else if(uPat==12){ /* fuzz: fibres standing up (felt, velvet, moss); variant 1: tufts (carpet, turf) */
    float tuft=va>.5?1.-smoothstep(.0,.75,V.x):n3;
    P.h=tuft*.6+n3*.4; P.m=clamp((n1-.5)*2.4*am+.5*am,0.,1.); P.v=.88+.24*mix(n3,tuft,.5);
    P.n=(mmH3(floor(q*uPatF.w))-.5)*.14; }
  else if(uPat==13){ /* leather: creases between raised cells, fine pores */
    float cr=1.-smoothstep(.0,.13,V.y-V.x); P.h=1.-cr*.7+(n3-.5)*.12; P.m=cr*am; P.v=.9+.2*n1; }
  else if(uPat==14){ /* flakes: metal flakes under a clear coat, each catching the light its own way */
    vec3 r=mmH3(floor(q*uPatF.w)+.5); P.n=(r-.5)*.8*am*step(.55,r.z); P.v=1.+(r.y-.5)*.35*am; }
  else if(uPat==16){ /* cracks: plates with gaps between (dried mud; lava, where the gaps glow) */
    float w=.05+.25*am, cr=1.-smoothstep(.0,w,V.y-V.x);
    P.e=pow(cr,1.5)*(.75+.25*sin(tm*1.3+V.z*40.))+.2*smoothstep(.45,.9,n2)*cr; P.m=cr; P.h=1.-cr; P.v=.85+.3*n1*(1.-cr); }
  else if(uPat==17){ /* grains: sand, soil, snow; variant 1 adds sparkle */
    P.h=n3*.55+n1*.45; P.m=smoothstep(.55,.8,mmN(q*uPatF.w*.61+7.))*am*1.5; P.v=.86+.28*n2;
    if(va>.5){ vec3 r=mmH3(floor(q*uPatF.w*1.7)); P.n=(r-.5)*.22*step(.9,r.z); } }
  else if(uPat==18){ /* bark: deep furrows running up the trunk */
    float f1=abs(mmN(vec3(q.x*5.+n1*2.,q.y*.9,q.z*5.+n1*2.))*2.-1.), rg=pow(f1,.6);
    P.h=rg*.8+n3*.2; P.m=(1.-rg)*am; P.v=.85+.3*n2; }
  else if(uPat==19){ /* ripples: a liquid surface, moving */
    float a=sin(q.x*5.+tm*1.1+n1*5.)+sin(q.z*4.3-tm*.9+n1*4.)+sin((q.x+q.z)*3.1+q.y*4.+tm*.7); P.h=.5+a*.24*am; }
  else if(uPat==20){ /* cells: beads pressed together (styrofoam); variant 1: granules (cork); 2: pores (bone, sponge) */
    float edge=smoothstep(.0,.22,V.y-V.x);
    if(va<.5){ P.h=edge*(1.-V.x*.6); P.v=.93+.1*edge; }
    else if(va<1.5){ P.h=edge*.7+n3*.3; P.m=step(1.-am*.75,V.z)*.9; P.v=.8+.4*fract(V.z*5.7); }
    else { float po=smoothstep(.32,.1,V.x)*step(.5,V.z); P.h=1.-po; P.m=clamp(po*am*2.,0.,1.); P.v=.94+.12*n1; } }
  else if(uPat==21){ /* stones: gravel, rounded stones packed together */
    float gap=1.-smoothstep(.02,.12,V.y-V.x); P.h=1.-smoothstep(.0,.75,V.x)-gap*.3;
    P.m=clamp(gap*.8+step(1.-am*.5,V.z)*.7,0.,1.); P.v=(.8+.4*fract(V.z*9.1))*(.92+.16*n3)*(1.-.35*gap); }
  else if(uPat==22){ /* stripes: an animal's; variant 1: broken and tapering (tiger) */
    float y=q.y*4.5+(n1-.5)*4.+sin(q.x*2.3+q.z*1.7)*.4, s1=abs(fract(y)-.5)*2., w=am*(.6+.8*n2);
    if(va>.5) w*=smoothstep(.25,.6,mmN(vec3(q.x*2.6,q.y*4.,q.z*2.6)+5.))*1.25;
    P.m=1.-smoothstep(w-.06,w+.06,s1); P.h=.4+n3*.4; P.v=.88+.24*n2; }
  else if(uPat==23){ /* spots: variant 0 round spots, 1 rosettes (leopard), 2 large blotches (cow) */
    if(va>1.5){ float th=.66-.32*am; P.m=smoothstep(th-.012,th+.012,n1*.88+n2*.12); }
    else { float d=V.x+(n2-.5)*.35, r=(.16+.34*am)*(.75+.5*V.z); P.m=1.-smoothstep(r-.03,r+.03,d);
      if(va>.5){ float in1=1.-smoothstep(r*.55-.03,r*.55+.03,d), br=smoothstep(.3,.42,mmN(q*9.+3.)); P.m*=(1.-in1)*br; P.v=1.-.22*in1; } }
    P.e=P.m; P.h=.4+n3*.4; P.v*=.9+.2*n2; }
  else if(uPat==25){ /* camo: hard-edged shapes in three tones (the third is the second colour's dark); variant 1: digital, 2: splinter */
    float a,b2; if(va>1.5){ a=V.z; b2=fract(V.z*7.3); P.m=step(1.-am,a); P.v=mix(1.,.45,step(.7,b2));
      if(va>2.5){ float ld=smoothstep(.03,.05,V.y-V.x); P.m*=ld; P.v=mix(.01,.75+.5*b2,ld); P.e=ld; P.h=1.-ld; } }   /* 3 leaded glass */
    else { vec3 c=va>.5?(floor(q*14.)+.5)/14.:q; a=mmF(c*uPatF.y,va>.5?4:3); b2=mmF(c*uPatF.y*1.15+17.,va>.5?4:3); float e=va>.5?.002:.012, th=.6-.2*am;
      P.m=smoothstep(th-e,th+e,a); P.v=mix(1.,.4,smoothstep(.57-e,.57+e,b2)); }
    P.h=.45+n3*.1; }
  else if(uPat==29){ /* wrinkles: folded hide; variant 1: warts */
    if(va>.5){ float w=(1.-smoothstep(.05,.5,V.x))*smoothstep(.25,.6,V.z); P.h=.3+w*.65+n3*.08; P.m=w*am; P.v=.85+.3*n1; }
    else { float c1=pow(1.-abs(mmN(q*vec3(6.,11.,6.)+n1*4.)*2.-1.),5.), c2=pow(1.-abs(mmN(q*vec3(19.,13.,19.)+n2*2.)*2.-1.),5.), c=clamp(c1+c2*.55,0.,1.);
      P.h=1.-c*.8+(n3-.5)*.1; P.m=c*am; P.v=.88+.24*n1; } }
  else if(uPat==30){ /* nebula: glowing cloud with stars; variant 1: lightning, 2: a turning vortex */
    if(va<.5){ float c=mmF(q*2.+vec3(n1,n2,n1)*2.6,5); vec3 sc3=q*22., st=mmH3(floor(sc3)); float sr=length(fract(sc3)-.5);
      P.e=pow(smoothstep(.4,.75,c),1.6)*.9+step(.965,st.x)*(1.-smoothstep(.08,.3,sr))*2.5; P.m=smoothstep(.35,.7,c)*am; }
    else if(va<1.5){ float r1=1.-abs(mmF(q*1.7+vec3(0.,tm*.15,0.),5)*2.-1.), r2=1.-abs(mmF(q*3.1+9.,4)*2.-1.); P.e=pow(r1,26.)+pow(r2,40.)*.5; P.m=P.e; }
    else if(va>3.5){ vec3 w=q+(vec3(mmN(q*1.9),mmN(q*1.9+5.),mmN(q*1.9+9.))-.5)*.7+(vec3(mmN(q*7.),mmN(q*7.+4.),mmN(q*7.+8.))-.5)*.12; vec3 A=mmV(w*2.6), B=mmV(w*6.5+3.);   /* 4 branching threads: a coarse net and a fine one that comes and goes */
      float k=smoothstep(.38,.62,n1), a=1.-smoothstep(.0,.05+.05*n2,A.y-A.x), b=(1.-smoothstep(.0,.1,B.y-B.x))*k; P.e=clamp(a*a+b*b*.45,0.,1.); P.m=smoothstep(.35,.7,n2)*am; P.h=.35+.25*n2+.5*P.e; }
    else if(va>2.5){ vec3 w=q*2.6; float c=0., s=1.; for(int i=0;i<3;i++){ w+=.55*sin(w.yzx*1.7+vec3(1.,2.3,4.1)*float(i)+tm*vec3(.5,-.42,.36)); vec3 z=abs(sin(w)); c+=pow(1.-min(z.x,min(z.y,z.z)),7.)*s; s*=.62; } P.e=pow(clamp(c*.62,0.,1.5),1.6); P.h=.5+.1*n1; }   /* 3 light on the floor of a pool */
    else { float r=length(q.xy)*2., a=atan(q.y,q.x); P.e=pow(.5+.5*sin(a*3.+r*9.-tm*1.5+n1*4.),2.)*(.4+n2); P.m=1.-P.e; } }
  return P; }
`;
  /* ---- the Parallax Texture Generator's parallax occlusion mapping (github: parallax-texture-generator, src/main.js), with this shader's names.
     V and L are the view and light directions in the texture's own frame (x along u, y along v, z out of the surface); depth is in tiles.
     uTex = depth, normal strength, height-map size in texels, the mip level where the relief has faded out
     uPom = method (0 normal map only, 1 offset, 2 steep, 3 occlusion, 4 relief), steps head-on, steps at grazing angles, self-shadow hardness (0 off)
     uWet = puddle water level, rain wetness, fine grain close up, occlusion strength        uCav = crevice shading put into the colour
     uTint = what the colour map is multiplied by to bring its average to the material's own colour (1 = as baked) ---- */
  const pom = `
uniform sampler2D uTAlb,uTNrm,uTOrh,uTH,uTCone; uniform vec4 uTex,uPom,uWet,uCone; uniform float uCav; uniform vec3 uTint;
vec2 mmGX,mmGY; float mmDep,mmFk,mmLod,mmPx,mmIt;
/* uTCone: a half-size map baked beside the heights. Red: how far across the map a ray may go for each unit it is above green, without meeting anything
   (uCone.x = that distance at red 1). Green: a level (in steps of uCone.y) no lower than anything around that texel. uCone.z: one and a half texels. */
float mmHt(vec2 uv){ return LK_STEP?textureLod(uTH,uv,mmLod).r:textureGrad(uTH,uv,mmGX,mmGY).r; }   /* the level is the same for the whole search: worked out once */
vec2 mmPom(vec2 uv,vec3 V,out float dh){
  dh=1.-mmHt(uv); int me=int(uPom.x+.5);
  if(me==0||mmDep<1e-4) return uv;
  if(me==1) return uv-V.xy*dh*mmDep;                               /* offset, limited */
  float n=max(2.,floor(mix(uPom.z,uPom.y,clamp(V.z,0.,1.))*mix(.3,1.,mmFk)));
  vec2 dv=V.xy/max(V.z,.15)*mmDep; float R=length(dv);                 /* how far the ray moves across the map on its way to the bottom */
  if(uFast2.y>.5) n=min(n,max(4.,ceil(R*uTex.z/mmPx*2.)));             /* never more than two steps for each pixel it crosses (mmPx: texels a pixel, the finer way) */
  float ld=1./n; vec2 du=dv/n, c=uv; float cur=0., d=dh;
  if(LK_JIT){ float j=.02+.96*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); c-=du*j; cur=ld*j; d=1.-mmHt(c); }   /* each pixel starts part of a step in: no step lines */
  for(int i=0;i<200;i++){ if(cur>=d||float(i)>=n) break; float m=1.;
    /* the first two steps may be long ones: as many whole steps as the cone map says are clear, so the same points are tested as without it */
    if(uFast.z>.5&&i<2&&mmLod<2.){ vec2 cn=textureLod(uTCone,c,0.).rg; float g=(1.-cur)-floor(cn.g*255.+.5)*uCone.y, c0=cn.r*uCone.x;
      if(g>0.&&c0>0.) m=max(1.,floor((c0*g*R/(R+c0)-uCone.z*exp2(max(mmLod,0.)))*n/max(R,1e-6))); }
    c-=du*m; d=1.-mmHt(c); cur+=ld*m; mmIt+=1.; }
  if(me==3){ vec2 pc=c+du; float af=d-cur, bf=(1.-mmHt(pc))-cur+ld, w=af/(af-bf+1e-6);   /* occlusion: the crossing, interpolated */
    c=mix(c,pc,w); dh=cur-ld*w; return c; }
  if(me==4){ vec2 dd=du; float dl=ld;                            /* relief: the crossing, by halving */
    for(int i=0;i<6;i++){ dd*=.5; dl*=.5; d=1.-mmHt(c); if(cur>d){ c+=dd; cur-=dl; } else { c-=dd; cur+=dl; } } }
  dh=cur; return c; }
float mmPomSh(vec2 uv,float h0,vec3 L){
  if(L.z<=0.) return 0.;
  if(mmDep<1e-4) return 1.;
  float n=floor((12.+20.*(1.-L.z))*mix(.4,1.,mmFk)); bool fast=uFast.y>.5;
  if(fast) n=clamp(floor(n*.4),5.,12.);                                /* fewer steps, each reading a level of the height map as wide as the step */
  float dh=(1.-h0)/n; if(dh<1e-4) return 1.;
  vec2 du=L.xy/max(L.z,.15)*mmDep*dh, p=uv+du; float hh=h0+dh, s=0., lw=max(mmLod,log2(length(du)*uTex.z+1e-6));
  for(int i=0;i<40;i++){ if(float(i)>=n||s>=1.) break; float df=(fast?textureLod(uTH,p,lw).r:mmHt(p))-hh;
    if(df>0.) s=max(s,df*uPom.w*(1.-float(i)/n)); p+=du; hh+=dh; }
  return 1.-clamp(s,0.,1.); }
/* one lay of the maps (weight w): where the view ray lands, then colour, normal, occlusion, roughness, self-shadow and puddle there */
struct MMS{ vec3 alb; vec3 n; float ao; float ro; float sh; float wet; float h; vec2 mg; };
void mmLay(inout MMS S,float w,vec2 uv,vec2 gx,vec2 gy,vec3 T,vec3 B,vec3 Ng,vec3 V,vec3 L){
  mmGX=gx; mmGY=gy; float lod=log2(max(length(gx),length(gy))*uTex.z+1e-8);
  mmLod=lod; mmPx=max(min(length(gx),length(gy))*uTex.z,1e-4); mmFk=1.-smoothstep(uTex.w,uTex.w+1.5,lod); mmDep=uTex.x*mmFk;   /* the relief fades out where the height map is seen small */
  vec3 Vt=normalize(vec3(dot(V,T),dot(V,B),max(dot(V,Ng),1e-3)));
  float dh; vec2 t=mmPom(uv,Vt,dh);
  vec4 a4=textureGrad(uTAlb,t,gx,gy), n4=textureGrad(uTNrm,t,gx,gy); vec3 a=a4.rgb, tn=n4.xyz*2.-1.; vec2 m2;
  if(uFast2.x>.5) m2=vec2(n4.a,a4.a); else m2=textureGrad(uTOrh,t,gx,gy).rg;   /* occlusion and roughness ride in the fourth channels: one read fewer */
  tn.xy*=uTex.y; float sh=1.;
  if(uPom.w>0.&&uPom.x>1.5){ vec3 Lt=normalize(vec3(dot(L,T),dot(L,B),dot(L,Ng))); if(Lt.z>0.) sh=mmPomSh(t,1.-dh,Lt); }
  float wet=uWet.x>0.?smoothstep(1.-uWet.x-.012,1.-uWet.x+.002,dh):0.;
  if(uSurf2.z<0.) S.mg+=textureGrad(uTOrh,t,gx,gy).ba*w;                  /* a texture with its own metal and glow maps */
  a*=uTint*(1.-min(.55,(1.-m2.r)*uCav));                              /* crevices a little darker, as scanned textures have them */
  S.alb+=a*w; S.n+=normalize(T*tn.x+B*tn.y+Ng*tn.z)*w; S.ao+=clamp(1.-(1.-m2.r)*uWet.w,0.,1.)*w; S.ro+=m2.g*w; S.sh+=sh*w; S.wet+=wet*w; S.h+=(1.-dh)*w; }
`;
  /* ---- the light: environment, key light, shadow ---- */
  const light = `
uniform samplerCube uEnv,uIrr; uniform float uEnvLod,uEnvI; uniform vec2 uEnvR;
uniform vec3 uKeyD,uKeyC; uniform float uKeySpec;
uniform sampler2DShadow uSh; uniform mat4 uShM; uniform vec4 uShP;
vec3 mmRot(vec3 d){ return vec3(d.x*uEnvR.x-d.z*uEnvR.y,d.y,d.x*uEnvR.y+d.z*uEnvR.x); }
vec3 mmEnv(vec3 d,float rough){ return textureLod(uEnv,mmRot(d),rough*uEnvLod).rgb*uEnvI; }
vec3 mmIrr(vec3 n){ return texture(uIrr,mmRot(n)).rgb*uEnvI; }
/* the key light's shadow: uShP = on, one texel, softness in texels, bias along the normal */
${MM_PLUS_GLSL.gobo}${MM_PHYS_GLSL.light}float mmShadow0(vec3 P,vec3 N){ if(uShP.x<.5) return 1.;
  vec4 s=uShM*vec4(P+N*uShP.w,1.); vec3 q=s.xyz/s.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
  const vec2 pk[12]=vec2[12](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),
    vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
  float lit=0., r=uShP.y*uShP.z, zc=q.z-.0012;
  if(uFast.x>.5){ /* four of the twelve, far apart, first: all lit or all dark settles it; in between, the other eight make the same sum as before */
    lit=texture(uSh,vec3(q.xy+pk[1]*r,zc))+texture(uSh,vec3(q.xy+pk[4]*r,zc))+texture(uSh,vec3(q.xy+pk[6]*r,zc))+texture(uSh,vec3(q.xy+pk[10]*r,zc));
    if(lit<=0.||lit>=4.) return lit*.25;
    for(int i=0;i<12;i++){ if(i==1||i==4||i==6||i==10) continue; lit+=texture(uSh,vec3(q.xy+pk[i]*r,zc)); }
    return lit/12.; }
  for(int i=0;i<12;i++) lit+=texture(uSh,vec3(q.xy+pk[i]*r,zc)); return lit/12.; }
float mmShadow(vec3 P,vec3 N){ return mmShadow0(P,N)*mmGo(P); }
`;
  /* the floor as a smooth surface sees it: its colour, its light and the shape's shadow at the spot the reflected ray lands on (one shadow read) */
  const ground = `
uniform vec4 uGndC,uGndP;
vec3 mmEnvP(vec3 P,vec3 d,float r){ vec3 e=mmEnv(d,r); if(uGndC.a<.5||d.y>-.004) return e;
  vec2 q=P.xz+d.xz*(max(P.y,0.)/-d.y); float R=length(q), k=smoothstep(uGndP.x,uGndP.x*.3,R)*smoothstep(0.,.04+r*.7,-d.y); if(k<=0.) return e;
  float sh=1.; if(uShP.x>.5){ vec4 s=uShM*vec4(q.x,.012,q.y,1.); vec3 v=s.xyz/s.w*.5+.5; if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.&&v.z<1.) sh=texture(uSh,vec3(v.xy,v.z-.0012)); }
  float oc=1.-.6*exp(-R*R*1.6); return mix(e,uGndC.rgb*(mmIrr(vec3(0.,1.,0.))*oc+uKeyC*max(uKeyD.y,0.)*sh*.3183099),k); }
`;
  const brdf = `
float mmD(float a,float nh){ float a2=a*a, d=nh*nh*(a2-1.)+1.; return a2/(3.14159265*d*d+1e-7); }
float mmVis(float a,float nv,float nl){ float a2=a*a, gv=nl*sqrt(nv*nv*(1.-a2)+a2), gl=nv*sqrt(nl*nl*(1.-a2)+a2); return .5/max(gv+gl,1e-5); }
float mmDa(float at,float ab,float th,float bh,float nh){ float a2=at*ab; vec3 v=vec3(ab*th,at*bh,a2*nh); float w=a2/max(dot(v,v),1e-7);
  return min(a2*w*w*.3183099,1e4); }
float mmVa(float at,float ab,float tv,float bv,float tl,float bl,float nv,float nl){
  float lv=nl*length(vec3(at*tv,ab*bv,nv)), ll=nv*length(vec3(at*tl,ab*bl,nl)); return min(.5/max(lv+ll,1e-5),10.); }
vec2 mmDfg(float r,float nv){ const vec4 c0=vec4(-1.,-.0275,-.572,.022), c1=vec4(1.,.0425,1.04,-.04); vec4 q=r*c0+c1;
  float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; return vec2(-1.04,1.04)*a+q.zw; }
float mmDc(float r,float nh){ float inv=1./max(r*r,1e-3), s2=max(1.-nh*nh,.0078125); return (2.+inv)*pow(s2,inv*.5)/6.2831853; }
float mmVn(float nv,float nl){ return clamp(1./(4.*(nl+nv-nl*nv)),0.,1.); }
/* a thin film: how much of each colour a film this thick (nanometres) reflects at this angle (two reflections half a wave apart) */
vec3 mmFilm(float c,float nm){ float ct=sqrt(1.-(1.-c*c)/1.7689); vec3 ph=16.7133*nm*ct/vec3(650.,532.,450.); return .5-.5*cos(ph); }
`;
  const vary = 'vec3 vP,vN,vO,vNo; ';
  const vs = head + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aT;
uniform mat4 uVP,uM; out ${vary}out vec4 vT; out vec2 vUv;${MM_PLUS_GLSL.move}invariant gl_Position;
void main(){ vec3 p=aP, n=aN; if(uMv.x>.5) mmMove(p,n,aT.xyz); vec4 w=uM*vec4(p,1.); vP=w.xyz; mat3 m=mat3(uM); vN=m*n; vNo=aN; vT=vec4(m*aT.xyz,aT.w); vUv=aUv; vO=uMv.w>.5?aO:aP; gl_Position=uVP*w; }`;
  const fs = head + `in ${vary}in vec4 vT; in vec2 vUv; out vec4 o;
uniform mat4 uVP,uM; uniform vec3 uEye; uniform vec2 uRes; uniform vec4 uMap;
uniform vec3 uBase,uBase2; uniform vec4 uSurf,uSurf2,uCoat,uSheen,uSss,uTrans,uAbsorb,uEmit,uFx;
uniform int uTexOn,uBackOn,uOut; uniform sampler2D uBack; uniform float uExpo;
${noise}${pattern}${pom}${light}${ground}${brdf}${MM_LOOK_GLSL.mat}${MM_EXTRA_GLSL.mat}${MM_MORE_GLSL.mat}${MM_PLUS_GLSL.mat}${MM_PLUS_GLSL.lay}
vec3 mmBump(vec3 N,float h){ vec3 dx=dFdx(vP), dy=dFdy(vP); float hx=dFdx(h), hy=dFdy(h);
  vec3 r1=cross(dy,N), r2=cross(N,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); return normalize(abs(det)*N-g); }
/* Fresnel, with the thin film's colours mixed in when the material has one */
vec3 mmFr(vec3 f0,float c){ vec3 F=f0+(1.-f0)*pow(1.-c,5.);
  if(uFx.y>0.&&LK_FILM) return mix(F,mmFilmC(F,f0,c,mmNm),mmFy);
  if(uFx.y>0.) F=mix(F,mmFilm(c,mmNm)*(.45+.55*pow(1.-c,3.)),mmFy); return F; }
/* light that went through the shape: in at the front (bent by ior), out at the back (bent again, or bounced inside if it cannot leave) */
vec3 mmThrough(vec3 N,vec3 V,float ior,float rough,out float d){
  d=.03; if(uAbsorb.a>.5) return mmEnvP(vP,-V,rough);
  vec3 t1=refract(-V,N,1./ior), N2=-N;
  if(uBackOn==1){ vec4 bk=texture(uBack,gl_FragCoord.xy/uRes); float df=length(uEye-vP);
    if(bk.a>0.){ d=max(bk.a-df,.03); N2=normalize(bk.xyz);
      vec4 c2=uVP*vec4(vP+t1*d,1.); vec4 b2=texture(uBack,c2.xy/c2.w*.5+.5); if(b2.a>0.) N2=normalize(b2.xyz); } }
  vec3 t2=refract(t1,-N2,ior); if(dot(t2,t2)<.01) t2=reflect(t1,-N2);
  return mmEnvP(vP+t1*d,t2,rough); }
/* a direction lying in the surface, as near to d as the surface allows */
vec3 mmFlatT(vec3 d,vec3 N){ vec3 t=d-N*dot(d,N); return t*inversesqrt(max(dot(t,t),1e-8)); }
void main(){
  vec3 V=normalize(uEye-vP); float side=gl_FrontFacing?1.:-1.; vec3 Ng=normalize(vN)*side;
  vec3 T0=normalize(vT.xyz-Ng*dot(vT.xyz,Ng)), B0=cross(Ng,T0)*vT.w*side;
  /* uMap = repeats along u, along v, tiles a metre, 1 when laid from three sides. From three sides: the shape's own x, y and z planes, each the
     right way round for the side it is seen from; the weights keep one lay nearly everywhere and blend only close to where two are equal. */
  bool tri=uMap.w>.5; vec2 uvm=vUv*uMap.xy, gmx=dFdx(uvm), gmy=dFdy(uvm);
  vec3 No=normalize(vNo)*side, sg=vec3(No.x<0.?-1.:1.,No.y<0.?-1.:1.,No.z<0.?-1.:1.), an=abs(No);
  vec3 tw=clamp((an-(max(an.x,max(an.y,an.z))-.14))/.14,0.,1.); tw/=tw.x+tw.y+tw.z;
  float km=uMap.z; vec3 dOx=dFdx(vO)*km, dOy=dFdy(vO)*km, Oq=vO*km;
  vec2 pX=vec2(-sg.x*Oq.z,Oq.y)+.37, pY=vec2(Oq.x,-sg.y*Oq.z)+.71, pZ=vec2(sg.z*Oq.x,Oq.y);
  mat3 M3=mat3(uM);
  vec3 TX=mmFlatT(M3*vec3(0.,0.,-sg.x),Ng), BX=mmFlatT(M3*vec3(0.,1.,0.),Ng), TY=mmFlatT(M3*vec3(1.,0.,0.),Ng), BY=mmFlatT(M3*vec3(0.,0.,-sg.y),Ng);
  vec3 TZ=mmFlatT(M3*vec3(sg.z,0.,0.),Ng), BZ=BX;
  MMPat pt=mmPat0();
  if(uTexOn!=1&&uPat!=0){
    if(mmFlat()){ float n3=uPatF.w>0.?mmN(vO*uPatP.x*uPatF.w):.5;
      if(!tri) pt=mmPat2(uvm,n3);
      else { MMPat a=mmPat2(pX,n3), b=mmPat2(pY,n3), c=mmPat2(pZ,n3);
        pt.h=a.h*tw.x+b.h*tw.y+c.h*tw.z; pt.m=a.m*tw.x+b.m*tw.y+c.m*tw.z; pt.v=a.v*tw.x+b.v*tw.y+c.v*tw.z;
        pt.t=tw.x>tw.y&&tw.x>tw.z?a.t:tw.y>tw.z?b.t:c.t; T0=mmFlatT(TX*tw.x+TY*tw.y+TZ*tw.z,Ng); B0=cross(Ng,T0); } }
    else pt=mmPattern(vO); }
  float hole=0.; if(LK_HOLE&&uTexOn!=1){ hole=pt.m; pt.m=0.; if(hole>.98) discard; }
  vec3 base=mix(uBase,uBase2,pt.m)*pt.v; float rough=mix(uSurf.y,uSurf2.x,pt.m), metal=mix(uSurf.x,uSurf2.y,pt.m), ao=1., psh=1., wet=0.; vec3 N=Ng;
  float gz=smoothstep(.03,.32,dot(Ng,V)); /* bumps fade out towards the silhouette, where a bump worked out from screen neighbours goes wild */
  vec3 hot=vec3(0.);
  if(uTexOn==1){ /* the baked maps */
    MMS S; S.alb=vec3(0.); S.n=vec3(0.); S.ao=0.; S.ro=0.; S.sh=0.; S.wet=0.; S.h=0.; S.mg=vec2(0.);
    if(!tri) mmLayR(S,1.,uvm,gmx,gmy,T0,B0,Ng,V,uKeyD);
    else {
      if(LK_HJOIN){ vec3 t2=clamp((an-(max(an.x,max(an.y,an.z))-.24))/.24,0.,1.);   /* where two lays meet the higher one shows: stones stay whole */
        if(max(t2.x,max(t2.y,t2.z))>=1.&&t2.x+t2.y+t2.z>1.001){ vec3 hh=vec3(-9.); if(t2.x>0.) hh.x=t2.x*1.5+textureGrad(uTH,pX,dOx.zy,dOy.zy).r; if(t2.y>0.) hh.y=t2.y*1.5+textureGrad(uTH,pY,dOx.xz,dOy.xz).r;
          if(t2.z>0.) hh.z=t2.z*1.5+textureGrad(uTH,pZ,dOx.xy,dOy.xy).r; tw=max(hh-(max(hh.x,max(hh.y,hh.z))-.2),0.)*step(1e-5,t2)*min(t2*8.,1.); tw/=max(tw.x+tw.y+tw.z,1e-5); } }
      if(tw.x>0.) mmLayR(S,tw.x,pX,vec2(-sg.x*dOx.z,dOx.y),vec2(-sg.x*dOy.z,dOy.y),TX,BX,Ng,V,uKeyD);
      if(tw.y>0.) mmLayR(S,tw.y,pY,vec2(dOx.x,-sg.y*dOx.z),vec2(dOy.x,-sg.y*dOy.z),TY,BY,Ng,V,uKeyD);
      if(tw.z>0.) mmLayR(S,tw.z,pZ,vec2(sg.z*dOx.x,dOx.y),vec2(sg.z*dOy.x,dOy.y),TZ,BZ,Ng,V,uKeyD); }
    base=S.alb; rough=clamp(S.ro,.03,1.); psh=S.sh; wet=S.wet; metal=uSurf2.z<0.?S.mg.x:uSurf2.z; N=normalize(S.n); mmHh=S.h;
    if(LK_HOLE){ hole=1.-smoothstep(uLkC.x*.5-.08,uLkC.x*.5+.08,textureGrad(uTH,uvm,gmx,gmy).r); if(hole>.98) discard; }
    ao=mix(S.ao,1.,uSss.a*.7);                                   /* light under the surface fills the hollows (snow, wax, marble) */
    hot=uSurf2.z<0.?base*S.mg.y*1.6:base*smoothstep(.03,.15,base.r-base.b*2.)*3.;            /* where the colour map itself is red-hot */
    /* a fine grain that only shows close up, where the maps run out of detail (rough surfaces only) */
    float px=max(length(dFdx(vP)),length(dFdy(vP))), gk=uWet.z*smoothstep(.0007,.00025,px)*smoothstep(.25,.7,rough)*(1.-wet);
    float gn=mmN(vO*900.)*.65+mmN(vO*2300.)*.35*smoothstep(.0003,.0001,px);
    if(uWet.z>0.){ N=normalize(mix(N,mmBump(N,gn*.00045*gk),gz)); base*=1.+(gn-.5)*.22*gk; }
    /* water: puddles in the low parts lie flat, dark and smooth; rain darkens and smooths everything a little */
    N=normalize(mix(N,Ng,wet)); base*=mix(1.,.6,uWet.y)*mix(1.,.42,wet); rough=mix(rough*mix(1.,.45,uWet.y),.03,wet); }
  if(uTexOn!=1&&uPat!=0&&uFx.w>0.) N=normalize(mix(Ng,mmBump(Ng,pt.h*uFx.w*.03),gz));
${MM_MORE_GLSL.first}${MM_PLUS_GLSL.first}
  if(LK_VARY) base*=1.+uLkA.z*(mmN(vO*1.25+3.)*.6+mmN(vO*2.9+8.)*.4-.5)*vec3(.62,.56,.46);
  if(LK_SKIN){ float px=max(length(dFdx(vO)),length(dFdy(vO))), k=1.-smoothstep(.004,.014,px); if(k>0.){ float po=smoothstep(.62,.9,mmN(vO*150.));   /* pores, and skin that is oilier in places */
      N=normalize(mix(N,mmBump(N,-po*.0013*k),gz)); rough*=1.+.35*po*k; } rough*=.82+.4*mmN(vO*4.+2.); }
  if(LK_WEAR) mmWear(vO,vUv,uTexOn==1?clamp(ao,0.,1.):pt.h,ao,Ng.y,base,rough,metal);
  float smC=0.; if(LK_SMUDGE){ vec3 sm=mmSmudge(vO,abs(vNo),Ng.y)*uLkA.y; smC=sm.x; rough+=(sm.x+sm.y*.12)*(1.-rough); if(uTrans.x<=0.){ base=mix(base,vec3(.42,.4,.37),sm.z*.16); metal*=1.-.16*sm.z; rough=mix(rough,.8,sm.z*.12); } }
${MM_EXTRA_GLSL.main}${MM_MORE_GLSL.under}
  vec3 Nb=N; if(dot(pt.n,pt.n)>0.) Nb=normalize(N+(T0*pt.n.x+B0*pt.n.y)*gz);
  rough=clamp(rough,.02,1.);
  vec3 ao3=vec3(ao); float fine=uCoat.z;                        /* 1: the finer light sums below */
  if(fine>.5){ vec3 nx=dFdx(Nb), ny=dFdy(Nb); float va=min((dot(nx,nx)+dot(ny,ny))*.25,.12);   /* a normal that turns within a pixel widens the highlight: less sparkle */
    rough=sqrt(sqrt(min(rough*rough*rough*rough+va*va*4.,1.)));
    ao3=max(ao3,((ao*(2.0404*base-.3324)+(.6417-4.7951*base))*ao+(2.7552*base+.6903))*ao); }   /* light bounced about in a hollow keeps its colour */
  float a=max(rough*rough,.0015), nv=max(dot(Nb,V),1e-4);
  vec3 f0=mix(vec3(uSurf.z*uSurf.w),base,metal), dif=base*(1.-metal); float trans=uTrans.x*(1.-metal)*bare;
  vec3 L=uKeyD, H=normalize(L+V); float nl=max(dot(Nb,L),0.), nh=max(dot(Nb,H),0.), vh=max(dot(V,H),0.);
  float sh=(uFast2.w>.5?smoothstep(-.12-.6*uSss.a,.2+.15*uSss.a,dot(Ng,L))*mmGo(vP):mmShadow(vP,Ng))*psh;   /* a shape with no hollows cannot shadow itself: no reads */ vec3 E=uKeyC*nl*sh, Fh=mmFr(f0,vh), Fv=mmFr(f0,nv);
  vec3 T=T0, B=B0; if(pt.t>.5){ T=B0; B=-T0; }
  /* how thick the shape is behind this pixel (for light under the surface and for tinting what comes through) */
  float thick=.03; if(uBackOn==1){ vec4 bk=texture(uBack,gl_FragCoord.xy/uRes); if(bk.a>0.) thick=max(bk.a-length(uEye-vP),.03); }
  /* key light: highlight (only for a small, sharp light: a soft box is in the environment cube already) and body colour */
  vec3 spec=vec3(0.);
  if(uKeySpec>0.){ if(abs(uFx.x)>.01){ float at=max(a*(1.+uFx.x),.0015), ab=max(a*(1.-uFx.x),.0015);
      spec=Fh*mmDa(at,ab,dot(T,H),dot(B,H),nh)*mmVa(at,ab,dot(T,V),dot(B,V),dot(T,L),dot(B,L),nv,nl); }
    else spec=Fh*mmD(a,nh)*mmVis(a,nv,nl); }
  float kd=1.-max(Fv.r,max(Fv.g,Fv.b));
  vec3 body=E*dif*.3183099*kd*(LK_ROUGH?mmRough(rough,nl,nv,dot(L,V)):1.)+dif*mmIrr(Nb)*ao3*kd;
  /* light under the surface: wraps past the shadow line and shines through thin parts */
  if(uSss.a>0.){ float w=uSss.a*(1.-metal)*bare; float wrap=max((dot(Nb,L)+.6)/1.6,0.);
    vec3 thru=uSss.rgb*exp(-thick*2.2*(1.05-uSss.rgb));
    if(LK_SKIN){ vec3 ws=vec3(.5,.2,.12), wl=max((vec3(dot(mix(Nb,Ng,.6),L),dot(mix(Nb,Ng,.25),L),dot(Nb,L))+ws)/(1.+ws),0.); wl*=mix(wl,vec3(1.),.35);   /* red light travels furthest in skin: a warm edge to every shadow */
      body=mix(body,dif*kd*(uKeyC*psh*(uFast2.w>.5?1.:mix(sh,1.,.25))*wl*.3183099+mmIrr(normalize(mix(Nb,Ng,.5)))*mix(vec3(ao),vec3(1.),vec3(.45,.15,.1))),w); }
    else body=mix(body,dif*kd*(uKeyC*sh*mix(nl,wrap,.7)*.3183099*mix(vec3(1.),uSss.rgb,.35*(1.-nl))+mmIrr(Nb)*ao),w);
    body+=w*dif*thru*(uKeyC*(max(dot(-Nb,L),0.)*.5+.5*pow(max(dot(V,-L),0.),3.))*.3183099+mmIrr(-Nb)*.45); }
  vec3 col=body;
  /* see-through: what is behind, bent, tinted by the distance inside; colours split a little in gems */
  if(trans>0.){ float d; vec3 tc;
    if(uTrans.w>0.){ float k=.012*uTrans.w; tc.r=mmThrough(Nb,V,uTrans.y*(1.-k),rough,d).r; tc.b=mmThrough(Nb,V,uTrans.y*(1.+k),rough,d).b;
      tc.g=mmThrough(Nb,V,uTrans.y,rough,d).g; }
    else tc=mmThrough(Nb,V,uTrans.y,rough,d);
    tc*=pow(max(uAbsorb.rgb,vec3(1e-4)),vec3(d/max(uTrans.z,.01)))*base;
    col=mix(col,tc*(1.-Fv),trans); }
  /* reflections of the room, bent along the brushing where there is any */
  vec3 Nr=Nb; if(abs(uFx.x)>.01){ vec3 ad=uFx.x>=0.?B:T, at2=cross(ad,V), an2=cross(at2,ad);
    Nr=normalize(mix(Nb,an2,abs(uFx.x)*clamp(5.*rough,0.,1.))); }
  vec2 dfg=mmDfg(rough,nv); vec3 Fe=uFx.y>0.?mix(f0*dfg.x+dfg.y,Fv,mmFy):f0*dfg.x+dfg.y;
  float so=clamp(pow(nv+ao,exp2(-16.*rough-1.))-1.+ao,0.,1.);
  vec3 Rr=reflect(-V,Nr);
  if(fine>.5){ vec3 ms=1.+f0*(1./max(dfg.x+dfg.y,.2)-1.); Fe*=ms; spec*=ms;   /* rough metal: the light that bounces twice is put back */
    float hz=clamp(1.+1.3*dot(Rr,Ng),0.,1.); so*=hz*hz; }                     /* no reflection from below the surface */
${MM_MORE_GLSL.lobe}
  col+=eR*Fe*so+E*spec*uKeySpec;${MM_MORE_GLSL.hair}${MM_PLUS_GLSL.kinds}
  /* cloth sheen */
  if(uSheen.r+uSheen.g+uSheen.b>0.) col+=(E*uSheen.rgb*mmDc(clamp(uSheen.a,.07,1.),nh)*mmVn(nv,nl)+mmIrr(Nb)*uSheen.rgb*pow(1.-nv,3.)*.7*ao)*(1.-wet)*bare;
  /* clear coat: its own sharp reflection on the smooth top surface; what is underneath loses that much light */
  if(uCoat.x>0.){ float cR=min(uCoat.y+smC,1.), ca=max(cR*cR,.0015), cv=max(dot(N,V),1e-4), cl=max(dot(N,L),0.), ch=max(dot(N,H),0.);
    float Fc=(.04+.96*pow(1.-vh,5.))*uCoat.x*bare, Fce=(.04+.96*pow(1.-cv,5.))*uCoat.x*bare;
    col=col*(1.-Fce)+uKeyC*cl*sh*Fc*mmD(ca,ch)*mmVis(ca,cv,cl)*uKeySpec+mmEnvP(vP,reflect(-V,N),cR)*Fce; }
  if(LK_GLINT) col+=bare*uKeyC*sh*smoothstep(0.,.15,nl)*uLkB.w*mmGlint(vO,Ng,H)*mix(vec3(1.),base*1.5,metal*.7+.2);
  /* glow: uEmit.a 0 all over, 1 in the pattern's cracks, 2 where the second colour is not. Under baked maps a masked glow follows the map's
     own hot colours instead (lava), as strong as the material's glow. */
  vec3 lum=uTexOn==1&&uEmit.a>.5?hot*(uSurf2.z<0.?uEmit.rgb:vec3(dot(uEmit.rgb,vec3(.5)))):uEmit.rgb*(uEmit.a<.5?1.:uEmit.a<1.5?pt.e:1.-pt.m); if(LK_FLOW) lum*=mmFlow(vO,uPatP.w); lum*=bare; col+=lum;${MM_PLUS_GLSL.glow}${MM_PHYS_GLSL.shape}${MM_MORE_GLSL.over}${MM_EXTRA_GLSL.end}
  if(uOut==1){ col*=uExpo; col=clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.); col=pow(col,vec3(1./2.2)); }
  if(uFast2.z>.5) col=vec3(mmIt);                               /* for measuring: the picture is the number of relief steps taken */
  o=vec4(col,uOut==1?1.:1.+max(lum.r,max(lum.g,lum.b))); if(LK_HOLE&&hole>0.) o.a=1.-hole;${MM_MORE_GLSL.out} }`; /* fourth channel: 1 + how much of this is the surface's own light (mm_sky.js: bloom) */
  /* the floor: a matte studio floor that takes the key light's shadow and a soft contact shade, and fades into the backdrop */
  const floorFs = head + `in vec3 vP; out vec4 o; uniform vec3 uEye,uFloorC; uniform vec4 uObj,uFloorP; uniform int uBgMode; uniform vec3 uBgC,uGlowC; uniform vec4 uGndP; uniform samplerCube uSky;
${light}
vec3 mmBg(vec3 d){ return uBgMode==0?texture(uSky,mmRot(d)).rgb*uEnvI:uBgMode==1?uBgC*(.55+.45*smoothstep(-.3,.6,d.y)):mmEnv(d,uFloorP.y); }
void main(){ vec3 V=normalize(uEye-vP), N=vec3(0.,1.,0.); float sh=mix(1.,mmShadow(vP,N),uFloorP.w), nl=max(uKeyD.y,0.);
  vec3 D=uObj.xyz-vP; float d=length(D); float occ=clamp(uObj.w*uObj.w/max(d*d,1e-3),0.,1.)*max(D.y/d,0.);
  float ao=1.-uFloorP.z*occ; vec3 col=uFloorC*(uGlowC*occ*1.6+mmIrr(N)*ao+uKeyC*nl*sh*.3183099);
  float fr=.04+.96*pow(1.-max(V.y,0.),5.); col+=mmEnv(reflect(-V,N),.6)*fr*.3*ao;
  float k=smoothstep(uFloorP.x,uFloorP.x*.3,length(vP.xz-uObj.xz)); o=vec4(mix(mmBg(-V),col,k),1.); }`;
  const floorVs = head + `layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec4 uObj; uniform float uSize; out vec3 vP;
void main(){ vP=vec3(aPos.x*uSize+uObj.x,0.,aPos.y*uSize+uObj.z); gl_Position=uVP*vec4(vP,1.); }`;
  /* the backdrop: the environment (blurred or sharp), or a plain colour */
  const bgFs = head + `uniform samplerCube uSky; in vec2 vUv; out vec4 o; uniform mat4 uIVP; uniform vec3 uEye,uBgC; uniform int uBgMode; uniform float uBgBlur;
${light}
void main(){ vec4 p=uIVP*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(p.xyz/p.w-uEye);
  o=vec4(uBgMode==0?texture(uSky,mmRot(d)).rgb*uEnvI:uBgMode==1?uBgC*(.55+.45*smoothstep(-.3,.6,d.y)):mmEnv(d,uBgBlur),1.); }`;
  /* the back of the shape: which way it faces and how far away it is (the see-through and subsurface maths read this) */
  const backFs = head + `in ${vary}in vec4 vT; in vec2 vUv; out vec4 o; uniform vec3 uEye;
void main(){ o=vec4(normalize(vN),length(uEye-vP)); }`;
  const depthFs = head + `in ${vary}in vec4 vT; in vec2 vUv; out vec4 o; void main(){ o=vec4(1.); }`;
  /* the finish (mm_look_glsl_shared.js): the floor for one room, the fuzz, the shadow map with holes, light through glass */
  const K = MM_LOOK_GLSL, fzHead = head + 'uniform int uTexOn; uniform vec4 uMap,uFz,uSheen,uSurf2; uniform vec3 uEye,uBase,uBase2;\n' + noise + pattern;
  const gl0 = (a, b) => K.mat.slice(K.mat.indexOf(a), K.mat.indexOf(b));
  const look = { floorFs: floorFs.slice(0, floorFs.indexOf('void main')).replace('uniform int uBgMode;', 'uniform int uBgMode; const int uKind=0;').replace(light, noise + light + gl0('/* one size of glitter', '/* glow that moves')) + K.floor,
    shellVs: head + K.shellVs, shellFs: fzHead + 'in vec3 vP,vN,vO,vNo; in vec2 vUv; in float vH; out vec4 o; uniform sampler2D uTAlb; uniform vec3 uTint;\n' + light + K.shellFs,
    holeFs: fzHead + 'in vec4 vT; in vec2 vUv; out vec4 o; uniform sampler2D uTH;\n' + K.holeFs, lmapVs: head + K.lmapVs, lmapFs: head + K.lmapFs, splatVs: head + K.splatVs, splatFs: head + K.splatFs };
  return { look, head, noise, pattern, pom, light, brdf, vs, fs, floorVs, floorFs, bgFs, backFs, depthFs, lib: noise + pattern + pom + light + brdf };
})();
