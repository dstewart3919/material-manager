/* =====================================================================
   Predator Engine · material manager · layers, second highlight, hair, eyes and blending, shader text (material_manager/mm_more_glsl_shared.js): MM_MORE_GLSL. v225.
   @after engine/material_manager/mm_extra_glsl_shared.js
   Only text, called by pe_mat_glsl_shared.js; mm_more.js sets the numbers. A fitted shader has each switch as true or false.
   uLay = top layer: how much of the surface it covers, thickness, roughness, how uneven      uLayC = its colour (what light has after going through thickness 1), milkiness
   uLob = second highlight: how much, its roughness; kind of surface (0 plain, 1 hair, 2 eye, 3 thin leaf, 4 unlit); hair runs along u       uEdge = colour of reflections at a grazing angle, 1 when used
   uMix = this material is laid over another: where (1 patches, 2 streaks, 3 from the bottom, 4 top sides, 5 speckle, 6 bands, 7 half and half), how much, size, softness
   ===================================================================== */
const MM_MORE_GLSL = {
  flags: [['LK_LAYER', 'uLay.x'], ['LK_LOBE', 'uLob.x'], ['LK_SHADE', 'uLob.z'], ['LK_EDGE', 'uEdge.a'], ['LK_MIX', 'uMix.x']],
  decl: `uniform vec4 uLay,uLayC,uLob,uEdge,uMix;
#define LK_LAYER (uLay.x>0.)
#define LK_LOBE (uLob.x>0.)
#define LK_SHADE (uLob.z>0.)
#define LK_EDGE (uEdge.a>0.)
#define LK_MIX (uMix.x>0.)
float mmHh=.5,mmMk=1.;   /* the height of the surface here (0..1), how much of the material under this one is covered */
`,
  mat: `
/* where a material laid over another shows. Its own high parts come through first, so stones, rust and paint break along their own shapes */
float mmMixAt(vec3 p,float ny,float h){ float k=uMix.x, s=uMix.z, f, n=mmF(p*1.7*s+11.,5);
  if(k<1.5) f=(n-.5)*2.1; else if(k<2.5) f=(mmF(vec3(p.x*7.*s,p.y*.4*s,p.z*7.*s)+3.,4)-.5)*2.+(p.y-1.)*.35; else if(k<3.5) f=1.-p.y+(n-.5)*.8;
  else if(k<4.5) f=ny*.8+(n-.5)*.9; else if(k<5.5) f=(mmN(p*19.*s)-.5)*1.7+(n-.5)*.7; else if(k<6.5) f=(abs(fract(p.y*1.6*s)-.5)-.25)*3.6; else f=p.x*2.;
  f+=(h-.5)*(k>5.5?.0:.7)+(uMix.y-.5)*(k>6.5?2.:2.3); float w=max(uMix.w*.6,.012); return smoothstep(-w,w,f); }
/* an eye. d: the direction from the middle of the ball, Vo: the way to the viewer, Lo: to the light, all in the shape's own space. The iris lies behind a clear bulge
   and is seen through it, so it shifts as the view moves; light entering on one side brightens the other. Gives how much this is cornea; n is the tilt of the bulge */
float mmEye(vec3 d,vec3 Vo,vec3 Lo,inout vec3 base,inout float rough,out vec3 n){ const float A=.56, S=.5312, C=.8473;   /* half the iris's angle, its sine, its cosine */
  float c=clamp(d.z,-1.,1.), r=acos(c)/A; n=vec3(d.xy,0.)*(1.-smoothstep(.72,1.12,r))*.55*smoothstep(0.,.3,r);
  /* the white: a little yellow and pink away from the iris, with fine blood vessels that thin out towards it */
  vec3 q=d*3.2; q+=(vec3(mmN(q*1.7),mmN(q*1.7+5.),mmN(q*1.7+9.))-.5)*1.1; float v1=pow(1.-abs(mmN(q*1.9)*2.-1.),26.), v2=pow(1.-abs(mmN(q*4.3+4.)*2.-1.),18.)*.55;
  vec3 w=mix(vec3(.80,.77,.73),vec3(.74,.60,.52),smoothstep(1.,3.6,r)); w=mix(w,vec3(.55,.06,.04),clamp((v1+v2)*smoothstep(1.15,2.6,r)*.75,0.,1.));
  vec3 R=refract(-Vo,normalize(d+n),1./1.376); float t=(C-.05-c)/min(R.z,-.12); vec2 p=(d.xy+R.xy*max(t,0.))/S; float ir=length(p), an=atan(p.y,p.x)*.1591549;
  float slit=uPatP.z, pr=uPatP.y, pd=slit>.5?length(vec2(p.x/(.16+.5*pr),p.y/.92))*pr*1.35:ir;   /* the pupil: round, or an upright slit */
  float f1=mmNp(vec2(an*90.,ir*2.2),vec2(90.,64.),3.), f2=mmNp(vec2(an*210.+f1*2.,ir*5.),vec2(210.,64.),8.), f3=mmNp(vec2(an*26.,ir*3.),vec2(26.,64.),5.);
  float fib=f1*.5+f2*.3+f3*.35, col1=smoothstep(pr+.34,pr+.06,ir+(f1-.5)*.16);
  vec3 I=mix(uBase,uBase2,col1*.85)*(.28+1.45*fib*fib+.25*f3); I*=mix(1.,.16,smoothstep(.76,1.,ir)); I*=.62+1.15*clamp(.45-dot(p,Lo.xy)*.75,0.,1.);
  float pu=smoothstep(pr-.02,pr+.035,pd); I*=pu; float in1=1.-smoothstep(.93,1.06,r+(f3-.5)*.05);
  base=mix(w*(1.-.45*smoothstep(1.35,1.,r)),I,in1); rough=mix(.28,.6,in1); return in1; }
/* hair: strands run along B. Two highlights, one white and moved towards the root, one in the hair's colour and moved towards the tip; light behind glows through */
vec3 mmHair(vec3 base,vec3 Bt,vec3 Ng,vec3 V,vec3 L,vec3 E,vec3 K,float s1,float s2,float ao,float ro,vec3 P){
  vec3 H=normalize(L+V), T1=normalize(Bt+Ng*(-.10+(s1-.5)*.5+(s2-.5)*.09)), T2=normalize(Bt+Ng*(.17+(s1-.5)*.6+(s2-.5)*.09)); float e1=mix(420.,24.,ro), h1=dot(T1,H), h2=dot(T2,H);
  float a=pow(max(1.-h1*h1,0.),e1*.5)*sqrt(e1)*.05, b=pow(max(1.-h2*h2,0.),e1*.11)*sqrt(e1)*.028*(.35+1.3*s1), nl=dot(Ng,L), tl=dot(Bt,L);
  vec3 tint=pow(max(base,1e-3),vec3(.62)), c=base*(E*(.25+.75*sqrt(max(1.-tl*tl,0.)))*clamp((nl+.35)/1.35,0.,1.)*.36+mmIrr(Ng)*ao*.8);
  float w=smoothstep(-.1,.35,nl); c+=E*w*(a+tint*b*2.2); c+=K*tint*tint*pow(max(dot(-V,L),0.),5.)*(1.-abs(dot(Ng,V)))*.55;
  /* the room in the strands: what a thin rod mirrors is spread across it, so the reflection is taken with the strand's direction removed */
  vec3 n1=normalize(V-T1*dot(V,T1)), n2=normalize(V-T2*dot(V,T2)); n1=normalize(mix(n1,Ng,.55)); n2=normalize(mix(n2,Ng,.55));
  float fr=.045+.5*pow(1.-max(dot(Ng,V),0.),5.); return c+(mmEnv(reflect(-V,n1),clamp(ro+.12,0.,1.))*fr*1.6+mmEnv(reflect(-V,n2),clamp(ro+.4,0.,1.))*tint*.17*(.4+1.2*s1))*ao; }
`,
  /* after the texture or the pattern is known, before the finish */
  first: `
  if(LK_MIX){ mmHh=uTexOn==1?mmHh:pt.h; mmMk=mmMixAt(vO,Ng.y,mmHh); if(mmMk<.004) discard; }
  float eyeC=0., hs1=.5, hs2=.5, lfV=0.; if(LK_SHADE){ mat3 R3=mat3(uM);
    if(LK_KF>1.5&&LK_KF<2.5){ vec3 en, Vo=normalize(V*R3), d=normalize(vNo)*side; vec3 gz=normalize(mix(vec3(.36,0.,.93),normalize((uEye-(uM*vec4(0.,.7,0.,1.)).xyz)*R3),.82)), gx=normalize(cross(vec3(0.,1.,0.),gz)); mat3 G=transpose(mat3(gx,cross(gz,gx),gz));   /* it follows the viewer, with a little sway as the shape turns */
      eyeC=mmEye(G*d,G*Vo,G*normalize(uKeyD*R3),base,rough,en); metal=0.; N=normalize(N+R3*(en*G)); }
    else if(LK_KF>2.5){ if(LK_KF<3.5){ vec2 q=vUv*uMap.xy*vec2(2.,1.); float lx=abs(fract(q.x)-.5)*2., sy=abs(fract(q.y*9.-pow(lx,1.25)*2.2)-.5), wx=fwidth(q.x)*2., wy=fwidth(q.y)*9.;   /* a midrib, side veins that rise from it, a fine net between */
        vec3 c=mmV(vO*21.); float ft=1.-smoothstep(.2,.8,length(fwidth(vO))*21.); lfV=max(max((1.-smoothstep(.02,.045+wx,lx))*min(1.,.14/(wx+.001)),(1.-smoothstep(.02,.055+wy,sy))*min(1.,.3/(wy+.001))*.8*(1.-.55*lx)),(1.-smoothstep(.0,.09,c.y-c.x))*.38*ft);
        base=mix(uBase*(.8+.4*mmF(vO*3.,3)),uBase2,lfV*uPatP.y); N=normalize(N+T0*sign(fract(q.x)-.5)*(1.-smoothstep(.0,.12,lx))*.35*min(1.,.05/(wx+.001))); } }
    else if(LK_KF<1.5){ bool al=uLob.w>.5; vec2 hq=al?vUv.yx*uMap.yx:vUv*uMap.xy, hw=al?ceil(uPatR.yx):ceil(uPatR), hf=al?vec2(56.,2.):vec2(96.,2.);   /* x across the strands, y along them */
      float wv=(mmNp(hq*vec2(5.,1.),vec2(hw.x*5.,hw.y),6.)-.5)*7.; vec2 hu=hq*hf; hu.x+=wv; vec2 hp=hw*hf;
      float k1=1.-smoothstep(.45,1.1,fwidth(hu.x)), k2=1.-smoothstep(.45,1.1,fwidth(hu.x)*2.), k3=1.-smoothstep(.45,1.1,fwidth(hu.x)*4.);
      hs1=.5+(mmNp(hu,hp,4.)-.5)*.5*k1+(mmNp(hu*2.,hp*2.,9.)-.5)*.45*k2+(mmNp(hu*4.,hp*4.,2.)-.5)*.4*k3; hs2=mmNp(vec2(hq.x*17.+wv*.5,hq.y),vec2(hw.x*17.,hw.y),2.); metal=0.;
      base*=(.42+1.*hs1)*(.7+.55*hs2); ao*=.6+.6*hs2; vec3 ac=al?B0:T0; N=normalize(N+ac*((hs2-.5)*.4+(hs1-.5)*.7)); } }`,
  /* the top layer, worked out before the light: it blurs what lies under it and takes away part of that one's own shine */
  under: `
  float lyC=0., lyT=0.; if(LK_LAYER){ float n=mmF(vO*2.1+17.,4); lyT=max(uLay.y*(1.+uLay.w*((n-.5)*2.4+(1.-ao)*.9)),.02); lyC=uLay.x>.995?1.:smoothstep(1.-uLay.x-.1,1.-uLay.x+.06,(mmF(vO*1.6+31.,5)-.5)*1.5+.5+(1.-ao)*.15); lyC*=bare;
    float br=uLay.z*min(lyT,1.5)*.8; rough=mix(rough,min(sqrt(rough*rough+br*br),1.),lyC); }`,
  /* second highlight and grazing colour, where the room's reflection is added */
  lobe: `
  vec3 eR=mmEnvP(vP,Rr,rough); if(LK_LOBE){ float r2=clamp(uLob.y,.02,1.), a2=max(r2*r2,.0015); eR=mix(eR,mmEnvP(vP,Rr,r2),uLob.x); spec=mix(spec,Fh*mmD(a2,nh)*mmVis(a2,nv,nl),uLob.x); }
  if(LK_EDGE){ Fe*=mix(vec3(1.),uEdge.rgb,pow(1.-nv,2.5)); spec*=mix(vec3(1.),uEdge.rgb,pow(1.-vh,2.5)); }`,
  hair: `
  if(LK_SHADE&&LK_KF<1.5) col=mix(col,mmHair(base,uLob.w>.5?T0:B0,normalize(mix(Ng,Nb,.6)),V,L,E,uKeyC*mix(sh,1.,.4),hs1,hs2,ao,rough,vP),bare);
  /* a thin leaf: light on the far side comes through in the light-through colour, darker along the veins. Unlit: the colour as it is, no light sums */
  if(LK_SHADE&&LK_KF>2.5){ if(LK_KF<3.5){ vec3 tt=uSss.rgb*(.55+.45*clamp(base*2.2,0.,1.))*(1.-.6*lfV); col+=tt*(uKeyC*max(dot(-Nb,L)*.85+.15,0.)*.3183099+mmIrr(-Nb)*.55)*bare; } else if(LK_KF<4.5) col=mix(col,base,bare); }`,
  /* the layer itself: what comes up from below has crossed it twice; a milky one adds light of its own colour; then its own reflection */
  over: `
  if(LK_LAYER&&lyC>0.){ vec3 Nl=normalize(mix(N,Ng,clamp(.35+lyT,0.,.92))); float lr=clamp(uLay.z,.02,1.), la=max(lr*lr,.0015), lv=max(dot(Nl,V),1e-4), ll=max(dot(Nl,L),0.), lh=max(dot(Nl,H),0.);
    float cv=sqrt(1.-(1.-lv*lv)*.444), F1=.04+.96*pow(1.-lv,5.)*(1.-.6*lr), Fk=.04+.96*pow(1.-vh,5.), pa=lyT*(.55/cv+.55), mk=1.-exp(-uLayC.a*lyT*3.);
    vec3 Tl=pow(max(uLayC.rgb,vec3(1e-3)),vec3(pa)), mc=mix(vec3(.85),uLayC.rgb,.75)*(uKeyC*sh*(ll*.75+.25*max(dot(Ng,L)*.5+.5,0.))*.3183099+mmIrr(Nl)*mix(ao,1.,.6));
    vec3 cl=mix(col*Tl*(1.-F1)*.96,mc*(1.-F1),mk)+uKeyC*ll*sh*Fk*mmD(la,lh)*mmVis(la,lv,ll)*uKeySpec+mmEnvP(vP,reflect(-V,Nl),lr)*F1; col=mix(col,cl,lyC); lum*=mix(vec3(1.),Tl*(1.-mk),lyC); }`,
  out: ` if(LK_MIX) o.a=mmMk;`
};
