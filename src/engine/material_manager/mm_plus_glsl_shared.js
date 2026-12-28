/* =====================================================================
   Predator Engine · material manager · moving, burning, glowing, clouds, cartoons, rooms and decals, shader text (material_manager/mm_plus_glsl_shared.js): MM_PLUS_GLSL. v226.
   @after engine/material_manager/mm_more_glsl_shared.js
   Only text, called by pe_mat_glsl_shared.js; mm_plus.js sets the numbers. A fitted shader has each switch as true or false.
   uPa = burnt away, heat (thousands of kelvin), rim glow, close-up detail      uPaC = colour of the burning edge, size of the burning
   uPb = rim colour, light sent back to where it came from (sign film)          uPc = colour of the back side, 1 when used
   uTn = cartoon steps, ink line, share of rooms with the light on, hide the texture's repeats
   uDe = decal kind (1 stripes, 2 hazard belt, 3 star, 4 arrow, 5 bullet holes, 6 paint splash), size, wear, height on the shape       uDeC = its colour, the scene behind is there
   uMv = how the surface moves (1 wind, 2 ripples, 3 breathing, 4 jelly, 5 waves, 6 twist), how much, clock, 1 when the shape has been displaced
   uGo = what stands in the key light (1 window, 2 blinds, 3 leaves, 4 fence, 5 water), size, softness, clock
   ===================================================================== */
