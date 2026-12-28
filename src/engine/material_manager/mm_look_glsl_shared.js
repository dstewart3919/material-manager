/* =====================================================================
   Predator Engine · material manager · the finish, shader text (material_manager/mm_look_glsl_shared.js): MM_LOOK_GLSL. v220.
   @after engine/material_manager/mm_phys_glsl_shared.js
   Only text; mm_look.js decides what is on for which material and pe_mat_glsl_shared.js calls it.
   MM_LOOK_GLSL.mat     functions the material shader calls. Each has a switch, LK_NAME, read from uLkA..uLkD; a fitted shader has true or false there
   instead, so a material pays only for what it uses. All zero: the shader works as it did in v216.
   uLkA = edge wear, smudges, slow colour variation, join by height          uLkB = rough body light, skin, calm films, glints
   uLkC = holes, moving glow (1 lava, 2 embers and plasma, 3 lightning, 4 to 7 travelling: mm_extra_glsl_shared.js), relief start by pixel, cheaper relief reads
   uLkD = shape (1 cube, 2 pyramid, 3 plane, 4 cylinder, 0 no edges), worn to bare metal, smallest glint (m), check view (mm_extra_glsl_shared.js)
   MM_LOOK_GLSL.floor   the floor: ground for each room, soft-with-distance shadow, shade under the real shape, mirror, light through glass
   MM_LOOK_GLSL.shellVs / shellFs   the fuzz at the outline     .holeFs   the shadow map for shapes with holes
   MM_LOOK_GLSL.lmapVs / lmapFs / splatVs / splatFs   light bent through a clear shape and gathered on the floor
   ===================================================================== */
