/* =====================================================================
   Predator Engine · material manager · the lighting rooms (material_manager/mm_env.js): MM_ENV. v220.
   A material only shows what it is in a room worth reflecting. Five simple rooms here and twelve painted places in mm_sky.js, each drawn by a few lines of shader into a cube map, then blurred once per
   roughness step (GGX, importance sampled) so a rough surface reads a blurred room with one lookup, and averaged into a small cube for soft light.
   Each room also names its key light (direction, colour, how soft its shadow is). A small sharp key (the sun) gets its highlight worked out exactly in the
   material shader and is left out of the cube; a soft box is in the cube (so its reflection has the box's shape) and left out of the soft-light cube
   (the key lights the body colour itself, so its shadow can fall).
   Nothing runs at load. The building itself (MM_ENV.build, one shader for each room) is in mm_sky.js; here are the five rooms and what both files paint cubes with.
   MM_ENV.names                 the rooms, in menu order
   MM_ENV.cube / faces / progs  a cube texture, a pass into its six sides, the blur shader      MM_ENV.face   shader text: a cube pixel's direction
   ===================================================================== */
const MM_ENV = {
  names: ['Studio soft boxes', 'Outdoor sun', 'Overcast', 'Sunset', 'Night neon'],
  /* key light: direction (towards the light), colour, 1 = sharp (highlight worked out in the shader), shadow softness, floor colour */
  rooms: [
    { key: [-.55, .75, .5], col: [2.6, 2.52, 2.42], spec: 0, soft: 2.6, floor: [.2, .2, .2] },
    { key: [.45, .78, .42], col: [3.4, 3.2, 2.86], spec: 1, soft: 1.1, floor: [.21, .2, .18] },
    { key: [.25, .95, .2], col: [.9, .9, .9], spec: 0, soft: 6, floor: [.18, .18, .18] },
    { key: [.82, .2, .38], col: [3.2, 1.76, .8], spec: 1, soft: 1.5, floor: [.1, .09, .08] },
    { key: [-.9, .25, .3], col: [2.2, .22, 1.54], spec: 0, soft: 3, floor: [.035, .035, .04] }
  ],
  glsl: `uniform int uFace,uKind; uniform float uSize,uNoKey;
vec3 faceDir(vec2 fc){ vec2 st=fc/uSize*2.-1.; float s=st.x,t=st.y; vec3 d;
  if(uFace==0) d=vec3(1.,-t,-s); else if(uFace==1) d=vec3(-1.,-t,s); else if(uFace==2) d=vec3(s,1.,t);
  else if(uFace==3) d=vec3(s,-1.,-t); else if(uFace==4) d=vec3(s,-t,1.); else d=vec3(-s,-t,-1.);
  return normalize(d); }
/* a soft box: a lit rectangle seen in direction dir, hs = its half width and half height (as tangents), brighter in the middle */
float box(vec3 d,vec3 dir,vec2 hs){ float c=dot(d,dir); if(c<=.02) return 0.; vec3 q=d/c-dir;
  vec3 up=abs(dir.y)>.95?vec3(0.,0.,1.):vec3(0.,1.,0.); vec3 x=normalize(cross(up,dir)), y=cross(dir,x);
  vec2 uv=vec2(dot(q,x),dot(q,y))/hs; float r=max(abs(uv.x),abs(uv.y)); return (1.-smoothstep(.86,1.,r))*(1.1-.2*dot(uv,uv)); }
vec3 room(vec3 d){ float h=max(d.y,0.), gnd=smoothstep(.02,-.08,d.y);
  if(uKind==0){ /* studio: a dark room, a big key box, a cool fill, a rim strip behind and a top light */
    vec3 c=mix(vec3(.11,.108,.105),vec3(.3,.3,.31),smoothstep(-.2,1.,d.y)); c=mix(c,vec3(.15,.147,.142),gnd);
    c+=vec3(1.,.97,.93)*13.*box(d,normalize(vec3(-.55,.75,.5)),vec2(.5,.38))*(1.-uNoKey);
    c+=vec3(.8,.88,1.)*2.2*box(d,normalize(vec3(.85,.25,.45)),vec2(.3,.55));
    c+=vec3(5.)*box(d,normalize(vec3(.15,.4,-.9)),vec2(.75,.1))+vec3(1.2)*box(d,vec3(0.,1.,0.),vec2(.55,.55)); return c; }
  if(uKind==1){ /* outdoor: blue sky, pale at the horizon, a warm glow round the sun (the sun itself is the key light), brown ground */
    vec3 sun=normalize(vec3(.45,.78,.42)); vec3 c=mix(vec3(.9,1.02,1.22),vec3(.17,.36,.82),pow(h,.42));
    c+=vec3(1.,.9,.7)*(pow(max(dot(d,sun),0.),60.)*1.2+pow(max(dot(d,sun),0.),6.)*.25);
    return mix(c,vec3(.19,.18,.16),gnd); }
  if(uKind==2){ /* overcast: one big soft light, brightest overhead */
    return mix(mix(vec3(.62,.64,.66),vec3(1.05,1.07,1.1),smoothstep(-.1,1.,d.y)),vec3(.16,.16,.16),gnd); }
  if(uKind==3){ /* sunset: orange at the horizon near the sun, deep blue overhead and behind */
    vec3 sun=normalize(vec3(.82,.2,.38)); float s=max(dot(d,sun)*.5+.5,0.);
    vec3 c=mix(vec3(.95,.44,.2),vec3(.1,.14,.34),pow(h,.5))*(.5+1.*pow(s,3.)); c+=vec3(1.,.5,.2)*pow(max(dot(d,sun),0.),40.)*1.5;
    return mix(c,vec3(.05,.045,.04),gnd); }
  /* night neon: near black, a magenta strip (the key), a cyan strip and a small white light overhead */
  vec3 c=vec3(.012,.012,.016)+vec3(.02)*gnd;
  c+=vec3(1.,.1,.7)*9.*box(d,normalize(vec3(-.9,.25,.3)),vec2(.12,.9))*(1.-uNoKey);
  c+=vec3(.1,.8,1.)*7.*box(d,normalize(vec3(.9,.3,.1)),vec2(.12,.9))+vec3(2.)*box(d,vec3(0.,1.,0.),vec2(.25,.25)); return c; }
`,
  /* the direction a pixel of a cube's face looks in, for every shader that paints one */
  get face() {
    return this.glsl.slice(this.glsl.indexOf('vec3 faceDir'), this.glsl.indexOf('/* a soft box'));
  },
  /* a shader object is only needed until its program is linked */
  slim(X) {
    for (const s of gl.getAttachedShaders(X.p) || [])
      gl.deleteShader(s);
    return X;
  },
  cube(size, mips) {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + 15);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, t);
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, mips, gl.RGBA16F, size, size);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, mips > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T', 'TEXTURE_WRAP_R'].forEach(k => gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl[k], gl.CLAMP_TO_EDGE));
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
    gl.activeTexture(gl.TEXTURE0);
    return t;
  },
  /* draws a full-screen pass into every face of one mip level of a cube */
  faces(P, U, tex, size, level, src) {
    const fb = gl.createFramebuffer();
    for (let f = 0; f < 6; f++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, tex, level);
      use(P, { ...U, uFace: { i: f }, uSize: size });
      if (src) {
        gl.activeTexture(gl.TEXTURE0 + 8);
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, src);
        gl.uniform1i(P.u.uSrc, 8);
      }
      gl.viewport(0, 0, size, size);
      gl.bindVertexArray(quadVAO);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.activeTexture(gl.TEXTURE0);
  },
  progs() {
    if (this.p)
      return this.p;
    const H = '#version 300 es\nprecision highp float; precision highp int; precision highp samplerCube;\nin vec2 vUv; out vec4 o;\n';
    this.p = {
      /* uMode 0: the room as a surface of roughness uRough reflects it (GGX lobe round the mirror direction); 1: the soft light a matte surface gets */
      pre: program(H + `uniform samplerCube uSrc; uniform float uRough,uSrcSize,uSize,uMode; uniform int uFace;
${this.face}vec2 ham(uint i,uint n){ uint b=i; b=(b<<16u)|(b>>16u); b=((b&0x55555555u)<<1u)|((b&0xAAAAAAAAu)>>1u); b=((b&0x33333333u)<<2u)|((b&0xCCCCCCCCu)>>2u);
  b=((b&0x0F0F0F0Fu)<<4u)|((b&0xF0F0F0F0u)>>4u); b=((b&0x00FF00FFu)<<8u)|((b&0xFF00FF00u)>>8u); return vec2(float(i)/float(n),float(b)*2.3283064365386963e-10); }
void main(){ vec3 N=faceDir(gl_FragCoord.xy); if(uRough<=0.&&uMode<.5){ o=vec4(textureLod(uSrc,N,0.).rgb,1.); return; }
  vec3 up=abs(N.y)<.999?vec3(0.,1.,0.):vec3(1.,0.,0.), T=normalize(cross(up,N)), B=cross(N,T);
  float a=max(uRough*uRough,1e-3), w=0., sa=4.*3.14159265/(6.*uSrcSize*uSrcSize); vec3 acc=vec3(0.); const uint NS=64u;
  for(uint i=0u;i<NS;i++){ vec2 xi=ham(i,NS); float ph=6.2831853*xi.y;
    if(uMode>.5){ float r=sqrt(xi.x); vec3 L=T*(r*cos(ph))+B*(r*sin(ph))+N*sqrt(1.-xi.x); float pdf=max(dot(N,L),1e-4)/3.14159265;
      acc+=textureLod(uSrc,L,max(.5*log2(1./(float(NS)*pdf)/sa)+1.,0.)).rgb; w+=1.; continue; }
    float ct=sqrt((1.-xi.x)/(1.+(a*a-1.)*xi.x)), st=sqrt(1.-ct*ct); vec3 Hh=T*(st*cos(ph))+B*(st*sin(ph))+N*ct, L=2.*dot(N,Hh)*Hh-N; float nl=dot(N,L);
    if(nl>0.){ float D=a*a/(3.14159265*pow(ct*ct*(a*a-1.)+1.,2.)), pdf=D/4.+1e-4;
      acc+=textureLod(uSrc,L,max(.5*log2(1./(float(NS)*pdf)/sa)+1.,0.)).rgb*nl; w+=nl; } }
  o=vec4(acc/max(w,1e-4),1.); }`)
    };
    return this.p;
  }
};
