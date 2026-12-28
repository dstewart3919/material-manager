/* =====================================================================
   Predator Engine · material manager · rectangle light and real strands, shader text (material_manager/mm_phys_glsl_shared.js): MM_PHYS_GLSL. v227.
   @after engine/material_manager/mm_plus_glsl_shared.js
   uAr0 = middle of the light, 1 when on      uAr1, uAr2 = half its width and half its height as directions      uAr3 = its light
   uSt = strands: length, curl, droop, width of one; uSt2 = clock, wind, how thick the coat is, 1 = colour from the texture
   ===================================================================== */
const MM_PHYS_GLSL = {
  light: `
uniform vec4 uAr0,uAr1,uAr2,uAr3;
vec3 mmArE(vec3 a,vec3 b){ float x=dot(a,b), y=abs(x), v=(.8543985+(.4965155+.0145206*y)*y)/(3.4175940+(4.1616724+y)*y); return cross(a,b)*(x>0.?v:.5*inversesqrt(max(1.-x*x,1e-7))-v); }
/* how much of what a point sees is the lit rectangle, weighted by the way it faces: the exact sum over the four edges */
float mmArD(vec3 P,vec3 N){ vec3 c=uAr0.xyz-P, r=uAr1.xyz, u=uAr2.xyz, a=normalize(c-r-u), b=normalize(c+r-u), d=normalize(c+r+u), e=normalize(c-r+u), F=mmArE(a,b)+mmArE(b,d)+mmArE(d,e)+mmArE(e,a);
  if(dot(F,c)<0.) F=-F; float l=length(F), z=dot(F,N); return max((l*l+z)/(l+1.),0.); }
float mmArG(float q,float w){ return .5*(tanh(min((1.-q)*w,9.))+tanh(min((1.+q)*w,9.))); }
/* its mirror image: where the reflected ray meets the rectangle's plane, with edges as soft as the surface is rough */
float mmArS(vec3 P,vec3 R,float rough){ vec3 c=uAr0.xyz-P, n=normalize(cross(uAr1.xyz,uAr2.xyz)); float d=dot(R,n), t=dot(c,n)/(abs(d)<1e-4?1e-4:d); if(t<=0.) return 0.; vec3 q=R*t-c; float a=max(rough*rough*1.25,.004)*t; vec2 h=vec2(length(uAr1.xyz),length(uAr2.xyz));
  return mmArG(abs(dot(q,uAr1.xyz))/(h.x*h.x),h.x/a)*mmArG(abs(dot(q,uAr2.xyz))/(h.y*h.y),h.y/a); }
/* a ball in the way of it, for the floor */
float mmArO(vec3 P,vec3 c,float r){ vec3 d=uAr0.xyz-P, o=c-P; float L=length(d); d/=L; float t=clamp(dot(o,d),0.,L), m=length(o-d*t), s=max(length(uAr1.xyz),length(uAr2.xyz))/L*t+.03; return smoothstep(r*.86-s,r*.86+s,m); }
`,
  shape: `
  if(uAr0.a>.5&&!(LK_SHADE&&LK_KF>3.5)){ vec3 l3=uAr3.rgb; vec3 c3=dif*l3*(mmArD(vP,Nb)*mix(1.,.6,uSss.a*.5)*ao+(uSss.a>0.?uSss.rgb*mmArD(vP,-Nb)*uSss.a*exp(-thick*2.):vec3(0.)))*(1.-trans); c3+=l3*mmArS(vP,Rr,rough)*Fe*so; if(uCoat.x>0.) c3=c3*(1.-.05*uCoat.x)+l3*mmArS(vP,reflect(-V,N),uCoat.y)*(.04+.96*pow(1.-nv,5.))*uCoat.x; col+=c3*bare; }`,
  floor: `
  if(uAr0.a>.5){ float k3=mmArO(vP,uObj.xyz,uObj.w*.8); col+=G.c*uAr3.rgb*mmArD(vP,N)*k3+uAr3.rgb*mmArS(vP,R,max(rr,.12))*fr*mix(.3,1.,G.g)*k3; }`,
  strandVs: `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUv; layout(location=3) in vec4 aT;
uniform mat4 uVP,uM; uniform vec3 uEye; uniform vec4 uSt,uSt2; out vec3 vP,vN,vB; out vec2 vUv; out vec4 vR; out float vH; out float vS;
vec3 sAt(float t,vec3 T,vec3 B,vec3 n){ float l=uSt.x*(.55+.6*aT.y), g=uSt.z; vec3 dn=vec3(0.,-1.,0.); dn-=n*min(dot(dn,n),0.)*1.04; float a=aT.z*6.2831853; dn+=(T*cos(a)+B*sin(a))*.3;
  float c=uSt.y*.055, w=a*3.+t*(4.+uSt.y*13.); vec3 p=aP+n*l*t*(1.-.5*g*t)+dn*l*g*t*t*.72+(T*cos(a*5.)+B*sin(a*5.))*l*.13*t+(T*cos(w)+B*sin(w))*c*min(t*2.,1.);
  p+=vec3(1.,0.,.3)*uSt2.y*l*t*t*(.6+.4*sin(uSt2.x*2.3+aP.x*3.+aP.y*2.+aT.x*1.5)+.15*sin(uSt2.x*7.+aT.w*9.)); p.y=max(p.y,.006); return p; }
void main(){ int i=gl_VertexID/2; float s=float(gl_VertexID%2)*2.-1., t=float(i)/7.; vec3 n=normalize(aN), T=normalize(abs(n.y)<.9?cross(vec3(0.,1.,0.),n):cross(vec3(1.,0.,0.),n)), B=cross(n,T);
  vec3 p=sAt(t,T,B,n), q=sAt(t+.03,T,B,n)-sAt(max(t-.03,0.),T,B,n); mat3 m=mat3(uM); vec4 w=uM*vec4(p,1.); vB=normalize(m*q+1e-7); vec3 V=normalize(uEye-w.xyz), sd=normalize(cross(vB,V)+1e-6);
  w.xyz+=sd*s*uSt.w*(1.-.88*t*t)*(.7+.6*aT.w); vP=w.xyz; vN=normalize(m*n); vUv=aUv; vR=aT; vH=t; vS=s; gl_Position=uVP*w; }`,
  strandFs: `
in vec3 vP,vN,vB; in vec2 vUv; in vec4 vR; in float vH,vS; out vec4 o; uniform vec3 uEye,uBase,uBase2,uTint; uniform vec4 uMap,uSurf,uSt2; uniform sampler2D uTAlb;
`,
  strandMain: `
void main(){ vec3 V=normalize(uEye-vP), L=uKeyD, B=normalize(vB); vec3 c=uSt2.w>.5?textureLod(uTAlb,vUv*uMap.xy,2.).rgb*uTint:mix(uBase,uBase2,vR.x*.6); c*=(.62+.7*vR.w)*mix(.8,1.15,vH);
  vec3 N=normalize(mix(vN,normalize(cross(B,cross(V,B))),.45)); float ao=mix(.22,1.,smoothstep(0.,.85,vH)), sh=mix(mmShadow(vP,vN*.0),1.,.12), ro=clamp(uSurf.y,.18,.8);
  float tl=dot(B,L); vec3 dd=c*(uKeyC*sh*mix(.35,1.,vH)*(.3+.7*sqrt(max(1.-tl*tl,0.)))*clamp((dot(vN,L)+.5)/1.5,0.,1.)*.42+mmIrr(N)*ao*1.05);
  o=vec4(mix(dd,mmHair(c,B,N,V,L,uKeyC*sh*mix(.35,1.,vH),uKeyC*mix(sh,1.,.3),vR.x,vR.w,ao*ao,ro,vP),.24)+(uAr0.a>.5?c*uAr3.rgb*mmArD(vP,N)*ao:vec3(0.)),1.); }`
};