const MM_LOOK_GLSL = {
  flags: ['LK_WEAR', 'LK_SMUDGE', 'LK_VARY', 'LK_HJOIN', 'LK_ROUGH', 'LK_SKIN', 'LK_FILM', 'LK_GLINT', 'LK_HOLE', 'LK_FLOW', 'LK_JIT', 'LK_STEP'],
  decl: `uniform vec4 uLkA,uLkB,uLkC,uLkD;
#define LK_WEAR (uLkA.x>0.)
#define LK_SMUDGE (uLkA.y>0.)
#define LK_VARY (uLkA.z>0.)
#define LK_HJOIN (uLkA.w>0.)
#define LK_ROUGH (uLkB.x>0.)
#define LK_SKIN (uLkB.y>0.)
#define LK_FILM (uLkB.z>0.)
#define LK_GLINT (uLkB.w>0.)
#define LK_HOLE (uLkC.x>0.)
#define LK_FLOW (uLkC.y>0.)
#define LK_JIT (uLkC.z>0.)
#define LK_STEP (uLkC.w>0.)
`,
  mat: `
/* how far this point is from the shape's nearest edge, in metres (9: it has none) */
float mmEdge(vec3 p,vec2 uv){ vec3 d;
  if(uLkD.x<.5) return 9.;
  if(uLkD.x<1.5) d=.8-abs(p-vec3(0.,.8,0.));
  else if(uLkD.x<2.5) d=vec3((1.1475-.85*p.y-1.35*abs(p.x))*.62684,p.y,(1.1475-.85*p.y-1.35*abs(p.z))*.62684);
  else if(uLkD.x>3.5) return max(.74-length(p.xz),min(p.y,1.6-p.y));
  else { vec2 e=min(uv,1.-uv)*2.; return min(e.x,e.y); }
  return max(min(d.x,d.y),min(max(d.x,d.y),d.z)); }
/* worn edges and high spots, dirt in the low ones. h: height here, 0..1 */
void mmWear(vec3 p,vec2 uv,float h,float occ,float up,inout vec3 base,inout float rough,inout float metal){
  float n1=mmN(p*8.), n=n1*.62+mmN(p*17.+3.)*.38, n2=mmN(p*2.3+5.)*.7+n1*.3, f=mmN(p*47.), e=mmEdge(p,uv), k=uLkA.x;
  float w=1.-smoothstep(.0,.05,e+(n-.42)*.2); w=max(w,smoothstep(.655,.69,n*.72+f*.12+n2*.16+(h-.5)*.12)); w=clamp(w*(.55+.7*f),0.,1.)*min(k*1.7,1.);
  float g=smoothstep(.42,.72,n2*.75+(1.-h)*.2+(1.-occ)*.5+.12*(1.-clamp(p.y,0.,1.5)/1.5)-.12*up)*k*(1.-w);
  if(uLkD.y>.5){ base=mix(base,vec3(.46,.45,.43)*(.75+.5*f),w); metal=mix(metal,1.,w); rough=mix(rough,.36,w); }
  else { base=mix(base,min(base*1.22+.02,vec3(1.)),w); rough=mix(rough,rough*.6,w); }
  base=mix(base,base*vec3(.5,.44,.37),g*.85); rough=mix(rough,max(rough,.72),g*.7); metal*=1.-.45*g; }
/* fingerprints, smears, hair scratches and dust on a smooth surface: x how much rougher, y scratches, z dust */
vec3 mmSmudge(vec3 p,vec3 an,float up){
  vec2 q=an.x>an.y&&an.x>an.z?p.zy:an.y>an.z?p.xz:p.xy; vec2 c=q/.36, id=floor(c), f=(fract(c)-.5)*.36; vec3 r=mmH3(vec3(id,an.x>an.y&&an.x>an.z?1.:an.y>an.z?2.:3.)); float s=0.;
  if(r.x<.3){ float a=(r.y-.5)*2.4, co=cos(a), si=sin(a); vec2 u=mat2(co,si,-si,co)*(f-(r.yz-.5)*.12); float m=1.-smoothstep(.7,1.,length(u/vec2(.052,.074)));
    if(m>0.){ vec2 v=u+vec2(0.,.022); v.x+=.006*sin(v.y*55.+r.z*9.); float d=length(v*vec2(1.,.78))*150., w=fwidth(d); float ri=mix(.5,smoothstep(.25,.75,abs(fract(d)-.5)*2.),1.-smoothstep(.3,.7,w));
      s=m*(.3+.7*ri)*(.45+.55*smoothstep(.25,.6,mmN(p*38.))); } }
  float lo=mmN(p*vec3(3.1,1.9,3.1)+11.), sm=smoothstep(.45,.85,lo*.7+mmN(p*7.3)*.3), sc=0.;
  for(int i=0;i<2;i++){ float a=.5+float(i)*1.9; vec2 u=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)); u.y+=.03*sin(u.x*2.+a); float L=u.y*95., w=fwidth(L);
    float hh=mmH(vec3(floor(L),floor(u.x*1.3+mmH(vec3(floor(L),3.,1.))),float(i)*7.)); if(hh>.965&&w<1.) sc+=smoothstep(0.,.25,.5-abs(fract(u.x*1.3+mmH(vec3(floor(L),3.,1.)))-.5))*(1.-smoothstep(.1,.35,abs(fract(L)-.5)))*(1.-smoothstep(.3,1.,w)); }
  float du=up>.25?smoothstep(.25,1.,up)*smoothstep(.25,.75,lo)*(.5+.5*mmN(p*160.)):0.;
  return vec3(s*.2+sm*.07,sc,du); }
/* a thin film the way eyes see one: thick films lose their colour, and the colours change how much is reflected instead of being laid on top */
vec3 mmFilmC(vec3 F,vec3 f0,float c,float nm){ float ct=sqrt(1.-(1.-c*c)/1.7689); vec3 ph=16.7133*nm*ct/vec3(650.,532.,450.), v=exp(-ph*ph*.0036), f=.5-.5*v*cos(ph);
  float g=mix(5.5,1.45,smoothstep(.06,.4,max(f0.r,max(f0.g,f0.b)))); return min(F*(.12+g*f),vec3(1.)); }
/* light on a very rough surface: flatter, and not darker at the rim (Fujii's form of Oren and Nayar) */
float mmRough(float r,float nl,float nv,float lv){ float s=lv-nl*nv, t=s>0.?max(max(nl,nv),1e-3):1., k=r*r*.95, A=1./(1.+.2877*k); return max(A*(1.+k*s/t),0.); }
/* one size of glitter: a cell of space holds one flake with its own tilt */
float mmGl(vec3 p,float s,vec3 N,vec3 H){ vec3 c=p/s, r=mmH3(floor(c)), q=fract(c)-.5-(r.zxy-.5)*.4; if(r.y>.5) return 0.; vec3 n=normalize(N+(r-.5)*vec3(1.5,1.5,1.5));
  float b=max(dot(n,H),0.); b*=b; b*=b; b*=b; b*=b; b*=b; b*=b; return b*b*(1.-smoothstep(.25,.6,length(q))); }
/* glitter fixed to the surface. The cells stay about two pixels wide whatever the distance: two sizes are blended, so none pops */
float mmGlint(vec3 p,vec3 N,vec3 H){ float px=max(length(dFdx(p)),length(dFdy(p)))*1.7, l=max(log2(px),log2(uLkD.z)), a=floor(l), f=l-a;
  return mix(mmGl(p,exp2(a),N,H),mmGl(p,exp2(a+1.),N,H),f); }
/* glow that moves: heat drifting through lava, embers breathing, lightning in slow pulses (under one a second, never a flicker) */
float mmFlow(vec3 p,float t){ float k=uLkC.y;
  ${MM_EXTRA_GLSL.flow}  if(k<1.5) return .3+1.45*smoothstep(.3,.72,mmF(p*2.1+vec3(.06*t,-.11*t,.05*t),3));
  if(k<2.5) return .25+1.5*smoothstep(.28,.75,mmF(p*3.4+vec3(0.,-.32*t,.12*t),3));
  float a=fract(t*.31), b=fract(t*.47+.4); return .4+1.3*exp(-a*3.5)*smoothstep(0.,.06,a)+.8*exp(-b*4.)*smoothstep(0.,.06,b); }
`,
  /* ---------------------------------------------------------------- the floor. const int uKind is the room */
  floor: `
uniform sampler2D uShD,uAoT,uMir,uCau,uG0,uG1; uniform vec4 uShK,uCauP,uCauC,uMirP; uniform vec2 uAoR; uniform float uAoE;
struct GND{ vec3 c; float h; float r; float g; float s; };   /* colour, height (m), roughness, how much it mirrors, sparkle */
float gFd(vec2 p,float cells){ return 1.-smoothstep(.25,.8,max(length(dFdx(p)),length(dFdy(p)))*cells); }
float gH(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float gN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gH(i),gH(i+vec2(1.,0.)),f.x),mix(gH(i+vec2(0.,1.)),gH(i+1.),f.x),f.y); }
float gF(vec2 p,int n){ float a=.5,s=0.,w=0.; for(int i=0;i<4;i++){ if(i>=n) break; s+=a*gN(p); w+=a; p=mat2(1.62,1.18,-1.18,1.62)*p+vec2(1.7,9.2); a*=.5; } return s/w; }
/* flat cells: distance to the nearest centre and the next, and a number for the cell */
vec3 gV(vec2 p){ vec2 i=floor(p), f=fract(p); float d1=8., d2=8., id=0.; for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 g=vec2(float(a),float(b)); float h=gH(i+g); vec2 o=g+vec2(h,fract(h*57.3))*.86+.07-f; float d=dot(o,o); if(d<d1){ d2=d1; d1=d; id=fract(h*91.7); } else if(d<d2) d2=d; } return vec3(sqrt(d1),sqrt(d2),id); }
/* boards: x colour, y gap, z grain */
vec3 gBoards(vec2 p,float w,float l){ float x=p.x/w, i=floor(x), o=mmH(vec3(i,1.,2.))*l, y=(p.y+o)/l, j=floor(y); vec2 f=vec2(fract(x)*w,fract(y)*l); float e=min(min(f.x,w-f.x),min(f.y,l-f.y)), fw=max(length(dFdx(p)),length(dFdy(p)));
  float g=1.-smoothstep(.002,.005+fw*1.2,e); float gr=gF(vec2(p.x*26.+3.*gN(p*vec2(3.,.8)),p.y*1.7+i*3.1+j*7.),3); return vec3(mmH(vec3(i,j,5.)),g*min(.004/max(fw,.004)+.25,1.),gr); }
GND ground(vec2 p){ GND G; G.c=uFloorC; G.h=0.; G.r=.6; G.g=0.; G.s=0.; float a;
  if(uKind==0){ G.r=.24; G.g=.36; return G; }                                                       /* a smooth studio sweep */
  float big=gF(p*.35,2);
  if(uKind==1){ vec2 q=p/.9, f=abs(fract(q)-.5)*.9; float e=.45-max(f.x,f.y), j=1.-smoothstep(.006,.02,e); a=gF(p*7.,4); G.c*=(.82+.3*a+.12*(mmH(vec3(floor(q),1.))-.5))*(1.-.5*j); G.h=.002*gN(p*60.)*gFd(p,60.)-.006*j; G.r=.7; return G; }   /* paving */
  if(uKind==2||uKind==4||uKind==10){ /* tarmac; damp, then wet, then raining an hour ago */
    float w=uKind==2?.25:uKind==4?.62:.6; a=gN(p*95.)*.6+gN(p*47.)*.4; float k=gFd(p,95.), pu=smoothstep(.56-.3*w,.66-.3*w,gF(p*.62+2.,4)+.05*(a-.5)); float dk=uKind==2?.9:.75;
    G.c*=mix(1.,.55+.9*a,k)*(.8+.4*big)*mix(1.,.5,pu)*dk; G.h=.004*a*k*(1.-pu); G.r=mix(uKind==2?.6:.36,.13,pu); G.g=mix(uKind==2?.05:.42,1.,pu);
    if(uKind==10){ float ln=(1.-smoothstep(.07,.085,abs(p.x+2.1)))*(1.-.5*gN(p*21.)); G.c=mix(G.c,vec3(.3,.29,.26),ln*(1.-.6*pu)); } return G; }
  if(uKind==3||uKind==16){ /* deck boards; a polished gallery floor */
    vec3 b=uKind==3?gBoards(p,.14,3.2):gBoards(p.yx,.11,1.5); G.c*=(.72+.5*b.x)*(.78+.42*b.z)*(1.-.85*b.y); G.h=.0009*b.z*gFd(p,60.)-.004*b.y; G.r=uKind==3?.5:.16; G.g=uKind==3?.12:.75; if(uKind==16) G.h*=.25; return G; }
  if(uKind==5||uKind==9){ /* short grass; leaves and moss under trees */
    float k=gFd(p,70.); if(uKind==5){ vec2 q=p+.03*vec2(gN(p*9.),gN(p*9.+7.)); float s=gN(q*vec2(85.,22.)), t=gN(q*vec2(24.,80.)+7.); a=mix(.5,max(s,t),k); G.c=mix(uFloorC*vec3(.4,.8,.3),uFloorC*vec3(1.05,1.5,.6),a)*(.45+.55*gF(p*1.4,4)+.6*mix(.5,gF(p*11.,3),gFd(p,20.))); G.h=.02*a*k; }
    else { vec3 v=gV(p*21.+.35*vec2(gN(p*31.),gN(p*31.+9.))); float ed=smoothstep(.0,.14,v.y-v.x), mo=smoothstep(.5,.62,gF(p*1.1+4.,4)); vec3 lf=mix(vec3(.2,.095,.03),vec3(.34,.21,.06),v.z)*(.55+.6*fract(v.z*7.)); G.c=mix(mix(vec3(.05,.035,.02),lf,mix(.8,ed,k)),vec3(.075,.13,.022)*(.6+.8*gN(p*55.)),mo); G.h=(.014*(1.-v.x)*(1.-mo)+.01*gN(p*55.)*mo)*k; }
    G.r=.85; return G; }
  if(uKind==6){ vec3 v=gV(p*6.); float gp=smoothstep(.03,.2,v.y-v.x), k=gFd(p,19.); vec3 u=gp<.999&&k>0.?gV(p*17.+3.):vec3(.4,.6,.5); vec3 c1=mix(vec3(.2,.2,.21),vec3(.34,.3,.26),fract(v.z*5.))*(.55+.7*v.z), c2=mix(vec3(.16,.15,.14),vec3(.28,.26,.23),u.z);
    G.c=mix(c2*mix(1.,.5+.8*smoothstep(.0,.25,u.y-u.x),k),c1*(.8+.4*gN(p*40.)),gp)*.95; G.h=.035*gp*(1.-v.x*v.x)+.008*(1.-u.x)*k; G.r=.6; return G; }   /* pebbles */
  if(uKind==7||uKind==8||uKind==14){ /* sand with wind (or water) ripples */
    float wv=gF(p*.8,3)*5., ph=(p.x*.55+p.y+wv*.32)*(uKind==14?15.:26.), k=gFd(p,uKind==14?5.:9.), r=sin(ph+1.3*gN(p*3.)); r=.5+.5*r; r=r*r*(3.-2.*r); float am=(uKind==8?.3:1.)*smoothstep(.2,.55,gF(p*.5+8.,3));
    a=gN(p*210.); G.c*=(.86+.22*big+.14*(r-.5)*am)*mix(1.,.84+.32*a,gFd(p,210.)); G.h=(uKind==14?.02:.0085)*r*am*k+.0012*a*gFd(p,210.); G.r=.8; G.s=uKind==7?.5:.3; if(uKind==14) G.s=0.; return G; }
  if(uKind==11){ a=gF(p*1.1,4); G.c*=.93+.12*a; G.h=.05*a+.0015*gN(p*130.)*gFd(p,130.); G.r=.7; G.s=1.; return G; }   /* snow */
  if(uKind==15){ vec2 q=p/2.4, f=abs(fract(q+.5)-.5)*2.4; float e=min(f.x,f.y), j=1.-smoothstep(.006,.016,e); a=gF(p*2.2,5); float st=smoothstep(.56,.7,gF(p*.8+6.,4)); G.c*=(.7+.5*a)*(1.-.35*st)*(1.-.6*j); G.h=.0012*gN(p*50.)*gFd(p,50.)-.004*j; G.r=mix(.42,.2,st); G.g=mix(.3,.6,st); return G; }   /* concrete with stains */
  return G; }
/* the shadow: sharp where the shape touches, wider the further the light has come past it. Looks for what is in the way first, then reads that wide */
float softShadow(vec3 P){ if(uShP.x<.5) return 1.; vec4 s=uShM*vec4(P,1.); vec3 q=s.xyz*.5+.5; vec2 b=abs(q.xy-.5); if(max(b.x,b.y)>.56||q.z>1.) return 1.;
  float an=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), R=uShK.x; mat2 M=mat2(cos(an),sin(an),-sin(an),cos(an)); float z=0., n=0.;
  for(int i=0;i<7;i++){ float r=sqrt((float(i)+.5)*.142857), t=2.39996323*float(i); vec2 o=M*vec2(cos(t),sin(t))*r*R; float d=texture(uShD,q.xy+o).r; if(d<q.z-.002){ z+=d; n+=1.; } }
  if(n<.5) return 1.; float w=clamp((q.z-z/n)*uShK.y,uShP.y*.9,R), l=0.;
  if(n>6.5&&w<R*.5){ float c4=0.; for(int i=0;i<4;i++){ float t=1.5707963*float(i); c4+=texture(uSh,vec3(q.xy+M*vec2(cos(t),sin(t))*w,q.z-.0012)); } if(c4<=0.) return 0.; }   /* all dark round about */
  for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)*.0833333), t=2.39996323*float(i); vec2 o=M*vec2(cos(t),sin(t))*r*w; l+=texture(uSh,vec3(q.xy+o,q.z-.0012)); }
  return l*.0833333; }
void main(){ vec3 V=normalize(uEye-vP); vec2 c=vP.xz-uObj.xz; GND G; vec3 N=vec3(0.,1.,0.);
  if(LF_GC){ ivec2 at=ivec2(gl_FragCoord.xy); vec4 g0=texelFetch(uG0,at,0), g1=texelFetch(uG1,at,0); G.c=g0.rgb; G.g=g0.a; G.r=g1.z; G.s=g1.w; G.h=0.; N=vec3(g1.x,sqrt(max(1.-dot(g1.xy,g1.xy),0.)),g1.y); }   /* worked out once for this view (mm_speed.js) */
  else {
  if(LF_GROUND) G=ground(vP.xz); else { G.c=uFloorC; G.h=0.; G.r=.24; G.g=uKind==0?.36:uKind==10||uKind==4||uKind==16?.6:0.; G.s=0.; }
  vec3 dx=dFdx(vP), dy=dFdy(vP); float hx=dFdx(G.h), hy=dFdy(G.h), det=dx.x*dy.z-dx.z*dy.x;
  if(abs(det)>1e-12){ vec2 g=vec2(hx*dy.z-hy*dx.z,hy*dx.x-hx*dy.x)/det; N=normalize(vec3(-g.x,1.,-g.y)); } }
  float sh=mix(1.,LF_SOFT?softShadow(vP)*mmGo(vP):mmShadow(vP,vec3(0.,1.,0.)),uFloorP.w), nl=max(dot(N,uKeyD),0.), ao, oc;
  if(LF_AO){ vec2 q=vec2(c.x*uAoR.x-c.y*uAoR.y,c.x*uAoR.y+c.y*uAoR.x)/uAoE; float k=1.-smoothstep(.8,1.,LF_NEAR?length(q):max(abs(q.x),abs(q.y))); ao=mix(1.,texture(uAoT,q*.5+.5).r,k); oc=1.-ao; }
  else { vec3 D=uObj.xyz-vP; float d=length(D); oc=clamp(uObj.w*uObj.w/max(d*d,1e-3),0.,1.)*max(D.y/d,0.); ao=1.-uFloorP.z*oc; }
  vec3 key=uKeyC*nl*sh*.3183099;
  if(LF_CAUS){ vec2 q=(vP.xz-uCauP.xy)/uCauP.z*.5+.5; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) key+=uKeyC*max(uKeyD.y,0.)*.3183099*min(textureLod(uCau,q,uCauP.w).rgb,vec3(30.))*uCauC.a; }
  vec3 col=G.c*(uGlowC*oc*1.6+mmIrr(N)*ao+key);
  float nv=max(dot(N,V),.02), fr=.04+.96*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y); float rr=mix(.6,G.r,G.g>0.?1.:0.);
  vec3 en=mmEnv(R,rr); float ks=mix(.3,1.,G.g)*mix(ao,1.,G.g*.5);
  if(LF_MIR&&G.g>0.){ /* the shape, drawn upside down below the floor, read wider the rougher the floor and the higher the thing it shows */
    vec2 uv=gl_FragCoord.xy*uMirP.xy+N.xz*vec2(.22,.3); vec2 h=normalize(uObj.xz-uEye.xz+1e-5); float t=max(dot(uObj.xz-vP.xz,h),0.)+.05, l=log2(1.+t*G.r*uMirP.z); vec4 m=textureLod(uMir,uv,l); float k=clamp(m.a,0.,1.);
    en=en*(1.-k)+m.rgb; ks=mix(ks,mix(.3,1.,G.g),k); fr+=.05*G.g*k; }
  col+=en*fr*ks;
  if(uKeySpec>0.&&G.g>0.){ vec3 H=normalize(uKeyD+V); float a=max(G.r*G.r,.02), nh=max(dot(N,H),0.), d=nh*nh*(a*a-1.)+1.; col+=uKeyC*nl*sh*G.g*.04*min(a*a/(3.14159*d*d),60.)*.25/max(nv,.1); }
  if(LF_GLINT&&G.s>0.) col+=uKeyC*sh*G.s*3.*mmGlint(vP,vec3(0.,1.,0.),normalize(uKeyD+V));
${MM_PHYS_GLSL.floor}
  float k=smoothstep(uFloorP.x,uFloorP.x*.3,length(c)); o=vec4(mix(mmBg(-V),col,k),1.); }`,
  /* ---------------------------------------------------------------- fuzz: thin shells round the shape, hairs only near the outline */
  shellVs: `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aT;
uniform mat4 uVP,uM; uniform vec4 uFz; uniform vec3 uEye; out vec3 vP,vN,vO,vNo; out vec2 vUv; out float vH;
void main(){ vH=(uFz.y-float(gl_InstanceID))/uFz.y;   /* the tips first: what they cover is then never worked out */ vec3 p=aP+aN*uFz.x*vH; p.y-=uFz.w*uFz.x*vH*vH; vec4 w=uM*vec4(p,1.); vP=w.xyz; vN=mat3(uM)*aN; vNo=aN; vUv=aUv; vO=aP; gl_Position=dot(normalize(vN),normalize(uEye-vP))>.46?vec4(0.,0.,-9.,1.):uVP*w; }`,
  shellFs: `
void main(){ vec3 V=normalize(uEye-vP), N=normalize(vN); float nv=dot(N,V); if(nv>.35||nv<-.3) discard;
  vec3 c=(vO+vec3(sin(vO.y*31.+vO.z*17.),0.,cos(vO.y*27.+vO.x*19.))*uFz.x*.35*vH*vH)*uFz.z, r=mmH3(floor(c)); vec3 q=fract(c)-.5-(r-.5)*.5;
  float len=.45+.55*r.y; if(vH>len) discard; float w=.5*(1.-vH/len), d=length(q), a=1.-smoothstep(w,w+.12,d); a*=smoothstep(.35,.16,nv+.16*(r.z-.5)); if(a<.12) discard;
  vec3 base; if(uTexOn==1){ vec3 n=abs(vNo), sg=vec3(vNo.x<0.?-1.:1.,vNo.y<0.?-1.:1.,vNo.z<0.?-1.:1.), O=vO*uMap.z; vec2 t=uMap.w<.5?vUv*uMap.xy:n.x>n.y&&n.x>n.z?vec2(-sg.x*O.z,O.y)+.37:n.y>n.z?vec2(O.x,-sg.y*O.z)+.71:vec2(sg.z*O.x,O.y); base=textureLod(uTAlb,t,3.).rgb*uTint; }
  else if(uPat==12) base=mix(uBase,uBase2,r.z*.55)*(.9+.2*r.x); else { MMPat pt=mmPattern(vO); base=mix(uBase,uBase2,pt.m)*pt.v; }
  float l=dot(N,uKeyD), sh=smoothstep(-.35,.45,l); vec3 ir=mmIrr(N), col=base*(uKeyC*sh*.3183099*max((l+.4)/1.4,0.)+ir)*mix(.74,1.12,vH)*(.8+.4*r.x);
  col+=ir*uSheen.rgb*.35*vH; o=vec4(col,min(a*1.3,1.)); }`,
  /* the shadow map's shader for a shape with holes */
  holeFs: `
void main(){ vec2 u=vUv*uMap.xy; if(uTexOn==1){ if(texture(uTH,u).r<uLkC.x*.5) discard; } else if(mmPat2(u,.5).m>.5) discard; o=vec4(1.); }`,
  /* ---------------------------------------------------------------- light through a clear shape. The light's own view of the front and the back, then
     one point for each of 144 by 144 rays: bent in, bent out, and dropped on the floor where it lands */
  lmapVs: `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP,uM; out vec3 vP,vN; void main(){ vec4 w=uM*vec4(aP,1.); vP=w.xyz; vN=mat3(uM)*aN; gl_Position=uVP*w; }`,
  lmapFs: `
in vec3 vP,vN; out vec4 o; uniform vec3 uC,uL; void main(){ o=vec4(normalize(vN),dot(uC-vP,uL)+3.); }`,
  splatVs: `
uniform sampler2D uFr,uBk; uniform vec3 uC,uL,uRt,uUp,uAb; uniform vec4 uSp,uCauP; uniform vec3 uCh; out vec3 vE;
void main(){ int n=int(uSp.x); ivec2 g=ivec2(gl_VertexID%n,gl_VertexID/n); vec2 uv=(vec2(g)+.5)/uSp.x; gl_PointSize=3.; gl_Position=vec4(9.,9.,9.,1.); vE=vec3(0.);
  vec4 f=textureLod(uFr,uv,0.); if(f.w<1.) return; vec3 N=normalize(f.xyz), I=-uL, P=uC+(uRt*(uv.x*2.-1.)+uUp*(uv.y*2.-1.))*uSp.y+uL*(3.-f.w); float ci=max(dot(N,uL),0.); vec3 t=refract(I,N,1./uSp.z);
  vec4 b=textureLod(uBk,uv,0.); if(b.w<1.) return; float d=max(b.w-f.w,.02); vec3 M=normalize(b.xyz);
  for(int i=0;i<3;i++){ vec3 Q=P+t*d-uC; vec2 v=vec2(dot(Q,uRt),dot(Q,uUp))/uSp.y*.5+.5; vec4 e=textureLod(uBk,v,0.); if(e.w<1.) break; M=normalize(e.xyz); d=max((e.w-f.w)/max(dot(t,I),.2),.02); }
  vec3 Q=P+t*d, u=refract(t,-M,uSp.z); if(dot(u,u)<.01||u.y>-.03) return; vec2 q=Q.xz+u.xz*(max(Q.y,0.)/-u.y); float f0=(uSp.z-1.)/(uSp.z+1.); f0*=f0; float F=f0+(1.-f0)*pow(1.-ci,5.), F2=f0+(1.-f0)*pow(1.-max(dot(u,M),0.),5.);
  vE=uCh*uSp.w*(1.-F)*(1.-F2)*pow(max(uAb,vec3(1e-4)),vec3(d)); gl_Position=vec4((q-uCauP.xy)/uCauP.z,0.,1.); }`,
  splatFs: `
in vec3 vE; out vec4 o; void main(){ vec2 d=gl_PointCoord-.5; o=vec4(vE*max(1.-length(d)*1.4,0.)*1.9,1.); }`
};
