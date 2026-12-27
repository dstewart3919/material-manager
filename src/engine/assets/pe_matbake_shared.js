/* =====================================================================
   MATERIAL BAKER: any material of the library as a seamless tile (PE_MATBAKE). v222.   @after engine/assets/pe_matinfo_shared.js
   The Material Manager draws most materials with a shader of its own. This paints any of the 860 into plain texture maps that repeat without a
   seam, at their real size, for things that do not run that shader (the building generator, other engines, files).
   About a quarter of the library has a texture of the Parallax Texture Generator: those are baked with it. The rest are patterns: the ones that
   lie flat already wrap, and the solid ones (worked out in 3D) are drawn here by the same recipe from noise that wraps at the tile's edge.

   await PE_MATBAKE.bake(id, o) -> {id, name, size (texels), meters:[w,h] one tile covers, depth (m, from the lowest to the highest point), maps, ...}
     o.size 512 | o.seed 1 | o.damage 'cracked' 'scorched' 'wet' 'dirty' | o.amount 0..1 | o.face 'surface' 'inside' (what shows where it breaks)
     o.meters  how much one tile should cover (patterns only; rounded to whole repeats) | o.source 'pattern' (never the texture library) 'texture' (always, where it has one)
     maps      Uint8Array, four numbers a texel, first row at the bottom (v = 0), ready for texImage2D without a flip:
         color (sRGB) · normal (OpenGL kind, green up) · orm (occlusion, roughness, metal) · height (in all three) · glow (only when it glows in places)
         height16: Uint16Array, one number a texel
   await PE_MATBAKE.bakeInto(gl, id, o) -> the same, with tex:{color, normal, ormh} made in your own WebGL2 context (repeating, with mipmaps) and no maps:
     nothing is read back. ormh = occlusion, roughness, metal, height. o.srgb true: color is an SRGB8_ALPHA8 texture. The context's state is put back.
   PE_MATBAKE.damages · PE_MATBAKE.picture(maps, 'color') -> a canvas the right way up · PE_MATBAKE.free() lets go of its own context and workers
   Runs on a page or in a worker (OffscreenCanvas). Texture-library bakes use worker threads where there are any, with the same result without.
   ===================================================================== */