const MM_PLUS_GLSL = {
  flags: [['LK_DIS', 'uPa.x'], ['LK_HEAT', 'uPa.y'], ['LK_RIM', 'uPa.z'], ['LK_FINE', 'uPa.w'], ['LK_RETRO', 'uPb.a'], ['LK_BACKC', 'uPc.a'], ['LK_HEX', 'uTn.w'], ['LK_DECAL', 'uDe.x']],
  decl: `uniform vec4 uPa,uPaC,uPb,uPc,uTn,uDe,uDeC; uniform sampler2D uScene;
#define LK_DIS (uPa.x>0.)
#define LK_HEAT (uPa.y>0.)
#define LK_RIM (uPa.z>0.)
#define LK_FINE (uPa.w>0.)
#define LK_RETRO (uPb.a>0.)
#define LK_BACKC (uPc.a>0.)
#define LK_HEX (uTn.w>0.)
#define LK_DECAL (uDe.x>0.)
#define LK_KF (uLob.z)
`,
  /* in the vertex shader */
  move: `
layout(location=4) in vec3 aO; uniform vec4 uMv;
vec3 mmDef(vec3 p,vec3 n){ float k=uMv.x, a=uMv.y, t=uMv.z;
  if(k<1.5){ float g=.55+.45*sin(t*.7+sin(t*.31)*2.), y=p.y*p.y*.25; return p+vec3(a*(g*.9+.18*sin(t*3.1+p.y*2.)),0.,a*.35*sin(t*1.3+1.))*y+n*a*.05*sin(t*7.+p.x*5.+p.y*6.)*g*y; }
  if(k<2.5){ float d=length(p-vec3(.3,2.,.4)); return p+n*a*.16*sin(d*11.-t*4.)*exp(-d*.35); }
  if(k<3.5){ float s=.5+.5*sin(t*1.6); s=s*s*(3.-2.*s); return p+n*a*.28*(s-.35)*smoothstep(0.,.5,p.y); }
  if(k<4.5){ float s=sin(t*5.)*a*.3, l=sin(t*5.-1.1)*a*.22; float y=p.y*(1.+s); return vec3(p.x/sqrt(1.+s)+l*y*y*.35,y,p.z/sqrt(1.+s)); }
  if(k<5.5) return p+n*a*.3*(sin(p.x*3.4-t*3.4+p.y*.8)*.7+sin(p.z*4.1-t*2.7+p.x*1.9)*.3);
  float w=sin(t*1.1)*a*1.5*p.y, c=cos(w), s=sin(w); return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); }
/* the moved point, and the way the moved surface faces: from two neighbours a little way along it */
void mmMove(inout vec3 p,inout vec3 n,vec3 t){ const float e=.012; vec3 T=normalize(t-n*dot(t,n)+vec3(1e-6)), B=cross(n,T), q=mmDef(p,n), a=mmDef(p+T*e,n)-q, b=mmDef(p+B*e,n)-q, m=cross(a,b); float l=dot(m,m); p=q; if(l>1e-14) n=m/sqrt(l); }
`,
  /* beside the shadow, so the floor gets it too. Needs nothing from outside */
  gobo: `
uniform vec4 uGo; float mmGh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float mmGo(vec3 P){ if(uGo.x<.5) return 1.; vec3 r=normalize(cross(vec3(0.,1.,.001),uKeyD)), u=cross(uKeyD,r); vec2 q=vec2(dot(P,r),dot(P,u)-.8)/uGo.y; float s=.02+uGo.z*.22, k=uGo.x, o;
  if(k<1.5){ vec2 a=abs(q); o=(1.-smoothstep(1.2-s,1.2+s,a.x))*(1.-smoothstep(1.5-s,1.5+s,a.y))*smoothstep(.05-s*.4,.05+s,abs(a.x-.0))*smoothstep(.05-s*.4,.05+s,abs(a.y-.5)); }
  else if(k<2.5) o=smoothstep(.5-s*2.4,.5+s*2.4,abs(fract(q.y*3.4)-.5)*2.)*(1.-smoothstep(.0,.05+s,.04-abs(abs(q.x)-.8)));
  else if(k<3.5){ o=1.; for(int l=0;l<3;l++){ float z=1.6+float(l)*.9; vec2 c=q*z+float(l)*7.3+vec2(sin(uGo.w*.9+float(l)),cos(uGo.w*.7+float(l)*2.))*.07, id=floor(c);
      for(int i=0;i<9;i++){ vec2 g=id+vec2(i%3-1,i/3-1); float h=mmGh(g+float(l)*31.); if(h>.62) continue; vec2 d=c-g-vec2(mmGh(g+3.),mmGh(g+9.)); float an=h*20.+sin(uGo.w*1.7+h*30.)*.12; d=vec2(cos(an)*d.x+sin(an)*d.y,cos(an)*d.y-sin(an)*d.x);
        float w=.2*(1.-d.x*d.x*4.6); o*=1.-(1.-smoothstep(-s,s,abs(d.y)-w))*step(abs(d.x),.47)*.92; } } }
  else if(k<4.5){ vec2 a=abs(fract(vec2(q.x*2.2,q.y*.9))-.5); o=smoothstep(.13-s,.13+s,a.x)*smoothstep(.04-s*.5,.04+s*.5,a.y); }
  else { vec3 w=vec3(q*3.4,1.7); float c=0., z=1.; for(int i=0;i<3;i++){ w+=.6*sin(w.yzx*1.7+vec3(1.,2.3,4.1)*float(i)+uGo.w*vec3(.8,-.66,.57)); vec2 a=abs(sin(w.xy)); c+=pow(1.-min(a.x,a.y),mix(9.,3.,uGo.z))*z; z*=.6; } return .45+min(pow(c*.6,1.5),1.4)*1.5; }   /* light on the floor of a pool */
  return mix(.05,1.,o); }
`,
  mat: `
float mmDn(vec3 p,float s){ return clamp((mmF(p*2.6*s+5.,5)-.22)/.56,0.,1.); }
/* the colour of something that glows from heat, and how strongly */
vec3 mmHeat(float k){ float t=k*10.; vec3 c=vec3(1.,clamp(.3901*log(max(t,1.))-.6318,0.,1.),t<20.?0.:clamp(.5432*log(max(t-10.,1.))-1.1963,0.,1.)); if(k>6.6) c=vec3(.75,.85,1.); return pow(c,vec3(1.,1.75,1.7))*min(pow(k/1.25,4.4)*.55,12.); }
/* decals: x how much of it is here, y how much of that is its dark part, z bare metal */
vec3 mmDecalAt(vec3 p,vec3 n){ float k=uDe.x, s=uDe.y, y=p.y-uDe.w; vec2 q=vec2(n.z<0.?-p.x:p.x,y)/(s*.6); float f=smoothstep(.12,.3,abs(n.z)), w=max(fwidth(q.y),.004)*1.2; vec3 r=vec3(0.);
  if(k<1.5){ float x=abs(abs(p.x)-.17*s); r.x=1.-smoothstep(.11*s,.11*s+w*s*.6,x); }
  else if(k<2.5){ float a=atan(p.x,p.z)*1.6, b=abs(y)/(s*.24); r.x=1.-smoothstep(1.,1.+w*2.5,b); float d=fract(a*1.9+y*2.6/s), dw=min(fwidth(a*1.9+y*2.6/s),.3); r.y=smoothstep(0.,dw,d)*(1.-smoothstep(.5,.5+dw,d)); r.y=max(r.y,smoothstep(.86,.86+w*2.,b)); }
  else if(k<3.5){ float a=atan(q.x,q.y), c=mod(a+.6283185,1.2566371)-.6283185; vec2 v=length(q)*vec2(cos(c),abs(sin(c))); float e=dot(v-vec2(1.,0.),normalize(vec2(.2245,.6910))); e=(v.x-1.)*.5878*1.0+v.y*1.18; r.x=(1.-smoothstep(-w,w,e+.13))*f; }
  else if(k<4.5){ vec2 a=vec2(abs(q.x),q.y); float h=max(a.x-.24,abs(a.y+.4)-.55), t=max(a.x*.82+a.y*.7-.72,-a.y+.02); r.x=(1.-smoothstep(-w,w,min(h,t)))*f; }
  else if(k<5.5){ for(int i=0;i<9;i++){ float fi=float(i); vec2 c=vec2(mmH(vec3(fi,3.,1.)),mmH(vec3(fi,7.,2.)))*2.-1.; float sd=.6+.7*mmH(vec3(fi,1.,5.)), d=length(q-c)/(.13*sd), a=atan(q.y-c.y,q.x-c.x), e=d+(mmN(vec3(a*3.,fi,1.))-.5)*.35; float in1=1.-smoothstep(.5,.6,e), ri=1.-smoothstep(.95,1.2,e); r.x=max(r.x,ri*f); r.y=max(r.y,in1*f); r.z=max(r.z,ri*(1.-in1)*f); } }
  else { float d=length(q), a=atan(q.y,q.x), e=d-.5-.32*pow(mmN(vec3(cos(a)*2.6,sin(a)*2.6,4.)),2.)*2.-.1*mmN(vec3(cos(a)*9.,sin(a)*9.,1.)); float dr=0.; for(int i=0;i<5;i++){ float x=(float(i)-2.)*.23+.05, l=.55+.9*mmH(vec3(float(i),2.,8.)); dr=max(dr,(1.-smoothstep(.035,.035+w,abs(q.x-x)))*step(q.y,0.)*(1.-smoothstep(l,l+w,-q.y))); }
    vec2 g=floor(q*5.), o=fract(q*5.)-.5; float dt=(1.-smoothstep(.16,.16+w*5.,length(o)))*step(.86,mmH(vec3(g,3.)))*step(d,1.5); r.x=max(max(1.-smoothstep(-w,w,e),dr),dt)*f; }
  if(uDe.z>0.) r.x*=smoothstep(uDe.z*.75-.06,uDe.z*.75+.06,mmF(p*7.,4)*.75+mmN(p*47.)*.25); return r; }
/* a room behind a window: where the view ray meets its walls. f where on the window, d the ray going in; gives the colour, and in a how much of it is lamplight */
vec4 mmRoom(vec2 f,vec3 d,vec2 id,vec3 day){ vec3 h3=mmH3(vec3(id,4.)); float dp=1.15; vec3 t3=vec3((d.x>0.?1.-f.x:-f.x)/(abs(d.x)<1e-4?1e-4:d.x),(d.y>0.?1.-f.y:-f.y)/(abs(d.y)<1e-4?1e-4:d.y),dp/max(d.z,.02)); float t=min(t3.x,min(t3.y,t3.z)); vec3 p=vec3(f,0.)+d*t; float z=p.z/dp;
  vec3 wall=mix(vec3(.62,.55,.45),mix(vec3(.45,.55,.62),vec3(.66,.42,.34),step(.6,h3.y)),step(.35,h3.x)), c=wall; float lamp=0.;
  if(t==t3.y){ if(d.y<0.) c=vec3(.26,.17,.1)*(.8+.4*step(.5,fract(p.x*4.))); else { c=vec3(.8); lamp=1.-smoothstep(.12,.16,length((p.xz-vec2(.5,.55))*vec2(1.,.8))); } }
  else if(t==t3.z){ vec2 q=p.xy; float pic=step(abs(q.x-.35-.3*h3.z),.13)*step(abs(q.y-.62),.12); c=mix(c,mmH3(vec3(id,9.))*.7+.1,pic); c=mix(c,vec3(.16,.1,.06),step(q.y,.62)*step(abs(q.x-.85+.3*h3.x),.12)); }
  float tf=.62*dp/max(d.z,.02); vec2 q=f+d.xy*tf; if(tf<t){ float so=step(q.y,.3)*step(abs(q.x-.3-.4*h3.y),.24), pe=step(.55,h3.z)*max(step(length((q-vec2(.72-.4*h3.x,.56))*vec2(1.,1.)),.065),step(abs(q.x-.72+.4*h3.x),.085)*step(q.y,.49)); if(so+pe>.5){ c=mix(vec3(.3,.12,.1),vec3(.12,.16,.26),h3.y)*(pe>.5?.25:1.); z=.62; lamp=0.; } }
  float on=step(1.-uTn.z,mmH(vec3(id,11.))); vec3 warm=mix(vec3(1.,.74,.42),vec3(.86,.93,1.),step(.7,h3.x)); float cu=step(.72,mmH(vec3(id,13.))), bl=cu*step(.45+.4*h3.y,f.y);   /* a blind part of the way down */
  vec3 r=c*(day*(1.-.75*z)*.5+on*warm*(.55+.5*(1.-abs(z-.5))))+on*warm*lamp*5.; r=mix(r,vec3(.7,.66,.58)*(.55+.45*step(.4,fract(f.y*22.)))*(day*.5+on*warm*.35),bl); return vec4(r,on); }
`,
  lay: `
/* the maps laid a second time, shifted, in patches: the eye no longer finds the tile that repeats */
void mmLayR(inout MMS S,float w,vec2 uv,vec2 gx,vec2 gy,vec3 T,vec3 B,vec3 Ng,vec3 V,vec3 L){
  if(LK_HEX){ float k=smoothstep(.44,.56,mmN(vO*1.9+7.)*.65+mmN(vO*5.3)*.35); if(k<1.) mmLay(S,w*(1.-k),uv,gx,gy,T,B,Ng,V,L); if(k>0.) mmLay(S,w*k,uv+vec2(.373,.619),gx,gy,T,B,Ng,V,L); }
  else mmLay(S,w,uv,gx,gy,T,B,Ng,V,L); }
`,
  /* after the texture, the pattern and the kinds of mm_more_glsl_shared.js */
  first: `
  float disE=0., rmW=0.; vec4 rmC=vec4(0.);
  if(LK_DIS){ float n=mmDn(vO,uPaC.a), c=uPa.x*1.08-.04; if(n<c) discard; disE=1.-smoothstep(0.,.07,n-c); base*=1.-.9*smoothstep(0.,1.,1.-smoothstep(.0,.2,n-c)); }
  if(LK_BACKC&&side<0.){ base=uPc.rgb; }
  if(LK_FINE){ float px=max(length(dFdx(vO)),length(dFdy(vO))), k=uPa.w*(1.-smoothstep(.003,.014,px)); if(k>0.){ float n=mmN(vO*64.)*.5+mmN(vO*141.)*.3+mmN(vO*310.)*.2; N=normalize(mix(N,mmBump(N,n*.004*k),gz)); base*=1.+(n-.5)*.5*k; rough=clamp(rough*(1.+(n-.5)*.7*k),.02,1.); } }
  if(LK_DECAL){ vec3 d=mmDecalAt(vO,vNo); base=mix(base,mix(uDeC.rgb,vec3(.02),d.y),d.x); base=mix(base,vec3(.6),d.z); metal=mix(metal,d.z,d.x); rough=mix(rough,.42,d.x*.8); pt.n*=1.-d.x; }
  if(LK_SHADE&&LK_KF>6.5){ vec2 q=uvm*2., f=fract(q), id=mod(floor(q),max(ceil(uPatR),vec2(1.))*2.), g=abs(f-.5); vec2 fw=fwidth(q); float w=max(fw.x,fw.y); rmW=(1.-smoothstep(.41,.41+w,g.x))*(1.-smoothstep(.39,.39+w,g.y))*smoothstep(.008,.008+w,g.x)*step(abs(vNo.y),.72);   /* not on a roof */
    vec3 d=vec3(-dot(V,T0),-dot(V,B0),max(dot(V,Ng),.04)); rmC=mmRoom(clamp((f-.09)/.82,0.,1.),d,id,mmIrr(Ng)); base=mix(base*(.85+.3*mmN(vO*31.)),vec3(.015),rmW); rough=mix(rough,.04,rmW); metal*=1.-rmW; }`,
  /* after the reflection line: the kinds with light sums of their own */
  kinds: `
  if(LK_SHADE&&LK_KF>4.5){
    if(LK_KF<5.5){ float n=max(uTn.x,1.5), l=clamp(dot(Nb,L)*.5+.5,0.,1.), s=l*n, w=max(fwidth(s),.02), q=clamp((floor(s)+smoothstep(1.-w,1.,fract(s)))/(n-1.),0.,1.);   /* cartoon: light in steps, shade leaning to blue, a hard shine, an inked edge */
      vec3 am=mix(mmIrr(vec3(0.,1.,0.)),mmIrr(vec3(0.,-1.,0.)),.4), c=base*mix(vec3(.62,.66,.92),vec3(1.),q)*(am*(.5+.5*q)+uKeyC*.3183099*q);
      float sp=pow(nh,mix(260.,9.,rough)); c+=(uKeyC*.12+am*.35)*smoothstep(.5,.5+max(fwidth(sp),.02),sp)*sh*(1.-.7*rough);
      float ri=1.-nv; c+=base*am*.8*smoothstep(.7,.72,ri*(.55+.45*dot(Ng,L))); c*=mix(vec3(.6,.62,.78),vec3(1.),sh); c*=smoothstep(uTn.y*.13,uTn.y*.13+.05,max(dot(Ng,V),0.)+step(uTn.y,0.)); col=mix(col,c,bare); }
    else if(LK_KF<6.5){ mat3 R3=mat3(uM); vec3 vo=-V*R3, lo=L*R3, ac=vec3(0.); float len=thick, st=len/20., tr=1., j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), g=dot(-V,L), ph=.55+.9*pow(max(g*.5+.5,0.),6.);   /* a cloud: twenty steps through the shape, each lit by how thin it is towards the light */
      vec3 am=mmIrr(vec3(0.,1.,0.)), am2=mmIrr(vec3(0.,-1.,0.)); float sc=uPatP.x*1.9, dn=mix(4.,30.,uPatP.y);
      for(int i=0;i<20;i++){ float t=(float(i)+j)*st; vec3 p=vO+vo*t, q=p*sc+vec3(0.,-uPatP.w*.07,uPatP.w*.05); float ed=min(min(t,len-t)*1.05,.5)-.44, n=(mmF(q,5)-.5)*1.55+.5+ed, d=max(n-.40,0.)*dn; if(d>.01){ float n2=(mmF(q+lo*.34,3)-.5)*1.55+.5+ed+dot(normalize(p-vec3(0.,1.,0.)+1e-4),lo)*-.10, li=clamp(.52+(n-n2)*2.6,0.,1.), hp=clamp(p.y*.5,0.,1.), a1=1.-exp(-d*st*2.6); li*=li*(3.-2.*li); vec3 e=mix(uBase2,uBase,li)*(uKeyC*(.1+li)*ph*.42+mix(am2,am,hp)*(.62+.75*li))+uEmit.rgb*pt.e; ac+=e*a1*tr; tr*=1.-a1; if(tr<.02) break; } }
      vec3 bk=uDeC.a>.5?texture(uScene,gl_FragCoord.xy/uRes).rgb:mmEnvP(vP,-V,0.); col=ac+bk*tr; }
    else { float k=rmW*(1.-Fv.r); col+=rmC.rgb*k; } }`,
  /* light of its own: heat, rim, the burning edge, lit rooms, and what sign film sends back */
  glow: `
  if(LK_HEAT||LK_RIM||LK_DIS||LK_RETRO||(LK_SHADE&&LK_KF>6.5)){ vec3 l2=vec3(0.);
    if(LK_HEAT) l2+=mmHeat(uPa.y*(.76+.36*mmF(vO*1.9+3.,4)-.08*pt.m-.05*(1.-nv)))*bare;
    if(LK_RIM) l2+=uPb.rgb*uPa.z*pow(1.-max(dot(Nb,V),0.),2.6)*2.2;
    if(LK_DIS) l2+=uPaC.rgb*disE*disE*7.;
    if(LK_RETRO){ vec2 q=vUv*uMap.xy*90.; q.x+=.5*mod(floor(q.y),2.); float c=1.-smoothstep(.3,.5,length(fract(q)-.5)), kf=1.-smoothstep(.3,.9,fwidth(q.x)); col+=base*(mmEnv(V,.3)*1.4+uKeyC*pow(max(dot(V,L),0.),10.)*.8+.55*mmIrr(V))*uPb.a*mix(.75,.55+.6*c,kf)*max(nv,.15); }
    if(LK_SHADE&&LK_KF>6.5) lum+=rmC.rgb*rmC.a*rmW*.35;
    lum+=l2; col+=l2; }`
};
