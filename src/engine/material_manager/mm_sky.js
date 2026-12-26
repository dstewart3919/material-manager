/* =====================================================================
   Predator Engine · material manager · skies, focus and glow (material_manager/mm_sky.js): twelve more rooms for MM_ENV, and the display half of
   MaterialManagerFX. v216.   @after engine/material_manager/mm_env.js
   rooms       MM_ENV gets twelve painted places beside its five simple ones. A room is one function of direction, sky(d), so the backdrop, the
     reflections, the light through glass and the soft light on matte things all come from the same place and always agree.
   focus       the backdrop is out of focus the way a lens does it: every direction averaged over a disc, bright lights kept bright, so lamps turn into
     discs. Worked out once into a cube when the room or the blur changes, one read a pixel after that. Blur 0 draws the room directly, sharp.
   floor       smooth things reflect the floor they stand on, with the shape's shadow on it (one shadow read); glowing things light it
   glow        the material shader writes how much of a pixel is its own light into the fourth channel; the bloom's first pass spreads that light
     whatever its brightness, and everything else only above the usual threshold
   picker      a button on the bottom bar opens the rooms with a small picture of each (mm_sky_pics.js, made once from the same shaders)
   ===================================================================== */
{
  const add = (name, key, col, spec, soft, floor, more) => {
    MM_ENV.names.push(name);
    MM_ENV.rooms.push({ key, col, spec, soft, floor, ...more });
  };
  add('Golden clouds', [.62, .3, .5], [3.3, 2.05, 1.05], 1, 1.3, [.13, .115, .08], { fade: 9 });
  add('Mountain lake', [-.5, .62, .45], [3.2, 3.05, 2.8], 1, 1.1, [.17, .165, .15], { fade: 9 });
  add('Desert dunes', [.55, .5, .5], [3.6, 3.05, 2.3], 1, 1, [.42, .29, .16], { fade: 9 });
  add('Tropical beach', [.4, .72, .45], [3.5, 3.3, 2.95], 1, 1, [.5, .43, .31], { fade: 9 });
  add('Forest clearing', [-.35, .8, .4], [2.5, 2.4, 1.7], 1, 2.2, [.1, .1, .045], { fade: 9 });
  add('City at night', [-.6, .6, .5], [1.1, .85, .6], 0, 3.5, [.05, .052, .06], { fade: 9, keyIn: 1 });
  add('Northern lights', [-.3, .75, .5], [.32, .9, .62], 0, 6, [.5, .55, .62], { fade: 9 });
  add('Deep space', [.7, .35, .55], [4, 3.9, 3.7], 1, .6, [0, 0, 0], { none: 1 });
  add('Nebula cloud', [-.5, .45, .6], [1.6, .9, 1.7], 0, 4, [0, 0, 0], { none: 1 });
  add('Under the sea', [.1, .97, .2], [.7, 1.75, 1.85], 0, 4, [.3, .3, .22], { fade: 9 });
  add('Old warehouse', [-.7, .55, .35], [2.4, 2.2, 1.85], 0, 2.4, [.15, .145, .135], { fade: 11 });
  add('Art gallery', [.3, .9, .35], [1.7, 1.62, 1.5], 0, 2.8, [.3, .23, .16], { fade: 11 });
}
MM_ENV.skyGlsl = `uniform float uSun; uniform vec3 uSunD,uSunC;
float q1(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float qn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(q1(i),q1(i+vec3(1,0,0)),f.x),mix(q1(i+vec3(0,1,0)),q1(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(q1(i+vec3(0,0,1)),q1(i+vec3(1,0,1)),f.x),mix(q1(i+vec3(0,1,1)),q1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float qf(vec3 p,int n){ float a=.5,s=0.,w=0.; for(int i=0;i<6;i++){ if(i>=n) break; s+=a*qn(p); w+=a; p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s/w; }
float rdg(vec2 u,float k,float s){ return 1.-abs(qf(vec3(u*k,s),5)*2.-1.); }
/* clouds on a flat layer overhead, lighter on the side towards the sun */
vec3 clouds(vec3 d,vec3 c,vec3 s,vec3 lit,vec3 shd,float cover){ if(d.y<.005) return c; vec2 p=d.xz/(d.y+.12)*1.15;
  float a=qf(vec3(p,3.),6), b=qf(vec3(p+s.xz*.3,3.),4), t=.64-.26*cover, m=smoothstep(t,t+.15,a);
  return mix(c,mix(shd,lit,clamp(.55+(a-b)*4.,0.,1.)),m*smoothstep(.005,.14,d.y)); }
vec3 sunny(vec3 d,vec3 c){ float s=max(dot(d,uSunD),0.); return c+uSunC*(pow(s,90.)*.35+pow(s,8.)*.06); }
/* where a ray from o meets the inside of a box, and which wall it is */
vec3 wall(vec3 d,vec3 o,vec3 b,out vec3 n){ vec3 t=(sign(d)*b-o)/(d+sign(d)*1e-5); float m=min(t.x,min(t.y,t.z)); n=m==t.x?vec3(1.,0.,0.):m==t.y?vec3(0.,1.,0.):vec3(0.,0.,1.); return o+d*m; }
float win(vec2 f,vec2 a,vec2 b){ vec2 s=smoothstep(a-.012,a+.012,f)*(1.-smoothstep(b-.012,b+.012,f)); return s.x*s.y; }
vec3 place(vec3 d){
  float h=max(d.y,0.), len=max(length(d.xz),1e-3), e=d.y/len; vec2 u=d.xz/len; float az=atan(d.z,d.x)*.15915494+.5; vec3 c;
  if(uKind==5){ /* golden clouds over dark hills */
    c=mix(vec3(1.2,.62,.3),vec3(.15,.25,.55),pow(h,.42)); c=sunny(d,c); c=clouds(d,c,uSunD,vec3(1.75,1.08,.66),vec3(.42,.3,.4),.75);
    for(int i=0;i<3;i++){ float fi=float(i), r=.05-.024*fi+.075*(qf(vec3(u*(1.6+fi),fi*7.),4)-.5);
      if(e<r){ c=mix(vec3(.62,.36,.24),vec3(.075,.06,.035),(fi+1.)/3.); c*=.8+.5*qn(vec3(u*30.,e*60.)); } }
    if(e<-.05) c=mix(c,vec3(.14,.115,.06)*(.7+.6*qf(vec3(d.xz/-d.y*2.,1.),4)),smoothstep(-.05,-.14,e)); return c; }
  if(uKind==6){ /* a lake below snowy mountains; the lower half is the upper half in the water */
    float lo=step(d.y,0.); vec3 m=vec3(d.x,abs(d.y),d.z); if(lo>.5) m.y+=.012*(qn(vec3(d.xz/max(-d.y,.02)*vec2(3.,9.),2.))-.5); m.y=max(m.y,0.); float me=m.y/len;
    c=mix(vec3(.82,.93,1.1),vec3(.14,.32,.78),pow(m.y,.45)); c=sunny(vec3(m.x,m.y,m.z),c); c=clouds(m,c,uSunD,vec3(1.35),vec3(.62,.67,.76),.45);
    float r1=.03+.3*pow(rdg(u,2.6,1.),2.4)+.03*qf(vec3(u*14.,5.),3);
    if(me<r1){ float lt=clamp(.5+(qf(vec3(u*9.,me*9.),5)-.5)*2.6+dot(u,uSunD.xz)*.35,0.,1.), sn=smoothstep(.07,.14,me+.07*(qf(vec3(u*12.,me*14.),4)-.5));
      c=mix(mix(vec3(.13,.15,.19),vec3(.4,.38,.36),lt),mix(vec3(.42,.52,.72),vec3(1.2,1.18,1.14),lt),sn); c=mix(c,vec3(.55,.68,.88),.28); }
    float r2=.004+.03*qf(vec3(u*5.,8.),4)+.009*(1.-abs(fract(az*900.)-.5)*1.7)*(.5+q1(vec3(floor(az*900.),3.,3.)));
    if(me<r2) c=vec3(.035,.07,.045)*(.7+.9*qn(vec3(u*60.,me*90.)));
    if(lo>.5){ c=mix(c*vec3(.55,.68,.72),vec3(.04,.12,.15),.25+.3*smoothstep(0.,.5,-d.y)); float sh=smoothstep(-.2,-.32,e+.05*(qf(vec3(u*6.,2.),3)-.5));
      c=mix(c,vec3(.24,.23,.21)*(.45+1.1*q1(floor(vec3(d.xz/min(d.y,-.05)*9.,1.)))),sh); } return c; }
  if(uKind==7){ /* dunes, one behind the other */
    c=mix(vec3(1.05,.86,.66),vec3(.2,.42,.85),pow(h,.38)); c=sunny(d,c);
    for(int i=0;i<4;i++){ float fi=float(i), r=.045-.045*fi+.075*(rdg(u,1.3+.35*fi,fi*5.+1.)-.55);
      if(e<r){ float lt=smoothstep(-.05,.06,qf(vec3(u*(3.+fi)+.05*uSunD.xz,fi),4)-qf(vec3(u*(3.+fi),fi),4)+.01+(r-e)*.05), rp=.93+.14*sin((e*900./(1.+fi)+qf(vec3(u*8.,e*9.),3)*22.));
        c=mix(vec3(.4,.2,.11),vec3(1.15,.74,.4),lt)*rp; c=mix(c,vec3(1.,.82,.62),.45*(1.-(fi+1.)/4.)); } } return c; }
  if(uKind==8){ /* sea, surf and pale sand */
    c=mix(vec3(.75,.98,1.15),vec3(.1,.36,.86),pow(h,.42)); c=sunny(d,c); c=clouds(d,c,uSunD,vec3(1.5),vec3(.8,.86,.95),.42);
    if(e<0.){ vec2 p=d.xz/-d.y; float w=qf(vec3(p*vec2(1.4,1.4),1.),4), sea=smoothstep(-.3,-.02,e); c=mix(vec3(.22,.85,.78),vec3(.02,.26,.5),sea)*(.8+.45*w);
      c+=vec3(1.)*pow(max(dot(normalize(vec3(d.x,-d.y,d.z)+.09*(w-.5)),uSunD),0.),60.)*1.5; float sh=e+.03*(qf(vec3(u*7.,4.),3)-.5);
      c=mix(c,vec3(1.2),smoothstep(.022,.0,abs(sh+.27))*(.4+w)); c=mix(c,vec3(.95,.8,.58)*(.86+.3*qf(vec3(p*7.,7.),4)),smoothstep(-.275,-.3,sh)); }
    float is=.035*smoothstep(.25,.0,abs(az-.72)*2.2)*qf(vec3(u*22.,1.),4)*2.; if(e>0.&&e<is) c=vec3(.05,.14,.09); return c; }
  if(uKind==9){ /* trunks and leaves, light falling through */
    float lf=qf(d*vec3(9.,9.,9.),5), up=smoothstep(-.1,1.,d.y); c=mix(vec3(.3,.42,.14),vec3(.1,.2,.05),qf(d*vec3(4.,4.,4.)+3.,4)); c*=.55+1.2*lf;
    float hole=smoothstep(.56,.68,qf(d*7.+11.,4)); c=mix(c,vec3(1.5,1.6,1.15),hole*(.25+.75*up)); c+=vec3(.55,.55,.2)*smoothstep(.15,-.02,abs(e-.05))*.7;
    for(int i=0;i<3;i++){ float fi=float(i), N=46.-13.*fi, a=az*N+.35*(qn(vec3(e*2.,fi,mod(floor(az*N),N)))-.5), id=mod(floor(a),N), rn=q1(vec3(id,fi,5.)), x=abs(fract(a)-.3-.4*rn);
      float wd=(.09+.09*rn)*(1.+.35*exp(-max(e+.25,0.)*7.)); if(rn>.3&&x<wd&&e>-.28+.07*(2.-fi)){ vec3 tr=mix(vec3(.24,.25,.13),vec3(.055,.045,.03),(fi+1.)/3.); c=tr*(.6+.9*qn(vec3(a*60.,e*9.,fi)))*(1.+1.4*smoothstep(.3,1.,x/wd*sign(fract(a)-.3-.4*rn))); } }
    if(e<-.1){ vec2 p=d.xz/-d.y; vec3 g=mix(vec3(.07,.1,.025),vec3(.2,.17,.06),qf(vec3(p*3.,2.),4)); g+=vec3(.6,.55,.22)*smoothstep(.56,.7,qf(vec3(p*1.1,9.),3)); c=mix(c,g,smoothstep(-.1,-.22,e)); }
    float ray=pow(qn(vec3(az*60.+e*4.,1.,1.)),3.); return c+vec3(.5,.48,.25)*ray*smoothstep(-.2,.5,e)*.35; }
  if(uKind==10){ /* lit windows and street lamps, and the wet road below with both in it */
    float lo=step(e,0.), me=lo>.5?-e*.8:e; c=mix(vec3(.15,.09,.11),vec3(.012,.016,.04),smoothstep(0.,.6,me));
    for(int i=0;i<3;i++){ float fi=float(i), N=34.-9.*fi, a=az*N+fi*.37, id=mod(floor(a),N), rn=q1(vec3(id,fi,2.)), hh=(.16+.62*rn*rn)*(1.-.18*fi), x=fract(a);
      if(me<hh&&x>.05){ c=vec3(.02,.023,.034)*(1.+fi*.3); vec2 g=vec2(x*(7.+floor(rn*5.)),me*(46.-9.*fi)), w=fract(g), k=floor(g); float r=q1(vec3(k,id+fi*50.));
        if(r>.52&&me>.035) c+=mix(vec3(2.6,1.7,.8),r>.86?vec3(1.1,1.9,2.8):vec3(2.9,2.3,1.5),fract(r*17.))*win(w,vec2(.2,.25),vec2(.8,.75))*(.35+1.5*fract(r*31.));
        if(rn>.75&&me>hh-.05&&me<hh-.02) c+=(fract(rn*13.)>.5?vec3(4.,.25,.9):vec3(.2,1.7,4.)); } }
    float N=26., a=az*N, x=fract(a)-.5, r=q1(vec3(mod(floor(a),N),7.,1.)); float lamp=smoothstep(.02,.006,length(vec2(x/N*6.28,me-.05-.03*r))); c+=mix(vec3(16.,8.,2.6),vec3(15.,2.,1.2),step(.72,r))*lamp;
    if(lo>.5){ c=c*vec3(.42,.42,.5)*smoothstep(1.,.05,-e)+vec3(.018,.02,.026); }
    c+=vec3(1.,.8,.55)*4.*box(d,normalize(vec3(-.6,.6,.5)),vec2(.3,.2))*(1.-uNoKey)*step(.5,1.-uSun); return c; }
  if(uKind==11){ /* aurora over snow */
    c=mix(vec3(.05,.12,.17),vec3(.008,.016,.05),pow(h,.5)); vec3 st=d*150.; c+=vec3(1.)*step(.9965,q1(floor(st)))*smoothstep(.5,.1,length(fract(st)-.5))*2.*step(0.,d.y);
    if(d.y>0.){ vec2 p=d.xz/(d.y+.2); for(int i=0;i<3;i++){ float fi=float(i), w=qf(vec3(p*.55+fi*3.1,fi),4), b=exp(-abs(p.x*.5+p.y*.25+(w-.5)*5.-1.+fi*.9)*4.5), st2=.55+.45*qn(vec3(p*9.+w*8.,fi));
        c+=mix(vec3(.12,1.5,.65),vec3(.75,.25,1.2),smoothstep(.25,.85,d.y))*b*st2*1.25; } }
    for(int i=0;i<2;i++){ float fi=float(i), r=.05-.035*fi+.08*(rdg(u,1.8+fi*1.6,fi+2.)-.5); if(e<r) c=mix(vec3(.1,.19,.26),vec3(.16,.27,.33),fi)*(.7+.6*qf(vec3(u*11.,e*16.),4)); }
    if(e<-.02) c=mix(c,vec3(.2,.34,.4)*(.75+.5*qf(vec3(d.xz/-d.y*2.,1.),4)),smoothstep(-.02,-.12,e));
    float tr=.012+.035*q1(vec3(floor(az*320.),1.,1.))*step(.45,qn(vec3(u*6.,1.))); if(e>-.05&&e<tr*(1.-abs(fract(az*320.)-.5)*1.6)) c=vec3(.01,.02,.024); return c; }
  if(uKind==12){ /* stars, a planet with a lit edge, a far moon */
    c=vec3(.004,.005,.01)+vec3(.05,.04,.075)*pow(qf(d*2.6+4.,5),3.)*2.; for(int i=0;i<2;i++){ vec3 s=d*(90.+110.*float(i)); float r=q1(floor(s)); c+=mix(vec3(1.,.82,.6),vec3(.7,.85,1.),fract(r*91.))*step(.988,r)*smoothstep(.45,.05,length(fract(s)-.5))*(1.+5.*fract(r*331.)); }
    vec3 pd=normalize(vec3(-.72,.07,-.66)); float cs=dot(d,pd), R=.975; if(cs>R){ float sr=sqrt(1.-R*R), rr=sqrt(max(1.-cs*cs,0.))/sr, z=sqrt(max(1.-rr*rr,0.)); vec3 px=normalize(d-pd*cs+1e-5), n=normalize(px*rr-pd*z);
        float l=max(dot(n,uSunD),0.), cl=smoothstep(.5,.66,qf(n*3.4+vec3(0.,n.y*3.,0.),6)), ld=smoothstep(.5,.54,qf(n*1.9+7.,5)); vec3 g=mix(vec3(.02,.1,.28),mix(vec3(.1,.17,.06),vec3(.36,.28,.15),qf(n*6.,3)),ld); g=mix(g,vec3(1.),cl*.85);
        c=g*l*2.3+vec3(.25,.55,1.2)*pow(1.-z,3.)*(l*1.8+.03); } else c+=vec3(.2,.45,1.)*smoothstep(R-.008,R,cs)*.35*max(dot(normalize(d-pd*cs),uSunD)+.4,0.);
    vec3 md=normalize(vec3(.75,.32,-.5)); float mc=dot(d,md); if(mc>.9965) c=vec3(.75,.72,.68)*(.5+.6*qf(d*60.,4))*max(dot(normalize(d-md*mc+1e-5),uSunD)*.8+.35,.02); return c; }
  if(uKind==13){ /* coloured gas and stars */
    vec3 w=vec3(qf(d*2.+1.,4),qf(d*2.+9.,4),qf(d*2.+17.,4)); float a=qf(d*2.4+w*2.4,6), b=qf(d*3.1+w.zxy*2.+5.,6); c=vec3(.02,.01,.04);
    c+=vec3(1.5,.28,.75)*pow(smoothstep(.38,.75,a),2.)*1.6+vec3(.1,.55,1.5)*pow(smoothstep(.42,.76,b),2.)*1.7+vec3(1.7,1.,.45)*pow(smoothstep(.55,.8,a*.5+b*.55),2.)*1.4; c*=1.-.75*smoothstep(.5,.68,qf(d*4.4+w*3.,5));
    vec3 s=d*110.; float r=q1(floor(s)); return c+vec3(1.,.95,1.)*step(.988,r)*smoothstep(.45,.05,length(fract(s)-.5))*(1.+6.*fract(r*331.)); }
  if(uKind==14){ /* looking about under water */
    c=mix(vec3(.01,.11,.2),vec3(.08,.62,.72),pow(clamp(d.y*.5+.5,0.,1.),2.2)); vec2 p=d.xz/(abs(d.y)+.18);
    float k=pow(1.-abs(qf(vec3(p*2.2,1.),4)*2.-1.),7.); if(d.y>0.) c+=vec3(.7,1.5,1.4)*(k*.9+.7*smoothstep(1.3,0.,length(p)))*smoothstep(.12,.8,d.y);
    float ray=pow(qn(vec3(p*1.6,4.)),2.5); c+=vec3(.12,.4,.4)*ray*smoothstep(-.3,.6,d.y);
    float r=-.03+.16*(rdg(u,2.3,3.)-.6); if(e<r) c=mix(vec3(.03,.13,.17),vec3(.05,.2,.21),qf(vec3(u*13.,e*13.),4));
    if(e<-.12) c=mix(c,vec3(.34,.5,.42)*(.55+.4*qf(vec3(p*5.,2.),4)+.8*k),smoothstep(-.12,-.45,e)); vec3 bb=d*34.; float br=q1(floor(bb)); c+=vec3(.4,.8,.8)*step(.972,br)*smoothstep(.06,.0,abs(length(fract(bb)-.5)-.2)); return c; }
  vec3 n, p;
  if(uKind==15){ /* a long brick hall: tall windows one side, strip lights, columns */
    p=wall(d,vec3(0.,1.2,0.),vec3(9.,6.,16.),n);
    if(n.y>.5&&d.y>0.){ c=vec3(.05,.052,.055)*(.8+.5*step(.92,fract(p.z*.5))); c+=vec3(.95,1.,1.1)*9.*win(fract(vec2(p.x/6.+.5,p.z/5.)),vec2(.44,.2),vec2(.56,.8)); }
    else if(n.y>.5) c=vec3(.13,.125,.115)*(.65+.7*qf(p*1.3,5)); 
    else if(n.x>.5){ vec2 f=fract(vec2(p.z/4.,0.)); vec2 g=vec2(p.z*1.4+.5*mod(floor(p.y*4.),2.),p.y*4.), bf=fract(g); c=vec3(.26,.13,.085)*(.65+.6*q1(vec3(floor(g),1.)))*(.55+.45*step(.06,bf.x)*step(.1,bf.y));
      float wi=win(vec2(f.x,(p.y+.5)/5.4),vec2(.18,.12),vec2(.82,.92)); vec2 q=fract(vec2(f.x*6.25+.38,(p.y+.5)*1.3)); float bar=step(.07,q.x)*step(.08,q.y); if(d.x<0.) c=mix(c,vec3(2.3,2.25,2.05)*(1.-.75*uNoKey)*mix(.03,1.,bar),wi); else c=mix(c,vec3(.3,.36,.42)*mix(.1,1.,bar),wi*.9); }
    else { c=vec3(.2,.19,.18)*(.7+.6*qf(p*1.1,5)); c=mix(c,vec3(.1,.13,.16),win(vec2(p.x/9.*.5+.5,(p.y+6.)/12.),vec2(.32,.0),vec2(.68,.78))); }
    for(int i=0;i<2;i++){ float sx=i==0?-4.5:4.5, t=sx/(d.x+1e-5); if(t>0.){ vec3 q=d*t; if(abs(q.z)<15.&&q.y<4.8&&q.y>-7.2&&abs(fract(q.z/4.+.5)-.5)<.045) c=vec3(.12,.125,.13)*(1.4-.8*float(i)); } } return c; }
  /* a white gallery: track lights, big paintings, a wooden floor */
  p=wall(d,vec3(0.,.4,0.),vec3(8.,3.6,8.),n);
  if(n.y>.5&&d.y>0.){ c=vec3(.62,.61,.6); vec2 g=fract(vec2(p.x/4.,p.z/2.)+.5)-.5; float tr=min(abs(abs(p.x)-5.),abs(abs(p.z)-5.)); c=mix(c,vec3(.05),step(tr,.06)); c+=vec3(1.,.95,.86)*14.*smoothstep(.13,.09,length(g*vec2(4.,2.)))*step(length(p.xz),5.6); }
  else if(n.y>.5){ float b=p.x*2.6; c=mix(vec3(.3,.19,.1),vec3(.44,.29,.17),q1(vec3(floor(b),floor(p.z*.4+q1(vec3(floor(b),1.,1.))*4.),1.)))*(.75+.4*qn(vec3(b*9.,p.z*1.2,1.)))*(1.-.5*step(fract(b),.03)); }
  else { float s=n.x>.5?p.z:p.x, id=floor(s/4.)+(n.x>.5?10.:20.)*sign(n.x>.5?d.x:d.z); vec2 f=vec2(fract(s/4.),(p.y+3.6)/7.2); c=vec3(.78,.765,.74)*(.5+.5*smoothstep(-3.8,2.6,p.y)); c*=.8+.5*exp(-pow((f.x-.5)*3.2,2.))*smoothstep(0.,.9,f.y);
    float fr=win(f,vec2(.17,.36),vec2(.83,.84)), im=win(f,vec2(.19,.385),vec2(.81,.815)); vec3 k=vec3(q1(vec3(id,1.,1.)),q1(vec3(id,2.,1.)),q1(vec3(id,3.,1.))); float a=qf(vec3(f*vec2(3.,2.),id*3.),5), b=qf(vec3(f*vec2(5.,4.)+a*2.,id*5.),4);
    vec3 art=mix(mix(k,vec3(.95,.85,.7),smoothstep(.4,.6,a)),k.zxy*.45,smoothstep(.48,.56,b)); c=mix(c,vec3(.04),fr); c=mix(c,art*.85,im); }
  return c; }
vec3 sky(vec3 d){ vec3 c=uKind<5?room(d):place(d); if(uSun>.5) c+=min(uSunC*9.,vec3(30.))*smoothstep(.99955,.9998,dot(d,uSunD)); return min(c,vec3(40.)); }
`;
Object.assign(MM_ENV, {
  /* the shader for one room and one job, kept once built: 'cube' paints a cube face, 'bg' draws straight to the view */
  skyProg(k, job) {
    const P = this.sp || (this.sp = {}), key = job + k;
    if (P[key])
      return P[key];
    const g = this.glsl.replace('uniform int uFace,uKind;', `uniform int uFace; const int uKind=${k};`) + this.skyGlsl;
    const H = '#version 300 es\nprecision highp float; precision highp int;\nin vec2 vUv; out vec4 o;\n';
    return P[key] = program(H + g + (job === 'cube' ? 'void main(){ o=vec4(sky(faceDir(gl_FragCoord.xy)),1.); }' : `uniform mat4 uIVP; uniform vec3 uEye; uniform vec2 uEnvR; uniform float uEnvI;
void main(){ vec4 p=uIVP*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(p.xyz/p.w-uEye); o=vec4(sky(vec3(d.x*uEnvR.x-d.z*uEnvR.y,d.y,d.x*uEnvR.y+d.z*uEnvR.x))*uEnvI,1.); }`));
  },
  sunU(k, on) {
    const R = this.rooms[k], l = Math.hypot(...R.key);
    return { uSun: on && R.spec ? 1 : 0, uSunD: R.key.map(v => v / l), uSunC: R.col };
  },
  mipCube(t) {
    gl.activeTexture(gl.TEXTURE0 + 15);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
    gl.activeTexture(gl.TEXTURE0);
  },
  flat() {
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.colorMask(true, true, true, true);
  },
  /* the room for lighting: reflections by roughness and soft light. size 256 (sharper mirrors) or 128 (as before v216) */
  build(kind, size) {
    const k = Math.max(0, typeof kind === 'number' ? kind : this.names.indexOf(kind)), R = this.rooms[k], pre = this.progs().pre, S = size || 128, M = Math.log2(S), G = this.skyProg(k, 'cube');
    this.flat();
    const src = this.cube(S, M + 1);
    this.faces(G, { uNoKey: 0, ...this.sunU(k, 0) }, src, S, 0);
    this.mipCube(src);
    const env = this.cube(S, M);
    for (let m = 0; m < M; m++)
      this.faces(pre, { uRough: m / (M - 1), uSrcSize: S, uMode: 0 }, env, S >> m, m, src);
    const nk = this.cube(64, 7);
    this.faces(G, { uNoKey: 1, ...this.sunU(k, 0) }, nk, 64, 0);
    this.mipCube(nk);
    const irr = this.cube(32, 1);
    this.faces(pre, { uRough: 1, uSrcSize: 64, uMode: 1 }, irr, 32, 0, nk);
    gl.deleteTexture(src);
    gl.deleteTexture(nk);
    const l = Math.hypot(...R.key);
    return { env, irr, maxLod: M - 1, name: this.names[k], kind: k, keyDir: R.key.map(v => v / l), keyCol: R.col.slice(), keySpec: R.spec, keySoft: R.soft, floor: R.floor.slice(), fade: R.fade || 22, none: !!R.none, S,
      dispose() {
        gl.deleteTexture(env);
        gl.deleteTexture(irr);
      } };
  },
  /* the same room out of focus: rad = the radius of the disc each point spreads over, in radians */
  soft(k, rad, big) {
    const S = big ? 512 : 256, O = rad > .012 ? 256 : S;
    this.flat();
    const src = this.cube(S, Math.log2(S) + 1), out = this.cube(O, 1);
    this.faces(this.skyProg(k, 'cube'), { uNoKey: 0, ...this.sunU(k, 1) }, src, S, 0);
    this.mipCube(src);
    if (!this.lens)
      this.lens = program(`#version 300 es
precision highp float; precision highp int; precision highp samplerCube; in vec2 vUv; out vec4 o; uniform samplerCube uSrc; uniform float uRad,uSrcSize,uSize; uniform int uFace;
${this.glsl.slice(this.glsl.indexOf('vec3 faceDir'), this.glsl.indexOf('/* a soft box'))}
void main(){ vec3 N=faceDir(gl_FragCoord.xy); if(uRad<.002){ o=vec4(textureLod(uSrc,N,0.).rgb,1.); return; }
  vec3 up=abs(N.y)<.99?vec3(0.,1.,0.):vec3(1.,0.,0.), T=normalize(cross(up,N)), B=cross(N,T), s=vec3(0.); float w=0., lod=max(log2(uRad*.2216*uSrcSize*.6366),0.);   /* taps lie .22 of the radius apart */
  for(int i=0;i<64;i++){ float f=(float(i)+.5)/64., r=sqrt(f)*tan(uRad), a=2.39996323*float(i); vec3 c=textureLod(uSrc,normalize(N+(T*cos(a)+B*sin(a))*r),lod).rgb;
    float k=.8+.4*f; s+=c*k; w+=k; }   /* a little brighter towards the rim, as a lens draws it */
  o=vec4(s/w,1.); }`);
    this.faces(this.lens, { uRad: rad, uSrcSize: S }, out, O, 0, src);
    gl.deleteTexture(src);
    return { tex: out, dispose: () => gl.deleteTexture(out) };
  }
});
{
  const F0 = MaterialManagerFX, was = {};
  for (const k of ['init', 'render', 'lightU', 'bindLight', 'drawBg', 'drawFloor', 'thumbStep', 'ownPost', 'nav', 'fast'])
    was[k] = F0[k];
  Object.assign(F0, {
    roomSize(P) {
      return P.skyHi === false ? 128 : 256;
    },
    /* which way the backdrop is drawn: 0 the room in or out of focus, 1 plain, 2 the very soft one from before */
    skyMode(P) {
      return P.backdrop === 'Plain' ? 1 : P.backdrop === 'Room, very soft' ? 2 : 0;
    },
    skyBlur(P) {
      return P.backdrop === 'Room, sharp' ? 0 : P.focus;
    },
    /* the out-of-focus room, made again when the room or the blur has changed (at most eight times a second while a slider moves) */
    skyNeed(P, now) {
      if (!this.env || this.skyMode(P) !== 0)
        return;
      const b = this.skyBlur(P), key = this.env.kind + '|' + b;
      if (key === this.skyKey || (this.sky && this.skyKind === this.env.kind && now - (this.skyAt || 0) < 125))
        return;
      if (this.sky)
        this.sky.dispose();
      this.sky = MM_ENV.soft(this.env.kind, b * .17, !this.lowMem());
      this.skyKey = key;
      this.skyKind = this.env.kind;
      this.skyAt = now;
      this.fitGen = (this.fitGen || 0) + 1;
    },
    render(out, P, t) {
      if (this.pOk)
        this.skyNeed(P, performance.now());
      return was.render.call(this, out, P, t);
    },
    lightU(P) {
      const L = was.lightU.call(this, P), E = this.env, on = !this.inThumb && P.gndRefl !== false && P.floor && !E.none && this.mesh;
      L.U.uGndC = [...E.floor, on ? 1 : 0];
      L.U.uGndP = [E.fade, this.mesh ? 1 : 1, 0, 0];
      return L;
    },
    bindLight(Pg, sh) {
      was.bindLight.call(this, Pg, sh);
      if (Pg.u.uSky != null) {
        gl.activeTexture(gl.TEXTURE0 + 11);
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.sky ? this.sky.tex : this.env.env);
        gl.uniform1i(Pg.u.uSky, 11);
        gl.activeTexture(gl.TEXTURE0);
      }
    },
    drawBg(cam, L, bgMode, bgC, blur) {
      if (bgMode !== 0 || this.skyBlur(state[this.id].fx) > 0)
        return was.drawBg.call(this, cam, L, bgMode, bgC, blur);
      const k = this.env.kind;
      use(MM_ENV.skyProg(k, 'bg'), { uIVP: cam.IVP, uEye: cam.eye, uEnvR: L.U.uEnvR, uEnvI: L.U.uEnvI, uNoKey: 0, ...MM_ENV.sunU(k, 1) });
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    /* what the shape's own light puts on the floor */
    glowOf(m) {
      const P = state[this.id].fx, em = PE_MATLIB.lin(m.emit || '#000000'), k = P.gndGlow === false ? 0 : m.glow * (+m.emitMask || this.MASKS.indexOf(m.emitMask) > 0 ? .3 : 1);
      return em.map(v => Math.min(v * k, 4));
    },
    drawFloor(cam, L, C, m, bgMode, blur) {
      if (this.env.none)
        return;
      gl.useProgram(this.p.floor.p);
      if (this.p.floor.u.uGlowC != null)
        gl.uniform3fv(this.p.floor.u.uGlowC, this.glowOf(m));
      was.drawFloor.call(this, cam, L, C, m, bgMode, blur);
    },
    /* the library's pictures are always taken in the studio, so changing the room does not make 800 of them again */
    thumbStep(P) {
      if (!this.libOpen() || !this.env)
        return was.thumbStep.call(this, P);
      const E = this.env;
      if (E.kind !== 0 && !this.envT)
        this.envT = MM_ENV.build(0, 128);
      this.env = E.kind ? this.envT : E;
      this.inThumb = 1;
      try {
        was.thumbStep.call(this, P);
      }
      finally {
        this.env = E;
        this.inThumb = 0;
      }
    },
    thumbKey() {
      return 'thumbs|' + this.storeVer() + '|' + MM_ENV.names[0];
    },
    /* the bloom's first pass, swapped for one that knows a glowing pixel from a bright one */
    ownPost(sc, post, t, light) {
      const P = state[this.id].fx, k = P.glowBloom;
      if (this.stillNow || !(k > 0) || typeof PP === 'undefined')
        return was.ownPost.call(this, sc, post, t, light);
      this.preMake();
      const old = PP.pre;
      gl.useProgram(this.preE.p);
      gl.uniform1f(this.preE.u.uEmB, k * 1.4);
      PP.pre = this.preE;
      try {
        was.ownPost.call(this, sc, post, t, light);
      }
      finally {
        PP.pre = old;
      }
    },
    preMake() {
      if (!this.preE)
        this.preE = frag(`uniform sampler2D uSrc;uniform vec2 uTexel;uniform float uThresh,uKnee,uEmB;
          void main(){ vec2 d=uTexel; vec4 a=texture(uSrc,vUv-d), b=texture(uSrc,vUv+d), c=texture(uSrc,vUv+vec2(d.x,-d.y)), e=texture(uSrc,vUv+vec2(-d.x,d.y)); vec3 s=(a.rgb+b.rgb+c.rgb+e.rgb)*.25;
            float em=max((a.a+b.a+c.a+e.a)*.25-1.,0.), br=max(s.r,max(s.g,s.b)), k=clamp(br-uThresh+uKnee,0.,2.*uKnee), f=clamp(em/max(br,1e-3),0.,1.); k=k*k/(4.*uKnee+1e-4);
            o=vec4(min(s*max(k,br-uThresh)/max(br,1e-4)*(1.-f)+s*f*uEmB,vec3(24.)),1.); }`);
    },
    nav(P) {
      was.nav.call(this, P);
      if (this.skyBtn)
        return;
      const b = this.skyBtn = document.createElement('button');
      b.type = 'button';
      b.dataset.sky = 1;
      b.title = 'Choose the surroundings';
      b.setAttribute('aria-label', b.title);
      b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><circle cx="17" cy="6.5" r="2.6"/><path d="M2 19 9 8.500l4.500 6.500 2.500-3L22 19Z"/></svg>';
      b.onclick = e => {
        e.stopPropagation();
        this.openSkies();
      };
      this.favEl.after(b);
    },
    openSkies() {
      const P = state[this.id].fx, pics = typeof MM_SKY_PICS !== 'undefined' ? MM_SKY_PICS : {};
      const md = fxModal('mmSky', 'Surroundings', `<label class="mmFoc">Background blur <input type="range" min="0" max="1" step=".01" value="${this.skyBlur(P)}" aria-label="Background blur"></label>
<div class="mmgrid">${MM_ENV.names.map(n => `<button class="mmc${n === P.env ? ' on' : ''}" data-env="${n}">${pics[n] ? `<img src="${pics[n]}" alt="">` : ''}<b>${n}</b></button>`).join('')}</div>`);
      md.querySelector('input').oninput = e => {
        P.focus = +e.target.value;
        P.backdrop = 'Room, blurred';
        refresh(['focus', 'backdrop']);
        save();
      };
      md.querySelector('.mmgrid').onclick = e => {
        const c = e.target.closest('[data-env]');
        if (!c)
          return;
        P.env = c.dataset.env;
        if (P.backdrop === 'Plain')
          P.backdrop = 'Room, blurred';
        refresh(['env', 'backdrop']);
        save();
        this.build(P);
        md.hidden = true;
      };
    }
  });
}