const PE_MATBAKE = (() => {
  const G = {}, DAMAGE = ['none', 'cracked', 'scorched', 'wet', 'dirty'], CRACK = { shatter: 1, splinter: 2, bend: 3, tear: 4 };
  const VS = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
  /* the solid patterns again, on a flat tile. uv 0..1 across it; uU how many pattern units it holds; every lattice has a whole number of cells */
  const TILE = `
uniform vec2 uU,uN; uniform float uSeed;
vec2 tL(float f){ return max(floor(f*uU+.5),1.); }
vec2 tL2(vec2 f){ return max(floor(f*uU+.5),1.); }
/* a lattice finer than the texels is only dust: it stops there */
float tN(vec2 uv,vec2 L,float s){ L=min(L,uN); return mix(.5,mmNp(uv*L,L,s+uSeed*7.),.9); }
float tNw(vec2 uv,vec2 L,vec2 w,float s){ return mix(.5,mmNp(uv*L+w,L,s+uSeed*7.),.9); }
float tF(vec2 uv,vec2 L,vec2 w,int oc,float s){ float a=.5,t=0.,n=0.; /* bent a little, so that large blotches do not line up with the lattice */
  w+=(vec2(mmNp(uv*L,L,s+61.+uSeed*7.),mmNp(uv*L,L,s+67.+uSeed*7.))-.5)*1.5; for(int i=0;i<6;i++){ if(i>=oc) break;
  t+=a*mmNp(uv*L+w*exp2(float(i)),L,s+float(i)*3.+uSeed*7.); n+=a; L*=2.; a*=.5; } return mix(.5,t/n,.9); }
vec3 tV(vec2 uv,vec2 L){ vec2 x=uv*L; vec3 i=vec3(floor(x),0.), f=vec3(fract(x),.5); float d1=8.,d2=8.,id=0.;
  for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++) for(int c=-1;c<=1;c++){ vec3 g=vec3(float(a),float(b),float(c)), k=i+g; k.xy=mod(k.xy,L); k.z+=uSeed*5.+9.;
    vec3 o=mmH3(k), r=g+o-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=o.x; } else if(d<d2) d2=d; }
  return vec3(sqrt(d1),sqrt(d2),id); }
MMPat tPat(vec2 uv){
  MMPat P=mmPat0(); float am=uPatP.y, va=uPatP.z; const float PI2=6.2831853;
  vec3 V=uPatF.x>0.?tV(uv,tL(uPatF.x)):vec3(1.,1.,0.);
  float n1=uPatF.y>0.?tF(uv,tL(uPatF.y),vec2(0.),5,1.):.5, n2=uPatF.z>0.?tF(uv,tL(uPatF.z),vec2(0.),3,40.):.5, n3=uPatF.w>0.?tN(uv,tL(uPatF.w),80.):.5;
  if(uPat==2){ float pit=smoothstep(.34,.0,V.x)*step(.45,V.z); P.h=n1*.6+n3*.4-pit*1.6*am; P.m=clamp(pit*am*2.,0.,1.); P.v=.92+.16*n2; }
  else if(uPat==3){ float k=(n1*.7+n2*.3)*1.15, a=1.-am; P.m=smoothstep(a-.1,a+.1,k); P.h=.45+P.m*(.2+.5*n3); P.v=1.+(n2-.5)*.6*P.m; }
  else if(uPat==4){ P.v=1.+(V.z-.5)*.5*am; P.n=(mmH3(vec3(V.z*91.,V.z*37.,1.))-.5)*.16*am; P.h=.5+.15*smoothstep(.0,.06,V.y-V.x); }
  else if(uPat==5){ float th=1.-am*.8, fl=va>.5?step(1.-am,V.z)*smoothstep(.02,.1,V.y-V.x):smoothstep(th,th+.12,V.z)*smoothstep(.55,.2,V.x);
    P.m=fl; P.v=(.86+.28*n1)*(va>.5?(.72+.56*fract(V.z*7.3)):1.); P.h=n1*.5+n3*.3-(va>.5?0.:.7*smoothstep(.8,1.,n2*1.3)*(1.-fl)); }
  else if(uPat==7){ vec2 a=max(floor(uU*vec2(.8,.45)+.5),vec2(1.,0.)), b=max(floor(uU*vec2(.5,.9)+.5),vec2(0.,1.));
    float t=dot(uv,a)+(n1-.5)*2.6+(n2-.5)*.5, v1=pow(1.-abs(sin(t*3.14159265)),9.), t2=dot(uv,vec2(-b.x,b.y))+(n1-.5)*3.4+(n2-.5)*.9, v2=pow(1.-abs(sin(t2*3.14159265)),18.)*.55;
    P.m=clamp((v1+v2)*am*1.5+(n1-.5)*.5*am,0.,1.); P.v=.94+.12*n2; P.h=.5-.3*P.m; }
  else if(uPat==8){ float k=tL2(vec2(1.,7.)).y, k2=k*3., w=(n1-.5)*5.; float band=mmNp(vec2(3.7,uv.y*k+w),vec2(64.,k),uSeed)*.6+mmNp(vec2(9.1,uv.y*k2+w*3.),vec2(64.,k2),uSeed+4.)*.4;
    P.m=clamp((band-.5)*am*3.2+.5,0.,1.)*min(1.,am*2.); P.v=.92+.16*n2; P.h=band*.5+n3*.5; }
  else if(uPat==9){ float fib=tN(uv,tL2(vec2(70.,2.5)),30.);
    if(va>.5){ float node=1.-smoothstep(.0,.035,abs(fract(uv.y*tL(.9).y+.3)-.5)); P.m=clamp(node*.85+(fib-.35)*.6*am,0.,1.); P.h=.5+node*.4-fib*.2; P.v=.95+.1*n2; }
    else { /* a board sawn along the trunk: rings as long lines that bow where the saw met them at a slant */
      float bow=tF(uv,tL2(vec2(1.2,.45)),vec2(0.),2,50.), r=uv.x*tL(6.).x+(bow-.5)*7.+(n1-.5)*.7, ring=fract(r), late=smoothstep(.45,.9,ring)*(1.-smoothstep(.93,1.,ring));
      P.m=clamp(late*am*1.4+(fib-.5)*.35,0.,1.); P.v=.93+.14*n2; P.h=.5-late*.35+(fib-.5)*.3; } }
  else if(uPat==12){ float tuft=va>.5?1.-smoothstep(.0,.75,V.x):n3; P.h=tuft*.6+n3*.4; P.m=clamp((n1-.5)*2.4*am+.5*am,0.,1.); P.v=.88+.24*mix(n3,tuft,.5); }
  else if(uPat==13){ float cr=1.-smoothstep(.0,.13,V.y-V.x); P.h=1.-cr*.7+(n3-.5)*.12; P.m=cr*am; P.v=.9+.2*n1; }
  else if(uPat==14){ vec2 L=min(tL(uPatF.w),uN); vec3 r=mmH3(vec3(mod(floor(uv*L),L),uSeed)+.5); P.n=(r-.5)*.8*am*step(.55,r.z); P.v=1.+(r.y-.5)*.35*am; }
  else if(uPat==16){ float w=.05+.25*am, cr=1.-smoothstep(.0,w,V.y-V.x); P.e=pow(cr,1.5)*(.75+.25*sin(V.z*40.))+.2*smoothstep(.45,.9,n2)*cr; P.m=cr; P.h=1.-cr; P.v=.85+.3*n1*(1.-cr); }
  else if(uPat==17){ P.h=n3*.55+n1*.45; P.m=smoothstep(.55,.8,tN(uv,tL(uPatF.w*.61),90.))*am*1.5; P.v=.86+.28*n2; }
  else if(uPat==18){ float f1=abs(tNw(uv,tL2(vec2(6.,.9)),vec2(n1*2.,0.),60.)*2.-1.), rg=pow(f1,.6); P.h=rg*.8+n3*.2; P.m=(1.-rg)*am; P.v=.85+.3*n2; }
  else if(uPat==19){ vec2 a=tL2(vec2(.8,.3)), b=tL2(vec2(.3,.7)); float s=sin(PI2*dot(uv,a)+n1*5.)+sin(PI2*dot(uv,vec2(-b.x,b.y))+n1*4.)+sin(PI2*dot(uv,vec2(a.x,-b.y))+n1*6.); P.h=.5+s*.16*am; }
  else if(uPat==20){ float edge=smoothstep(.0,.22,V.y-V.x);
    if(va<.5){ P.h=edge*(1.-V.x*.6); P.v=.93+.1*edge; }
    else if(va<1.5){ P.h=edge*.7+n3*.3; P.m=step(1.-am*.75,V.z)*.9; P.v=.8+.4*fract(V.z*5.7); }
    else { float po=smoothstep(.32,.1,V.x)*step(.5,V.z); P.h=1.-po; P.m=clamp(po*am*2.,0.,1.); P.v=.94+.12*n1; } }
  else if(uPat==21){ float gap=1.-smoothstep(.02,.12,V.y-V.x); P.h=1.-smoothstep(.0,.75,V.x)-gap*.3; P.m=clamp(gap*.8+step(1.-am*.5,V.z)*.7,0.,1.); P.v=(.8+.4*fract(V.z*9.1))*(.92+.16*n3)*(1.-.35*gap); }
  else if(uPat==22){ float y=uv.y*tL(4.5).y+(n1-.5)*4.+sin(PI2*uv.x*tL(.4).x)*.4, s1=abs(fract(y)-.5)*2., w=am*(.6+.8*n2);
    if(va>.5) w*=smoothstep(.25,.6,tN(uv,tL2(vec2(2.6,4.)),70.))*1.25; P.m=1.-smoothstep(w-.06,w+.06,s1); P.h=.4+n3*.4; P.v=.88+.24*n2; }
  else if(uPat==23){ if(va>1.5){ float th=.66-.32*am; P.m=smoothstep(th-.012,th+.012,n1*.88+n2*.12); }
    else { float d=V.x+(n2-.5)*.35, r=(.16+.34*am)*(.75+.5*V.z); P.m=1.-smoothstep(r-.03,r+.03,d);
      if(va>.5){ float in1=1.-smoothstep(r*.55-.03,r*.55+.03,d), br=smoothstep(.3,.42,tN(uv,tL(9.),71.)); P.m*=(1.-in1)*br; P.v=1.-.22*in1; } }
    P.e=P.m; P.h=.4+n3*.4; P.v*=.9+.2*n2; }
  else if(uPat==25){ if(va>1.5){ float a=V.z, b2=fract(V.z*7.3); P.m=step(1.-am,a); P.v=mix(1.,.45,step(.7,b2));
      if(va>2.5){ float ld=smoothstep(.03,.05,V.y-V.x); P.m*=ld; P.v=mix(.01,.75+.5*b2,ld); P.e=ld; P.h=1.-ld; } }
    else { vec2 g=tL(14.), c=va>.5?(floor(uv*g)+.5)/g:uv; float a=tF(c,tL(uPatF.y),vec2(0.),4,5.), b2=tF(c,tL(uPatF.y*1.15),vec2(0.),4,25.), e=va>.5?.002:.012, th=.6-.2*am;
      P.m=smoothstep(th-e,th+e,a); P.v=mix(1.,.4,smoothstep(.57-e,.57+e,b2)); }
    P.h=.45+n3*.1; }
  else if(uPat==29){ if(va>.5){ float w=(1.-smoothstep(.05,.5,V.x))*smoothstep(.25,.6,V.z); P.h=.3+w*.65+n3*.08; P.m=w*am; P.v=.85+.3*n1; }
    else { float c1=pow(1.-abs(tNw(uv,tL2(vec2(6.,11.)),vec2(n1*4.),72.)*2.-1.),5.), c2=pow(1.-abs(tNw(uv,tL2(vec2(19.,13.)),vec2(n2*2.),73.)*2.-1.),5.), c=clamp(c1+c2*.55,0.,1.);
      P.h=1.-c*.8+(n3-.5)*.1; P.m=c*am; P.v=.88+.24*n1; } }
  else if(uPat==30){ if(va<.5){ float c=tF(uv,tL(2.),vec2(n1,n2)*2.6,5,74.); vec2 L=tL(22.), x=uv*L; vec3 st=mmH3(vec3(mod(floor(x),L),3.)); float sr=length(fract(x)-.5);
      P.e=pow(smoothstep(.4,.75,c),1.6)*.9+step(.965,st.x)*(1.-smoothstep(.08,.3,sr))*2.5; P.m=smoothstep(.35,.7,c)*am; }
    else if(va<1.5){ float r1=1.-abs(tF(uv,tL(1.7),vec2(0.),5,75.)*2.-1.), r2=1.-abs(tF(uv,tL(3.1),vec2(0.),4,76.)*2.-1.); P.e=pow(r1,26.)+pow(r2,40.)*.5; P.m=P.e; }
    else { P.e=pow(.5+.5*sin(PI2*dot(uv,tL2(vec2(1.,2.)))+n1*9.),2.)*(.4+n2); P.m=1.-P.e; } }
  return P; }
uniform vec3 uA,uB; uniform vec4 uS; uniform float uGl;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
vec2 hi(float h){ float v=floor(clamp(h,0.,1.)*65535.+.5), a=floor(v/256.); return vec2(a,v-a*256.)/255.; }
void main(){ vec3 c=vec3(0.),n=vec3(0.); vec4 s=vec4(0.);
  for(int i=0;i<4;i++){ vec2 uv=fract((gl_FragCoord.xy+vec2(float(i&1),float(i>>1))*.5-.25)/uN); MMPat p;
    if(uPat==0) p=mmPat0(); else if(mmFlat()) p=mmPat2(uv*uU,tN(uv,max(tL(uPatF.w),1.),80.)); else p=tPat(uv);
    c+=clamp(mix(uA,uB,clamp(p.m,0.,1.))*p.v,0.,1.); n+=p.n; s+=vec4(clamp(p.h,0.,1.),clamp(mix(uS.x,uS.z,p.m),0.,1.),clamp(mix(uS.y,uS.w,p.m),0.,1.),uGl<.5?1.:uGl<1.5?p.e:1.-p.m); }
  o0=vec4(pow(c*.25,vec3(1./2.2)),clamp(s.w*.25,0.,1.)); o1=vec4(hi(s.x*.25),s.y*.25,s.z*.25); o2=vec4(clamp(n.xy*.125+.5,0.,1.),0.,1.); }`;
  /* the tile finished: slopes and occlusion from the heights, and damage laid over it in real sizes. Everything wraps */
  const FIN = `
uniform sampler2D uT0,uT1,uT2; uniform vec2 uN,uM; uniform vec4 uD,uK; uniform float uSeed,uHasN,uLin; uniform vec3 uBare;
vec2 swp(vec2 v){ return uK.w>.5?v.yx:v; }
/* uM metres; uD depth (m), damage kind, amount, how it cracks; uK wood 1, upright 1, porous 0..1, boards run across 1 */
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; layout(location=3) out vec4 o3;
vec2 ml(float cell){ return max(floor(uM/cell+.5),1.); }
vec2 ml2(vec2 cell){ return max(floor(uM/cell+.5),1.); }
float dN(vec2 uv,vec2 L,float s){ return mmNp(uv*L,L,s+uSeed*11.); }
float dF(vec2 uv,vec2 L,float s){ return mmFp(uv*L,L,s+uSeed*11.); }
/* cells on a flat lattice: distance to the border between the two nearest, and a number for the cell */
vec2 dV(vec2 x,vec2 L,float s){ vec2 i=floor(x),f=fract(x),mg=vec2(0.),mr=vec2(0.); float d=9.,id=0.;
  for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 g=vec2(float(a),float(b)); vec3 h=mmH3(vec3(mod(i+g,L),s+uSeed*11.)); vec2 r=g+h.xy*.8+.1-f; float q=dot(r,r); if(q<d){ d=q; mr=r; mg=g; id=h.z; } }
  d=9.; for(int a=-2;a<=2;a++) for(int b=-2;b<=2;b++){ vec2 g=mg+vec2(float(a),float(b)); vec2 r=g+mmH3(vec3(mod(i+g,L),s+uSeed*11.)).xy*.8+.1-f; vec2 e=r-mr; if(dot(e,e)>1e-5) d=min(d,dot(.5*(mr+r),normalize(e))); }
  return vec2(d,id); }
float px(){ return max(uM.x/uN.x,uM.y/uN.y); }
/* x how far the surface is pushed in (m), y the crack or burn itself, z softer surroundings */
vec3 dmg(vec2 uv){ int k=int(uD.y+.5), st=int(uD.w+.5); float am=uD.z; vec3 r=vec3(0.);
  if(k==1){
    if(st==1){ /* glass and glaze: sharp shards, big ones broken again into small */
      vec2 L=ml(.16); vec2 a=dV(uv*L,L,1.), L2=ml(.055), b=dV(uv*L2,L2,2.); float w=max(.0012,px()*.8), c=1.-smoothstep(w*.5,w*1.6,a.x*.16), e=(1.-smoothstep(w*.4,w*1.3,b.x*.055))*step(1.-am*.8,a.y);
      r=vec3(.0012*max(c,e),max(c,e*.8),step(1.-am*.8,a.y)*.25); }
    else if(st==2){ /* wood: splits along the grain */
      float s=0.; for(int i=0;i<2;i++){ float q=float(i); vec2 L=ml2(swp(vec2(.09-.045*q,1.4-.5*q))), wv=swp(vec2((dN(uv,ml2(swp(vec2(.3,.25))),9.)-.5)*.012,0.))/uM; float n=dN(uv+wv,L,20.+q*7.), w=(.03+.03*am)*(1.-.4*q), g=smoothstep(.62-.4*am,.8-.4*am,dN(uv,ml2(swp(vec2(.12,.5))),31.+q)); s=max(s,(1.-smoothstep(w*.3,w,abs(n-.5)))*g); }
      r=vec3(.005*s,s,s*.3); }
    else if(st==3){ /* metal: dents and scratches down to the bare metal */
      float d=smoothstep(.62-.18*am,.86,dF(uv,ml(.22),40.)); vec2 L=ml(.35),x=uv*L; float s=0.; for(int i=0;i<3;i++){ float q=float(i); vec3 h=mmH3(vec3(mod(floor(x),L),50.+q+uSeed)); vec2 f=fract(x)-.5; float an=h.x*3.14159; vec2 t=vec2(cos(an),sin(an)); float al=dot(f,t),ac=dot(f,vec2(-t.y,t.x))+(h.y-.5)*.4;
        float w=max(.0025,px()*2.); s=max(s,(1.-smoothstep(w,w*2.2,abs(ac)))*smoothstep(.36,.2,abs(al))*step(h.z,am)); }
      r=vec3(.008*d+.0003*s,max(s,smoothstep(.8,.95,dN(uv,ml(.02),44.))*d),d); }
    else if(st==4){ /* cloth and skins: worn thin, then torn */
      float n=dF(uv,ml(.16),60.), t=smoothstep(.80-.3*am,.84-.3*am,n), f=smoothstep(.70-.3*am,.82-.3*am,n); r=vec3(.003*t,t,f); }
    else { /* masonry, plaster, concrete, plastic: wandering cracks with crumbled edges */
      vec2 wv=vec2(dF(uv,ml(.12),70.),dF(uv,ml(.12),71.))-.5; vec2 L=ml(.42); float c=0.,z=0.;
      vec2 a=dV(uv*L+wv*.55,L,3.); float g=smoothstep(.75-.75*am,.95-.6*am,dF(uv,ml(.5),72.)+.25), w=max(.0035*(.4+dN(uv,ml(.05),73.)*1.4),px()*.9); c=(1.-smoothstep(w*.45,w*1.5,a.x*.42))*g; z=(1.-smoothstep(0.,.03,a.x*.42))*g;
      vec2 L2=ml(.15), b=dV(uv*L2+wv*.4,L2,4.); float g2=smoothstep(.95-.6*am,1.1-.6*am,dF(uv,ml(.35),74.)+.2); c=max(c,(1.-smoothstep(w*.3,w*1.1,b.x*.15))*g2*.8);
      float ch=smoothstep(.5,.62,dF(uv,ml(.025),75.))*z*smoothstep(.2,.9,am); r=vec3(.006*c+.0035*ch,c,max(z*.35,ch)); } }
  else if(k==2){ float n=dF(uv,ml(.55),80.)*.75+dF(uv,ml(.09),81.)*.25, a=1.-am; float ch=smoothstep(a*.72+.08,a*.72+.30,n); float al=0.;
    if(uK.x>.5){ vec2 L=ml2(swp(vec2(.035,.055))); al=(1.-smoothstep(.02,.14,dV(uv*L,L,8.).x))*smoothstep(.5,1.,ch); } r=vec3(.004*al,ch,smoothstep(a*.72-.12,a*.72+.1,n)); }
  else if(k==3){ float n=dF(uv,ml(.6),90.); r=vec3(0.,smoothstep(.75-.9*am,1.-.75*am,n+.2),0.); }
  else if(k==4){ float n=dF(uv,ml(.5),95.)*.7+dF(uv,ml(.07),96.)*.3, s=uK.y>.5?dF(uv,ml2(vec2(.05,1.1)),97.)*.6+dN(uv,ml2(vec2(.018,.6)),98.)*.4:n; r=vec3(0.,smoothstep(.72-.5*am,1.-.4*am,n*.55+s*.45+.12),n); }
  return r; }
float hAt(ivec2 p){ vec4 t=texelFetch(uT1,ivec2(mod(vec2(p),uN)),0); return (t.r*65280.+t.g*255.)/65535.; }
vec2 hi(float h){ float v=floor(clamp(h,0.,1.)*65535.+.5), a=floor(v/256.); return vec2(a,v-a*256.)/255.; }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec2 uv=gl_FragCoord.xy/uN, tx=uM/uN; vec4 t0=texelFetch(uT0,p,0),t1=texelFetch(uT1,p,0),t2=texelFetch(uT2,p,0);
  float h=hAt(p), D=uD.x, rough=t1.b, metal=t1.a; vec3 col=pow(t0.rgb,vec3(2.2)); vec2 g;
  if(uHasN>.5){ vec3 n=t2.xyz*2.-1.; g=-n.xy/max(n.z,.15); } else g=vec2(hAt(p+ivec2(1,0))-hAt(p-ivec2(1,0)),hAt(p+ivec2(0,1))-hAt(p-ivec2(0,1)))*.5*D/tx-(t2.xy*2.-1.)*2.;
  float occ; if(uHasN>.5) occ=t2.a; else { float r=max(2.,uN.x*.012),a=0.; for(int i=0;i<12;i++){ float an=float(i)*2.39996,q=r*sqrt((float(i)+.5)/12.); a+=max(0.,hAt(p+ivec2(round(vec2(cos(an),sin(an))*q)))-h); } occ=1.-clamp(a/12.*D/(r*max(tx.x,tx.y))*2.2,0.,.8); }
  float dh=0.; int k=int(uD.y+.5);
  if(k>0){ vec3 d=dmg(uv); vec2 e=1./uN; float dx=dmg(uv+vec2(e.x,0.)).x-dmg(uv-vec2(e.x,0.)).x, dy=dmg(uv+vec2(0.,e.y)).x-dmg(uv-vec2(0.,e.y)).x; g-=vec2(dx,dy)*.5/tx; dh=d.x; int st=int(uD.w+.5);
    if(k==1){ if(st==1){ col=mix(col,mix(col,vec3(.85),.55),d.y); col*=1.-.08*d.z; rough=mix(rough,.45,d.y); }
      else if(st==3){ col=mix(col,uBare,d.y*.8); metal=mix(metal,1.,d.y*.8); rough=mix(rough,.38,d.y*.8); }
      else if(st==4){ col=mix(col,col*1.25+.02,d.z*.5); col*=1.-.85*d.y; rough=mix(rough,1.,d.z); }
      else if(st==2){ col*=1.-.8*d.y; rough=mix(rough,.95,d.y); }
      else { col=mix(col,uBare,d.z*.7); col*=1.-.85*d.y; rough=mix(rough,.95,max(d.y,d.z)); metal*=1.-max(d.y,d.z); }
      occ*=1.-.6*d.y; }
    else if(k==2){ vec3 br=col*vec3(.42,.27,.16); col=mix(col,br,d.z*.85); vec3 ash=mix(vec3(.012,.011,.010),vec3(.10,.095,.09),dF(uv,ml(.03),83.)*.5); col=mix(col,ash,d.y*.96); rough=mix(rough,.96,max(d.y,d.z*.5)); metal*=1.-.75*d.y; occ*=1.-.35*d.x/.004; }
    else if(k==3){ float w=d.y, lo=smoothstep(.6,.25,h)*step(.0005,D)*w; col*=mix(1.,mix(.92,.42,uK.z),w); rough=mix(rough,mix(.07,.22,uK.z),w); rough=mix(rough,.03,lo); g*=1.-.55*w-.4*lo; }
    else if(k==4){ float c=clamp((1.-occ)*1.6,0.,1.), w=clamp(d.y*.85+c*uD.z*1.3*(.4+d.z),0.,1.)*mix(.75,1.,uD.z); vec3 di=mix(vec3(.060,.045,.032),vec3(.17,.14,.105),dF(uv,ml(.04),99.)); col=mix(col,mix(col*.5,di,.72),w); rough=mix(rough,.94,w); metal*=1.-.8*w; } }
  float H=D>1e-6?clamp(h-dh/max(D,.004),0.,1.):.5; vec3 n=normalize(vec3(-g,1.)); col=clamp(col,0.,1.);
  o0=vec4(uLin>.5?col:pow(col,vec3(1./2.2)),1.); o1=vec4(n*.5+.5,1.); o2=vec4(occ,rough,metal,H); o3=vec4(hi(H),t0.a*(k==2?1.-dmg(uv).y:1.),1.); }`;
  const flat = () => {
    const f = PE_MAT_GLSL.fs, a = f.indexOf('float mmH(vec3 p){'), b = f.indexOf('/* the solid patterns:');
    return '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\nconst vec4 uFast=vec4(0.),uFast2=vec4(0.),uSurf2=vec4(0.);\n' + f.slice(a, b);
  };
  const ctxs = new WeakMap();
  /* the two programs and the empty vertex list, once for each context */
  const kit = gl => {
    let K = ctxs.get(gl);
    if (K && gl.isProgram(K.base.p))
      return K;
    const make = fs => {
      const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        gl.attachShader(p, o);
        return o;
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw new Error('material baker: ' + (gl.getShaderInfoLog(sh[1]) || gl.getProgramInfoLog(p) || 'the graphics context was lost').slice(0, 300));
      sh.forEach(o => gl.deleteShader(o));
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const a = gl.getActiveUniform(p, i);
        u[a.name] = [gl.getUniformLocation(p, a.name), a.type];
      }
      return { p, u };
    };
    const head = flat();
    K = { base: make(head + TILE), fin: make(head + FIN), vao: gl.createVertexArray() };
    ctxs.set(gl, K);
    return K;
  };
  const set = (gl, X, U) => {
    gl.useProgram(X.p);
    for (const k in U) {
      const L = X.u[k], v = U[k];
      if (!L)
        continue;
      if (L[1] === gl.INT || L[1] === gl.SAMPLER_2D)
        gl.uniform1i(L[0], v);
      else if (L[1] === gl.FLOAT)
        gl.uniform1f(L[0], v);
      else
        gl['uniform' + v.length + 'fv'](L[0], v);
    }
  };
  const own = () => {
    if (G.gl && !G.gl.isContextLost())
      return G.gl;
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(4, 4) : document.createElement('canvas');
    G.gl = c.getContext('webgl2', { antialias: false, depth: false, alpha: true, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!G.gl)
      throw new Error('material baker: this browser gave no WebGL2 context');
    return G.gl;
  };
  /* what a caller's context had set, put back when the bake is done */
  const keep = gl => {
    const B = [], A = gl.getParameter(gl.ACTIVE_TEXTURE);
    for (let i = 0; i < 3; i++) {
      gl.activeTexture(gl.TEXTURE0 + i);
      B.push([gl.getParameter(gl.TEXTURE_BINDING_2D), gl.getParameter(gl.SAMPLER_BINDING)]);
      gl.bindSampler(i, null);
    }
    const S = { p: gl.getParameter(gl.CURRENT_PROGRAM), v: gl.getParameter(gl.VERTEX_ARRAY_BINDING), d: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), r: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), w: gl.getParameter(gl.VIEWPORT), m: gl.getParameter(gl.COLOR_WRITEMASK),
      fl: gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pm: gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL), al: gl.getParameter(gl.UNPACK_ALIGNMENT), pb: gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING), pk: gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING) };
    const E = [gl.BLEND, gl.CULL_FACE, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.RASTERIZER_DISCARD, gl.SAMPLE_COVERAGE, gl.SAMPLE_ALPHA_TO_COVERAGE].filter(e => gl.isEnabled(e));
    E.forEach(e => gl.disable(e));
    gl.colorMask(true, true, true, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    return () => {
      E.forEach(e => gl.enable(e));
      B.forEach(([t, s], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.bindSampler(i, s);
      });
      gl.activeTexture(A);
      gl.useProgram(S.p);
      gl.bindVertexArray(S.v);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, S.d);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.r);
      gl.viewport(...S.w);
      gl.colorMask(...S.m);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, S.fl);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, S.pm);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, S.al);
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, S.pb);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, S.pk);
    };
  };
  const texOf = (gl, N, data, fmt) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt || gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return t;
  };
  const draw = (gl, K, N, out) => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    out.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(out.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    gl.viewport(0, 0, N, N);
    gl.bindVertexArray(K.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return f;
  };
  /* ---- the Parallax Texture Generator, on worker threads or here ---- */
  const local = msg => {
    if (!G.port) {
      G.port = {};
      G.out = [];
      PTG_ALL.make(G.port, m => G.out.push(m));
    }
    G.out.length = 0;
    G.port.onmessage({ data: msg });
    const r = G.out.pop();
    if (!r || r.error)
      throw new Error(r ? r.error : 'the texture library gave no answer');
    return r;
  };
  const pool = () => {
    if (G.wk || G.noWorker || typeof Worker === 'undefined')
      return G.wk;
    try {
      const url = URL.createObjectURL(new Blob([PTG_ALL.src()], { type: 'text/javascript' })), W = G.wk = { list: [], waits: new Map(), id: 0 };
      const n = Math.max(1, Math.min(4, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2) - 1));
      for (let i = 0; i < n; i++) {
        const w = new Worker(url);
        w.onmessage = e => {
          const c = W.waits.get(e.data.id);
          W.waits.delete(e.data.id);
          if (c)
            e.data.error ? c[1](new Error(e.data.error)) : c[0](e.data);
        };
        w.onerror = () => {
          /* a page that may not start workers: the same work is done here instead */
          G.noWorker = 1;
          const all = [...W.waits.values()];
          W.waits.clear();
          G.wk = null;
          all.forEach(c => c[1](new Error('worker')));
        };
        W.list.push(w);
      }
    }
    catch (e) {
      G.noWorker = 1;
      G.wk = null;
    }
    return G.wk;
  };
  const call = (W, i, msg) => new Promise((res, rej) => {
    msg.id = ++W.id;
    W.waits.set(msg.id, [res, rej]);
    W.list[i % W.list.length].postMessage(msg);
  });
  const ptgMaps = async (id, P, seed, N) => {
    const lib = typeof PTG !== 'undefined' ? PTG : G.lib || (G.lib = PTG_ALL.make({}, () => { }));
    const run = async (W) => {
      const k = Math.min(W ? W.list.length : 4, Math.ceil(N / 64)), step = Math.ceil(N / k), parts = [], jobs = [];
      for (let y0 = 0; y0 < N; y0 += step)
        jobs.push({ type: 'gen', preset: id, P, seed, N, y0, y1: Math.min(N, y0 + step) });
      if (W)
        parts.push(...await Promise.all(jobs.map((j, i) => call(W, i, j))));
      else
        for (const j of jobs) {
          await new Promise(r => setTimeout(r, 0));
          parts.push(local({ ...j, id: 0 }));
        }
      const alb = new Float32Array(N * N * 3), h = new Float32Array(N * N), r = new Float32Array(N * N), met = parts[0].m ? new Float32Array(N * N) : null, lit = met && new Float32Array(N * N);
      parts.forEach((d, i) => {
        if (met) {
          met.set(d.m, jobs[i].y0 * N);
          lit.set(d.e, jobs[i].y0 * N);
        }
        alb.set(d.alb, jobs[i].y0 * N * 3);
        h.set(d.h, jobs[i].y0 * N);
        r.set(d.r, jobs[i].y0 * N);
      });
      let lo = 1e9, hi = -1e9;
      for (const v of h) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      const s = hi > lo ? Math.min(1 / (hi - lo), 8) : 1;
      for (let i = 0; i < h.length; i++)
        h[i] = (h[i] - lo) * s;
      const pm = { type: 'post', h, N, D: lib.rig.depth(id), nup: false }, post = W ? await call(W, 0, pm) : local({ ...pm, id: 0 });
      return { alb, r, h, occ: lib.rig.shade(id, post.occ), nrm: post.nrm, met, lit };
    };
    const W = pool();
    try {
      return await run(W);
    }
    catch (e) {
      if (!W || !G.noWorker)
        throw e;
      return run(null);
    }
  };
  const b8 = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  /* everything there is to know before a bake: which way it is made, its real size, and its numbers */
  const plan = (id, o = {}) => {
    const bare = String(id).startsWith('inside.') && PE_MATINFO.insides[id.slice(7)], m0 = bare ? PE_MATINFO.insideRecord(id) : PE_MATLIB.get(id);
    if (!m0)
      throw new Error('no material called ' + id);
    const inside = !!bare || o.face === 'inside', I = PE_MATINFO.get(bare ? 'stone.concrete' : m0.id), m = bare ? m0 : inside ? PE_MATINFO.insideRecord(m0.id) : m0;
    const ptg = !inside && m.ptg && o.source !== 'pattern' && (!I.drawn || o.source === 'texture') && typeof PTG_MAKE !== 'undefined' ? m.ptg : '', pat = PE_MAT_PATTERNS[m.pattern] || PE_MAT_PATTERNS.none;
    const R = ptg ? I.real : PE_MATINFO.patternSize(m), N = Math.max(16, Math.min(4096, 2 ** Math.round(Math.log2(o.size || 512))));
    let units = R.units || [1, 1], meters = R.meters;
    if (!ptg && o.meters) {
      const w = Array.isArray(o.meters) ? o.meters : [o.meters, o.meters], u = [meters[0] / units[0], meters[1] / units[1]];
      units = [0, 1].map(i => Math.max(1, Math.round(w[i] / u[i])));
      meters = [0, 1].map(i => units[i] * u[i]);
    }
    const damage = Math.max(0, DAMAGE.indexOf(o.damage || 'none'));
    return { m0, m, I, ptg, pat, N, units, meters: meters.map(v => +v.toFixed(4)), depth: R.depth, damage, amount: o.amount == null ? .5 : o.amount, seed: o.seed == null ? 1 : o.seed, inside };
  };
  /* from the three working textures (colour and glow; height, roughness, metal; normal or tilt, and occlusion) to the finished maps */
  const finish = (gl, K, J, src, o, out, hasN, sd) => {
    const { m, N, I } = J, lin = PE_MATLIB.lin, D = J.depth, br = I.breaks, bare = br.style === 'bend' ? [.42, .42, .43] : lin(I.inside.color), res = [texOf(gl, N, null, o.gl && o.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8), texOf(gl, N), texOf(gl, N), texOf(gl, N)];
    src.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    set(gl, K.fin, { uT0: 0, uT1: 1, uT2: 2, uN: [N, N], uM: J.meters, uD: [D, J.damage, J.damage ? Math.max(0, Math.min(1, J.amount)) : 0, CRACK[br.style] || 0], uK: [/wood|board|ply/.test(I.kind) ? 1 : 0, I.places.includes('floor') || I.places.includes('ground') ? 0 : 1, m.metal > .5 ? 0 : Math.max(0, Math.min(1, (m.rough - .3) * 1.8)), I.grain === 'x' ? 1 : 0], uSeed: sd, uHasN: hasN ? 1 : 0, uLin: o.gl && o.srgb ? 1 : 0, uBare: bare });
    const f = draw(gl, K, N, res);
    Object.assign(out, { id: J.m0.id, name: J.m0.name, size: N, meters: J.meters, depth: D, face: J.inside ? 'inside' : 'surface', damage: DAMAGE[J.damage], material: m });
    if (o.gl) {
      gl.deleteFramebuffer(f);
      gl.deleteTexture(res[3]);
      out.tex = { color: res[0], normal: res[1], ormh: res[2] };
      out.bytes = Math.round(N * N * 16);
      gl.activeTexture(gl.TEXTURE0);
      for (let i = 0; i < 3; i++) {
        gl.bindTexture(gl.TEXTURE_2D, res[i]);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      }
    }
    else {
      const rd = i => {
        const a = new Uint8Array(N * N * 4);
        gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
        gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, a);
        return a;
      };
      const orm = rd(2), h3 = rd(3), h = new Uint8Array(N * N * 4), h16 = new Uint16Array(N * N), glow = m.glow > 0 && m.emitMask ? new Uint8Array(N * N * 4) : null, ge = lin(m.emit).map(v => v ** (1 / 2.2));
      for (let i = 0; i < N * N; i++) {
        const q = i * 4;
        h16[i] = h3[q] << 8 | h3[q + 1];
        h[q] = h[q + 1] = h[q + 2] = orm[q + 3];
        h[q + 3] = orm[q + 3] = 255;
        if (glow) {
          const g = (h3[q + 2] / 255) ** (1 / 2.2);
          for (let k = 0; k < 3; k++)
            glow[q + k] = b8(g * ge[k]);
          glow[q + 3] = 255;
        }
      }
      out.maps = { color: rd(0), normal: rd(1), orm, height: h, ...(glow ? { glow } : {}) };
      out.height16 = h16;
      gl.deleteFramebuffer(f);
      res.forEach(t => gl.deleteTexture(t));
    }
    src.forEach(t => gl.deleteTexture(t));
    if (gl.isContextLost())
      throw new Error('material baker: the graphics context was lost');
    return out;
  };
  /* ready-made maps (MatKit's phone pack) through the same last step, damage and all. src: three working textures made in gl, which are let go of here */
  const finishInto = (gl, id, src, N, o = {}) => finish(gl, kit(gl), { ...plan(id, { ...o, size: N }), N }, src, { ...o, gl }, {}, true, ((o.seed == null ? 1 : o.seed) * 13 + own1(id)) % 97);
  /* each material its own number, so that two woods do not share one grain */
  const own1 = id => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 97, 7);
  const render = async (gl, id, o) => {
    const J = plan(id, o), { m, N, I } = J, lin = PE_MATLIB.lin, out = {};
    let M = null, src;
    const sd = (J.seed * 13 + own1(J.m0.id)) % 97;
    if (J.ptg) {
      const lib = typeof PTG !== 'undefined' ? PTG : G.lib || (G.lib = PTG_ALL.make({}, () => { }));
      M = await ptgMaps(J.ptg, { ...lib.defaults(J.ptg), ...(m.ptgP || {}) }, J.seed, N);
    }
    const back = o.gl ? keep(gl) : null, K = kit(gl);
    try {
      const mask = m.glow > 0 && m.emitMask ? +m.emitMask || 0 : 0, r2 = m.rough2 < 0 ? m.rough : m.rough2, m2 = m.metal2 < 0 ? m.metal : m.metal2;
      if (M) {
        const n = N * N, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4), c = new Uint8Array(n * 4), avg = [0, 0, 0], want = lin(m.color), met = b8(m.ptgMetal >= 0 ? m.ptgMetal : m.metal);
        for (let i = 0; i < n * 3; i++)
          avg[i % 3] += M.alb[i] ** 2.2 / n;
        /* the library's colour, as far as the material asks for it; then its glow, where the texture itself is red-hot */
        const tint = avg.map((v, i) => 1 + (Math.max(.1, Math.min(10, want[i] / Math.max(v, .004))) - 1) * (m.ptgTint || 0)), ti = tint.map(t => t ** (1 / 2.2));
        const st = M.nrm.length / n;
        for (let i = 0; i < n; i++) {
          /* the library's first row is the top one, a texture's is the bottom one */
          const q = ((N - 1 - (i / N | 0)) * N + i % N) * 4;
          for (let k = 0; k < 3; k++) {
            a[q + k] = b8(M.alb[i * 3 + k] * ti[k]);
            c[q + k] = M.nrm[i * st + k];
          }
          const r = (M.alb[i * 3] * ti[0]) ** 2.2, bl = (M.alb[i * 3 + 2] * ti[2]) ** 2.2, t = Math.max(0, Math.min(1, (r - bl * 2 - .03) / .12));
          a[q + 3] = m.glow > 0 && m.emitMask ? b8(M.lit ? M.lit[i] : t * t * (3 - 2 * t)) : 255;
          const h = Math.round(Math.max(0, Math.min(1, M.h[i])) * 65535);
          b[q] = h >> 8;
          b[q + 1] = h & 255;
          b[q + 2] = b8(M.r[i]);
          b[q + 3] = M.met ? b8(M.met[i]) : met;
          c[q + 3] = b8(1 - Math.min(1, M.occ[i] * 2.2));
        }
        src = [texOf(gl, N, a), texOf(gl, N, b), texOf(gl, N, c)];
      }
      else {
        src = [texOf(gl, N), texOf(gl, N), texOf(gl, N)];
        set(gl, K.base, { uPat: J.pat.id, uPatP: [1, m.amount, m.variant, 0], uPatF: J.pat.f, uPatR: J.units, uU: J.units, uN: [N, N], uSeed: sd, uA: lin(m.trans > .5 && m.color === '#ffffff' ? m.absorb : m.color), uB: lin(m.color2 || m.color), uS: [m.rough, m.metal, r2, m2], uGl: mask });
        gl.deleteFramebuffer(draw(gl, K, N, src));
      }
      finish(gl, K, J, src, o, out, !!M, sd);
      out.from = M ? 'texture library' : m.pattern === 'none' ? 'plain' : 'pattern';
    }
    finally {
      if (back)
        back();
    }
    return out;
  };
  /* one at a time: two bakes at once would only wait for each other */
  const queue = fn => {
    const r = (G.last || Promise.resolve()).then(fn);
    G.last = r.catch(() => { });
    return r;
  };
  return { damages: DAMAGE.slice(1), plan, keep, texOf, draw, finishInto,
    bake: (id, o = {}) => queue(() => render(own(), id, { ...o, gl: null })),
    bakeInto: (gl, id, o = {}) => queue(() => render(gl, id, { ...o, gl })),
    picture(B, k = 'color') {
      const N = B.size, S = B.maps[k], c = typeof document !== 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(N, N), D = new Uint8ClampedArray(S.length);
      c.width = c.height = N;
      for (let y = 0; y < N; y++)
        D.set(S.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4);
      c.getContext('2d').putImageData(new ImageData(D, N, N), 0, 0);
      return c;
    },
    free() {
      if (G.wk)
        G.wk.list.forEach(w => w.terminate());
      if (G.gl) {
        const x = G.gl.getExtension('WEBGL_lose_context');
        if (x)
          x.loseContext();
      }
      G.wk = G.gl = null;
    } };
})();
