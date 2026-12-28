/* =====================================================================
   Predator Engine · material manager · extras, shader text (material_manager/mm_extra_glsl_shared.js): MM_EXTRA_GLSL. v224.
   @after engine/material_manager/pe_shapes.js
   Only text, called by pe_mat_glsl_shared.js; mm_extra.js decides what is on. As in the finish, each part has a switch that a fitted shader has as true or false.
   uLkE = patches in a rainbow film (1 opal, 2 shell, oil and pearl; the part after the point is how strong), spare, what lies on top (1 snow, 2 moss, 3 dust), how much
   uLkD.w = check view (0 the finished picture, 1 plain clay, 2 surface direction, 3 texture squares)
   ===================================================================== */
const MM_EXTRA_GLSL = {
  flags: [['LK_PATCH', 'uLkE.x'], ['LK_TOP', 'uLkE.z'], ['LK_VIEW', 'uLkD.w']],
  decl: `uniform vec4 uLkE;
#define LK_PATCH (uLkE.x>0.)
#define LK_TOP (uLkE.z>0.)
#define LK_VIEW (uLkD.w>0.)
float mmNm,mmFy;   /* the film's thickness here (nm) and how much film there is */
`,
  mat: `
/* a film that is thicker in some places than in others. Opal: small patches, each its own colour, that light up at different angles. Shell and oil: slow bands */
void mmPatch(vec3 p,float c,inout vec3 base){ float k=floor(uLkE.x), s=fract(uLkE.x);
  if(k<1.5){ vec3 w=p*5.2+(mmN(p*4.)-.5)*1.6, V=mmV(w); float e=smoothstep(.0,.16,V.y-V.x), h=fract(V.z*7.31), on=smoothstep(.25,.85,.5+.5*sin(V.z*41.+c*9.));
    mmNm*=1.+s*(h*1.5-.62); vec3 f=mmFilm(c,250.+h*330.); base=mix(base,base*(.25+f*1.5),s*e*(.25+.75*on)); }
  else { float a=mmF(p*1.5+vec3(3.,7.,1.),4), b=mmF(p*vec3(3.2,4.4,3.2)+a*5.,4); float t=a*.9+b*.6; mmNm*=1.+s*(t*2.4-1.7);
    base=mix(base,base*(.45+1.1*mmFilm(c,220.+520.*t)),s*.45); } }
/* what has settled on the sides that face up. Gives how much of this point it covers, and turns the surface into it */
float mmTop(vec3 p,float ny,float nyb,float occ,inout vec3 base,inout float rough,inout float metal,out float h){
  float k=uLkE.z, n=mmF(p*3.1+5.,4), f=mmN(p*70.), g=mmN(p*17.+2.), up=mix(ny,nyb,.3);
  float e=up+(n-.5)*(k<1.5?.55:.95)+(1.-occ)*.12-(1.1-1.35*uLkE.w), c=k<1.5?smoothstep(.0,.17,e):k<2.5?smoothstep(.0,.2,e+(g-.5)*.25):smoothstep(-.1,.75,e)*(.72+.28*f);
  vec3 b=k<1.5?vec3(.84,.88,.93)*(.95+.05*f):k<2.5?mix(vec3(.035,.07,.012),vec3(.17,.24,.05),clamp(g*.8+f*.5-.15,0.,1.)):vec3(.4,.345,.27)*(.9+.2*f);
  base=mix(base,b,c); rough=mix(rough,k<1.5?.7:k<2.5?1.:.95,c); metal*=1.-c;
  h=k<1.5?smoothstep(.0,.4,e)*.03+n*.012+f*.0006:k<2.5?smoothstep(.0,.3,e)*.012+g*.007+f*.004:0.; return c; }
/* one square of the test pattern: colours that grow along u (red) and v (green), and a letter F, so a mirrored, turned or stretched texture shows at once */
vec3 mmSquares(vec2 u){ vec2 f=fract(u), q=floor(f*4.); float k=mod(q.x+q.y,2.); vec3 c=mix(vec3(.1,.11,.14),vec3(.5),k)+vec3(f.x,f.y,.12)*.45;
  bool F=(f.x>.3&&f.x<.42&&f.y>.18&&f.y<.82)||(f.x>.3&&f.x<.74&&f.y>.7&&f.y<.82)||(f.x>.3&&f.x<.64&&f.y>.45&&f.y<.56);
  float ed=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); return F?vec3(1.):ed<.012?vec3(1.,.75,.1):c; }
`,
  /* moving light, more kinds, put in front of the finish's own. 4 a bright line that climbs the shape, 5 one that runs round it, 6 outward along veins and threads, 7 the pattern moves by itself */
  flow: `if(k>3.5){ if(k>6.5) return 1.; float x=k<4.5?p.y*.62+.05*sin(p.x*7.+p.z*5.):k<5.5?atan(p.z,p.x)*.31831+floor(p.y*3.)*.37:mmF(p*1.5+4.,3)*3.2;
    float d=fract((k<4.5?x:-x)-t*(k>5.5?.24:.3)); d=k<4.5?d:1.-d; float w=exp(-d*6.)*smoothstep(0.,.2,d); return .55+3.6*w; }
  `,
  main: `
  mmNm=uFx.z; mmFy=uFx.y; float cov=0.; if(LK_PATCH) mmPatch(vO,max(dot(N,V),0.),base);
  if(LK_TOP){ float th; cov=mmTop(vO,Ng.y,N.y,ao,base,rough,metal,th); vec3 Nt=normalize(mix(Ng,mmBump(Ng,th),gz)); N=normalize(mix(N,Nt,cov)); ao=mix(ao,1.,cov*.8); }
  if(LK_VIEW){ cov=1.; base=vec3(.42); rough=.72; metal=0.; }
  float bare=1.-cov; mmFy*=bare; pt.n*=bare;`,
  end: `
  if(LK_VIEW){ if(uLkD.w>2.5){ vec2 u=tri?(an.x>an.y&&an.x>an.z?pX:an.y>an.z?pY:pZ):uvm; col=mmSquares(u)*(.25+1.3*dot(col,vec3(.333))); } else if(uLkD.w>1.5) col=pow(N*.5+.5,vec3(2.2)); }`
};
