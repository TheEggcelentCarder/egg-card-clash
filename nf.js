// ================= New / Classic card art, and the New finishes (Foil, Holo, Poly, Negative) drawn live =================
// Loaded before the game. Classic = the game exactly as it was (its own cards, pictures and collection).
// New = the redesigned cards; their finishes are drawn on the fly (smooth, moving), from the plain picture.
(function () {
  'use strict';
  let mode = 'new';
  try { mode = localStorage.getItem('eggMode') === 'classic' ? 'classic' : 'new'; } catch (_) {}
  const NEW = mode === 'new';
  if (NEW) document.documentElement.classList.add('nfnew');                    // New: the finish buttons wear the new finishes
  try { if (localStorage.getItem('eggNegMode') === '1') document.documentElement.classList.add('negmode'); } catch (_) {}   // Negative Mode, before anything shows

  // ---- each mode keeps its own collection: these keys are stored under 'N.' in New mode ----
  const COLL = new Set(['eggOwned', 'eggLost', 'eggOwnedAt', 'eggPackStats', 'eggPackGain', 'eggFavs', 'eggFavBoost', 'eggFlips', 'eggResetAt']);
  const lsKey = k => (NEW && COLL.has(k) ? 'N.' + k : k);
  try {
    const P = Storage.prototype, gi = P.getItem, si = P.setItem, ri = P.removeItem;
    P.getItem = function (k) { return gi.call(this, this === window.localStorage ? lsKey(k) : k); };
    P.setItem = function (k, v) { return si.call(this, this === window.localStorage ? lsKey(k) : k, v); };
    P.removeItem = function (k) { return ri.call(this, this === window.localStorage ? lsKey(k) : k); };
  } catch (_) {}

  // ---- the big update: every collection (Classic and New) starts again from nothing, once ----
  // a fixed moment, not "now", so every device agrees and their saves merge instead of wiping each other
  const RESET_AT = 1797928087000;
  try {
    const was = +localStorage.getItem('eggResetAt') || 0;
    if (was < RESET_AT) {
      for (const k of COLL) if (k !== 'eggResetAt') localStorage.removeItem(k);
      localStorage.setItem('eggResetAt', String(RESET_AT));
    }
  } catch (_) {}

  // ---- the locked finish settings (from the Foil Lab) ----
  const FS = {
    foil: { size: 21, speed: 0.144, flow: 0.12, bands: 6.0, str: 0.62 },
    holo: { size: 6, speed: 0.408, flow: 0.174, bands: 6.0, str: 0.53, cell: 30, hang: 0.13, hbg: 0.56 },
    poly: { size: 28, speed: 0.252, flow: 0.186, bands: 2.1, str: 0.99, grey: 1.0 },
    spark: { n: 12, v: 1.0 },
  };
  const HOLO = [[255, 120, 200], [255, 214, 110], [130, 245, 170], [110, 225, 255], [130, 150, 255], [205, 130, 255]];
  const HL = [[255, 90, 170], [190, 110, 255], [90, 210, 255], [255, 150, 220]];
  const TW = (() => { let s = 7; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; const o = []; for (let i = 0; i < 7; i++) o.push([3 + Math.floor(r() * 63), 3 + Math.floor(r() * 87)]); return o; })();
  function wander(t) {                     // the wandering sparkles of Holo and Poly (card pixels, 72 x 96 face)
    const pos = [], al = [], sp = 0.03 + 0.12 * FS.spark.v;
    for (let i = 0; i < 12; i++) {
      pos.push(4 + 64 * (0.5 + 0.5 * Math.sin(t * sp * (0.7 + 0.3 * Math.sin(i * 1.7)) + i * 2.3) * Math.cos(t * sp * 0.37 + i * 4.1)),
               4 + 88 * (0.5 + 0.5 * Math.sin(t * sp * (0.6 + 0.25 * Math.cos(i * 2.9)) + i * 5.7) * Math.cos(t * sp * 0.29 + i * 1.3)));
      const life = Math.max(0, Math.sin(t * (0.35 + 0.25 * ((i * 7) % 5) / 5) + i * 1.9));
      al.push(i < FS.spark.n ? life * life : 0);
    }
    return { pos, al };
  }

  // ---- the same noise on the CPU (for still pictures) and the GPU (live) ----
  function hash(x, y, z) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; h = (h ^ (h >>> 16)) >>> 0; return h / 4294967295; }
  const sm = t => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
  function vn(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    const c = (a, b, d) => hash(xi + a, yi + b, zi + d);
    return L(L(L(c(0, 0, 0), c(1, 0, 0), xf), L(c(0, 1, 0), c(1, 1, 0), xf), yf), L(L(c(0, 0, 1), c(1, 0, 1), xf), L(c(0, 1, 1), c(1, 1, 1), xf), yf), zf); }
  function field(x, y, t, S) { const s = S.size, z = t * S.speed, fx = t * S.flow;
    const wx = vn(x / s * 0.7 + 3.1, y / s * 0.7, z * 0.6) - 0.5, wy = vn(x / s * 0.7, y / s * 0.7 + 7.7, z * 0.6) - 0.5;
    return 0.7 * vn(x / s + wx * 1.6 + fx, y / s + wy * 1.6 + fx * 0.6, z) + 0.3 * vn(x / s * 2.1 + 11, y / s * 2.1 + 5, z * 1.4); }
  const fract = v => v - Math.floor(v), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const box = (x, y, ax, ay, bx, by) => sst(ax - 0.5, ax + 0.5, x) * (1 - sst(bx - 0.5, bx + 0.5, x)) * sst(ay - 0.5, ay + 0.5, y) * (1 - sst(by - 0.5, by + 0.5, y));
  function rgb2hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
    if (d > 1e-9) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = fract(h / 6); return [h, mx > 0 ? d / mx : 0, mx]; }
  function hsv2rgb(h, s, v) { const f = n => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)]; }

  // the finished colour of one pixel (no light): kind 0 = card (75 x 99), 2 = pack (row oy is its top on the 104-tall pack)
  function finPx(x, y, r, g, b, kind, oy, ed, t, ax, ay, W, H) {
    if (ed === 0) return [r, g, b];
    if (ed === 3) {                                                  // Poly: every colour pushed round the wheel by the moving blobs
      const S = FS.poly, u = field(x, y, t, S) * S.bands, c = rgb2hsv(r / 255, g / 255, b / 255);
      const s2 = c[1] > 0.08 ? Math.max(c[1], 0.55) : c[1] + 0.25 * S.grey, o = hsv2rgb(fract(c[0] + u), clamp(s2, 0, 1), c[2]);
      return [r + (o[0] * 255 - r) * S.str, g + (o[1] * 255 - g) * S.str, b + (o[2] * 255 - b) * S.str];
    }
    let k, h;
    const holo = ed === 2;
    if (kind === 0) { const a = box(x, y, 9, 10, 63, 66), p = box(x, y, 6, 71, 66, 82); k = L(L(0.24, holo ? 0.09 : 0.13, a), holo ? 0.03 : 0.07, p); }
    else { const by = y + oy - 14, cr = 1 - sst(11.5, 12.5, by) * (1 - sst(82.5, 83.5, by)); k = L(holo ? 0.12 : 0.16, 0.24, cr); }
    if (!holo) {                                                     // Foil: the faint rainbow as slow morphing blobs
      const S = FS.foil, p = fract(field(x, y, t, S) * S.bands) * 6, i = Math.floor(p) % 6, f = p - Math.floor(p), A = HOLO[i], B = HOLO[(i + 1) % 6];
      h = [L(A[0], B[0], f), L(A[1], B[1], f), L(A[2], B[2], f)]; k *= S.str;
    } else {                                                         // Holo: prism bands that ripple out from the light
      const S = FS.holo, c = S.cell, ang = -Math.hypot(x / W - ax, (y / H - ay) * 1.3) * S.hang * 1.2;
      const w = field(x, y, t, S) * 1.5, u = (x * 0.6 + y) / (c * 6) + w + ang, m = 1 + 0.6 * sst(0.3, 0.9, fract(u * 2));
      const p = fract(u) * 4, i = Math.floor(p) % 4, f = p - Math.floor(p), A = HL[i], B = HL[(i + 1) % 4];
      h = [L(A[0], B[0], f), L(A[1], B[1], f), L(A[2], B[2], f)]; k *= m * S.str;
    }
    let o = [r + h[0] * k * (1 - r / 255), g + h[1] * k * (1 - g / 255), b + h[2] * k * (1 - b / 255)];
    if (holo) o = o.map((v, j) => v * 0.95 + [255, 170, 220][j] * 0.05);
    return o;
  }
  function sparkAt(x, y, kind, ed, k24, t) {                         // twinkles (Foil, on the frame) and wandering sparkles (Holo, Poly)
    if (kind !== 0 || ed === 0) return 0;
    let spk = 0;
    const one = (cx, cy, a) => { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), cr = Math.exp(-Math.abs(dx) * 1.4) * Math.exp(-dy * dy * 3) + Math.exp(-Math.abs(dy) * 1.4) * Math.exp(-dx * dx * 3);
      spk = 1 - (1 - spk) * (1 - clamp((0.9 * Math.exp(-r * r * 1.5) + 0.45 * cr * Math.exp(-r * 0.6)) * a, 0, 1)); };
    if (ed === 1) { if (k24) for (const [cx, cy] of TW) one(cx + 0.5, cy + 0.5, 1); }
    else { const W_ = wander(t); for (let j = 0; j < 12; j++) if (W_.al[j] > 0) one(W_.pos[2 * j], W_.pos[2 * j + 1], W_.al[j]); }
    return spk;
  }
  // a still picture of a finished card (as it looks held, at time 0): what lists, buttons and still motion show
  function cpuCard(pl, w, h, f) {
    const ed = (f & 7) >> 1, neg = f & 1, o = new Uint8ClampedArray(pl);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (pl[i + 3] < 255) continue;
      const X = x + 0.5, Y = y + 0.5, k24 = !(box(X, Y, 9, 10, 63, 66) > 0.5 || box(X, Y, 6, 71, 66, 82) > 0.5);
      let v = finPx(X, Y, pl[i], pl[i + 1], pl[i + 2], 0, 0, ed, 0, 0.5, 0.45, w, h);
      if (neg) v = v.map(c => 255 - c);
      const s = sparkAt(X, Y, 0, ed, k24, 0);
      if (s) v = neg ? v.map(c => c - c * s) : v.map(c => c + (255 - c) * s);
      o[i] = v[0]; o[i + 1] = v[1]; o[i + 2] = v[2];
    }
    return o;
  }
  // a pack's finish drawn into its pixels (still, at time t), for pictures that aren't lit live
  function cpuPack(o, w, h, oy, fin, t) {
    const ed = (fin & 7) >> 1, neg = fin & 1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!o[i + 3]) continue;
      let v = finPx(x + 0.5, y + 0.5, o[i], o[i + 1], o[i + 2], 2, oy, ed, t || 0, 0.5, 0.45, w, 104);
      if (neg) v = v.map(c => 255 - c);
      o[i] = v[0]; o[i + 1] = v[1]; o[i + 2] = v[2];
    }
  }

  // ---- the live renderer (WebGL2): one shared canvas draws each picture, which is then copied into its own canvas ----
  const VS = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
  const FSRC = `#version 300 es
precision highp float;precision highp int;
in vec2 uv;out vec4 o;
uniform sampler2D art;uniform sampler2D fld;uniform bool useFld;uniform vec2 sz;uniform int kind,ed;uniform bool neg,artNeg,full,noShadow,lit;uniform float oy,t,lx,ly,ax,ay,dull;uniform vec2 tw[7];uniform vec2 sp[12];uniform float spa[12];
const vec3 H[6]=vec3[6](vec3(255,120,200),vec3(255,214,110),vec3(130,245,170),vec3(110,225,255),vec3(130,150,255),vec3(205,130,255));
const vec3 HL[4]=vec3[4](vec3(255,90,170),vec3(190,110,255),vec3(90,210,255),vec3(255,150,220));
float hash(ivec3 q){uint h=uint(q.x)*374761393u+uint(q.y)*668265263u+uint(q.z)*1274126177u;h=(h^(h>>13u))*1274126177u;h^=h>>16u;return float(h)/4294967295.;}
float vn(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);ivec3 q=ivec3(i);
 float a=mix(mix(hash(q),hash(q+ivec3(1,0,0)),f.x),mix(hash(q+ivec3(0,1,0)),hash(q+ivec3(1,1,0)),f.x),f.y);
 float b=mix(mix(hash(q+ivec3(0,0,1)),hash(q+ivec3(1,0,1)),f.x),mix(hash(q+ivec3(0,1,1)),hash(q+ivec3(1,1,1)),f.x),f.y);return mix(a,b,f.z);}
float field(vec2 P,float s,float sp_,float fl){float z=t*sp_,fx=t*fl;
 float wx=vn(vec3(P/s*.7+vec2(3.1,0),z*.6))-.5,wy=vn(vec3(P/s*.7+vec2(0,7.7),z*.6))-.5;
 return .7*vn(vec3(P.x/s+wx*1.6+fx,P.y/s+wy*1.6+fx*.6,z))+.3*vn(vec3(P/s*2.1+vec2(11,5),z*1.4));}
float box(vec2 P,vec2 a,vec2 b){vec2 q=smoothstep(a-.5,a+.5,P)*(1.-smoothstep(b-.5,b+.5,P));return q.x*q.y;}
vec3 F3(vec2 P){if(useFld)return texture(fld,P/vec2(75.,104.)).rgb;return vec3(field(P,21.,.144,.12),field(P,6.,.408,.174),field(P,28.,.252,.186));}
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y),e=1e-10;return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);}
vec3 hsv2rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
float spark(vec2 d,float a){float r=length(d),cr=exp(-abs(d.x)*1.4)*exp(-d.y*d.y*3.)+exp(-abs(d.y)*1.4)*exp(-d.x*d.x*3.);return clamp((.9*exp(-r*r*1.5)+.45*cr*exp(-r*.6))*a,0.,1.);}
void main(){
 vec2 P=uv*sz;
 vec4 c=texelFetch(art,ivec2(min(floor(P),sz-1.)),0);
 if(c.a<.004){o=vec4(0);return;}
 if(c.a<.996){o=noShadow?vec4(0):vec4(c.rgb,c.a);return;}            // the card's drop shadow
 vec3 pl=c.rgb*255.;if(artNeg)pl=255.-pl;                          // a negative card's picture: back to positive, finished, then inverted again
 vec3 fin=pl;float spk=0.;vec3 FF=ed>0?F3(P):vec3(0);
 if(ed==3){vec3 h=rgb2hsv(pl/255.);float u=FF.b*2.1;float s2=h.y>.08?max(h.y,.55):h.y+.25;
  fin=mix(pl,hsv2rgb(vec3(fract(h.x+u),clamp(s2,0.,1.),h.z))*255.,.99);}
 else if(ed>0){bool holo=ed==2;float k;
  if(kind==0){float a=box(P,vec2(9,10),vec2(63,66)),p2=box(P,vec2(6,71),vec2(66,82));k=mix(mix(.24,holo?.09:.13,a),holo?.03:.07,p2);}
  else{float by=P.y+oy-14.;float cr=1.-smoothstep(11.5,12.5,by)*(1.-smoothstep(82.5,83.5,by));k=mix(holo?.12:.16,.24,cr);}
  vec3 h;
  if(!holo){float p=fract(FF.r*6.)*6.;int i=int(floor(p))%6;h=mix(H[i],H[(i+1)%6],p-floor(p));k*=.62;}
  else{float ang=-length((P/sz-vec2(ax,ay))*vec2(1.,1.3))*.13*1.2;float w=FF.g*1.5;float u=(P.x*.6+P.y)/180.+w+ang;
   float m=1.+.6*smoothstep(.3,.9,fract(u*2.));float p=fract(u)*4.;int i=int(floor(p))%4;h=mix(HL[i],HL[(i+1)%4],p-floor(p));k*=m*.53;}
  fin=pl+h*k*(1.-pl/255.);
  if(holo)fin=fin*.95+vec3(255,170,220)*.05;
  if(kind==0&&ed==1&&k>.2*.62)for(int j=0;j<7;j++)spk=1.-(1.-spk)*(1.-spark(P-(tw[j]+.5),1.));}
 if(kind==0&&ed>=2)for(int j=0;j<12;j++){if(spa[j]<=0.)continue;spk=1.-(1.-spk)*(1.-spark(P-sp[j],spa[j]));}
 if(neg){pl=255.-pl;fin=255.-fin;fin-=fin*spk;}else fin+=(255.-fin)*spk;
 vec3 v;
 if(full||!lit)v=fin;
 else if(kind==2){v=fin;float d=(P.x/sz.x-lx)*.8+((P.y+oy)/104.-ly)*.6;if(abs(d)<.45){float L=exp(-d*d/.014),g=.32*exp(-d*d/.0012);
  float hh=fract((P.x+P.y+oy)/24.)*6.2832;vec3 rb=255.*(vec3(sin(hh),sin(hh+2.1),sin(hh+4.2))*.5+.5);vec3 w=v;w+=(rb-w)*.16*L;w+=(255.-w)*(.10*L+g);v=mix(w,v,.75*dull);}}
 else{float kk=1.-.72*dull,gg=1.-.85*dull;float d=(P.x/sz.x-lx)*.8+(P.y/sz.y-ly)*.6,k=(.18+1.15*exp(-d*d/.012))*kk,g=.22*exp(-d*d/.0012)*gg;v=pl+(fin-pl)*k;v+=(255.-v)*g;}
 o=vec4(clamp(v/255.,0.,1.),1);}`;
  const FLD = FSRC.split('float box(')[0].replace('uniform sampler2D art;uniform sampler2D fld;uniform bool useFld;', '') + `
void main(){vec2 P=vec2(uv.x,1.-uv.y)*vec2(75.,104.);o=vec4(field(P,21.,.144,.12),field(P,6.,.408,.174),field(P,28.,.252,.186),1);}`;
  let G = null, glFailed = false, NF_inline = false;
  function glInit() {
    if (G || glFailed) return G;
    try {
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024;
      const gl = cv.getContext('webgl2', { premultipliedAlpha: false, alpha: true, antialias: false, preserveDrawingBuffer: true });
      if (!gl) { glFailed = true; return null; }
      const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FSRC)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      // the moving fields once per frame, into a small float texture every card then reads (much less work per card)
      let F = null;
      if (gl.getExtension('EXT_color_buffer_float')) try {
        const fp = gl.createProgram(); gl.attachShader(fp, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(fp, sh(gl.FRAGMENT_SHADER, FLD)); gl.linkProgram(fp);
        if (!gl.getProgramParameter(fp, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(fp));
        const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 150, 208, 0, gl.RGBA, gl.HALF_FLOAT, null);
          for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
          for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
          const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
          const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return ok ? { t, fb, at: NaN } : null; };
        const live = mk(), still = mk();
        if (live && still) F = { fp, ut: gl.getUniformLocation(fp, 't'), live, still };
      } catch (_) { F = null; }
      const U = {}; for (const n of ['art', 'fld', 'useFld', 'sz', 'kind', 'ed', 'neg', 'artNeg', 'full', 'noShadow', 'lit', 'oy', 't', 'lx', 'ly', 'ax', 'ay', 'dull', 'tw', 'sp', 'spa']) U[n] = gl.getUniformLocation(pr, n);
      gl.uniform1i(U.art, 0); gl.uniform1i(U.fld, 1); gl.uniform1i(U.useFld, F ? 1 : 0); gl.uniform2fv(U.tw, TW.flat());
      G = { cv, gl, U, pr, F, tex };
    } catch (e) { glFailed = true; G = null; try { console.warn('New finishes: no WebGL', e); } catch (_) {} }
    return G;
  }
  const T0 = performance.now();
  let tStill = false;
  const now = () => tStill ? 0 : (performance.now() - T0) / 1000;
  // how many screen pixels per art pixel a canvas needs (re-measured now and then; canvases off the page use 4)
  // a slow device draws the live finishes at fewer pixels instead of dropping frames (checked all the time, both ways)
  let Q = 1, gap = [], drew = false;
  function watch(t) {
    if (drew) { gap.push(t - watch.last); drew = false; }
    watch.last = t;
    if (gap.length >= 45 || (gap.length >= 3 && gap.reduce((a, b) => a + b, 0) > 1500)) {
      const g = gap.slice().sort((a, b) => a - b)[gap.length >> 1]; gap = [];
      if (g > 30 && Q > 0.3) Q = Math.max(0.3, Q * 0.75);
      else if (g < 19 && Q < 1) Q = Math.min(1, Q * 1.1);
    }
    requestAnimationFrame(watch);
  }
  watch.last = performance.now(); requestAnimationFrame(watch);
  function resOf(dst, w) {
    const f = performance.now();
    if (dst._nfR && f - (dst._nfAt || 0) < 1000 && dst._nfQ === Q) return dst._nfR;
    const cw = dst.isConnected ? dst.getBoundingClientRect().width : 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    const R = cw > 0 ? clamp(Math.round(cw * dpr * Q / w), 1, 12) : Math.max(1, Math.round(4 * Q));
    dst._nfR = R; dst._nfAt = f; dst._nfQ = Q; return R;
  }
  // draw one picture: src = its unlit RGBA pixels (w x h); o = { kind, ed, neg, oy, lx, ly, full, noShadow, lit, dull }
  function draw(dst, src, w, h, o) {
    const g = glInit(); if (!g) return false;
    const R = o.R || resOf(dst, w), W = w * R, Hh = h * R;
    if (!o.R) drew = true;
    if (W > g.cv.width || Hh > g.cv.height) { g.cv.width = Math.max(g.cv.width, W); g.cv.height = Math.max(g.cv.height, Hh); }
    const gl = g.gl, U = g.U;
    const t = o.t === undefined ? now() : o.t;
    if (g.F) { const f = t === 0 ? g.F.still : g.F.live;
      if (f.at !== t) { gl.useProgram(g.F.fp); gl.uniform1f(g.F.ut, t); gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb); gl.viewport(0, 0, 150, 208); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(g.pr); f.at = t; }
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, f.t); gl.activeTexture(gl.TEXTURE0); }
    gl.bindTexture(gl.TEXTURE_2D, g.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src instanceof Uint8Array ? src : new Uint8Array(src.buffer, src.byteOffset, src.byteLength));   // pictures can change in place: always send the current one
    gl.viewport(0, 0, W, Hh); gl.disable(gl.BLEND);
    gl.uniform1i(U.useFld, g.F && !NF_inline ? 1 : 0);
    gl.uniform2f(U.sz, w, h); gl.uniform1i(U.kind, o.kind || 0); gl.uniform1i(U.ed, o.ed || 0);
    gl.uniform1i(U.neg, o.neg ? 1 : 0); gl.uniform1i(U.artNeg, (o.artNeg === undefined ? o.neg : o.artNeg) ? 1 : 0); gl.uniform1i(U.full, o.full ? 1 : 0); gl.uniform1i(U.noShadow, o.noShadow ? 1 : 0); gl.uniform1i(U.lit, o.lit === false ? 0 : 1);
    const sm_ = dst._nfA || (dst._nfA = { x: o.lx === undefined ? 0.5 : o.lx, y: o.ly === undefined ? 0.45 : o.ly });
    if (o.ax !== undefined) { sm_.x = o.ax; sm_.y = o.ay; }
    else if (o.lx !== undefined) { sm_.x += (o.lx - sm_.x) * 0.05; sm_.y += (o.ly - sm_.y) * 0.05; }     // the holo's colours follow the light slowly
    gl.uniform1f(U.oy, o.oy || 0); gl.uniform1f(U.t, t); gl.uniform1f(U.lx, o.lx === undefined ? 0.5 : o.lx); gl.uniform1f(U.ly, o.ly === undefined ? 0.45 : o.ly);
    gl.uniform1f(U.ax, sm_.x); gl.uniform1f(U.ay, sm_.y); gl.uniform1f(U.dull, o.dull || 0);
    if (o.kind === 0 && (o.ed || 0) >= 2) { const s = wander(t); gl.uniform2fv(U.sp, s.pos); gl.uniform1fv(U.spa, s.al); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (dst.width !== W || dst.height !== Hh) { dst.width = W; dst.height = Hh; }
    const x = dst.getContext('2d'); x.clearRect(0, 0, W, Hh); x.drawImage(g.cv, 0, g.cv.height - Hh, W, Hh, 0, 0, W, Hh);
    return true;
  }

  // a still picture of a finished card (held, at time 0), drawn on the GPU when it can be: what lists and buttons show
  const snapCv = document.createElement('canvas'); snapCv.width = 75; snapCv.height = 99;
  function snap(px, w, h, f) {
    const ed = (f & 7) >> 1, neg = f & 1;
    if (draw(snapCv, px, w, h, { kind: 0, ed, neg, artNeg: false, full: true, R: 1, t: 0, ax: 0.5, ay: 0.45 })) return snapCv.toDataURL();
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(cpuCard(px, w, h, f), w, h), 0, 0); return c.toDataURL();
  }
  // a pack's finish drawn into its pixels as a still picture (time 0, no light): on the GPU when it can be
  const packCv = document.createElement('canvas'); packCv.width = 60; packCv.height = 104;
  function packStill(o, w, h, oy, fin) {
    const ed = (fin & 7) >> 1, neg = fin & 1;
    if (draw(packCv, o, w, h, { kind: 2, oy, ed, neg, artNeg: false, lit: false, R: 1, t: 0, ax: 0.5, ay: 0.45 })) {
      const d = packCv.getContext('2d').getImageData(0, 0, w, h).data;
      for (let i = 0; i < o.length; i += 4) if (o[i + 3]) { o[i] = d[i]; o[i + 1] = d[i + 1]; o[i + 2] = d[i + 2]; }
      return;
    }
    cpuPack(o, w, h, oy, fin, 0);
  }
  // ---- touch: tapping a card or pack with two fingers at once does what right-click does (its full texture on / off) ----
  (() => {
    const P = new Map(), C = { capture: true, passive: false };
    let g = null, block = 0;
    addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') return;
      const now = performance.now(); for (const [k, v] of P) if (now - v.t > 1500) P.delete(k);   // fingers whose lift never came through
      P.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now, el: e.target });
      if (P.size === 2) {
        const [a, b] = [...P.entries()];
        if (Math.abs(a[1].t - b[1].t) < 250) {                    // both fingers down together: a two-finger tap, not "a second finger while holding"
          g = { first: a[0], second: b[0], at: a[1], t0: Math.min(a[1].t, b[1].t), seen: now, moved: false, ups: 0 };
          e.stopImmediatePropagation(); e.preventDefault();
        }
      } else if (P.size > 2) g = null;
    }, C);
    addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p || !g) return;
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 14) g.moved = true;
      if (e.pointerId === g.second || e.pointerId === g.first) e.stopImmediatePropagation();   // nothing turns or drags the card during the tap
    }, C);
    const end = e => {
      if (e.pointerType !== 'touch' || !e.isTrusted) return;
      P.delete(e.pointerId);
      if (!g || (e.pointerId !== g.first && e.pointerId !== g.second)) return;
      e.stopImmediatePropagation();
      // the first finger lets go as a cancel, so nothing takes it for a tap (open, zoom, flip...)
      // (a moment after the last move, so the card isn't thrown into a spin by the finger it felt first)
      if (e.pointerId === g.first) { const tg = e.target, ev = { bubbles: true, pointerId: e.pointerId, pointerType: 'touch', isPrimary: e.isPrimary, clientX: e.clientX, clientY: e.clientY };
        setTimeout(() => tg.dispatchEvent(new PointerEvent('pointercancel', ev)), Math.max(0, 120 - (performance.now() - g.seen))); }
      if (++g.ups < 2) return;
      const ok = !g.moved && performance.now() - g.t0 < 600, at = g.at; g = null; block = performance.now() + 500;
      if (!ok) return;
      const el = document.elementFromPoint(at.x, at.y);
      if (el) el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y, button: 2 }));
    };
    addEventListener('pointerup', end, C); addEventListener('pointercancel', end, C);
    addEventListener('click', e => { if (performance.now() < block) { e.stopImmediatePropagation(); e.preventDefault(); } }, C);
  })();

  // the card files: one picture sheet each, cut back into the cards' own pictures here
  window.nfAtlas = (src, meta) => {
    const im = new Image();
    im.onload = () => {
      // a card's pixels are read from the decoded sheet only when the game asks for them, instead of every card's pixels
      // being copied out and kept at load (that copy was about half of the game's memory and most of its load-time freeze)
      const C = Math.floor(im.width / 75);
      const cell = document.createElement('canvas'); cell.width = 75; cell.height = 99; const cx = cell.getContext('2d', { willReadFrequently: true });
      const arr = meta.map(m => Object.assign({}, m));
      // while the game sets its cards up it reads every picture, so the whole sheet is read once for that and let go afterwards (_done)
      let all = null; try { const sc = document.createElement('canvas'); sc.width = im.width; sc.height = im.height; const sx = sc.getContext('2d', { willReadFrequently: true }); sx.drawImage(im, 0, 0); all = sx.getImageData(0, 0, im.width, im.height).data; } catch (_) { all = null; }
      arr._get = i => { const ox = (i % C) * 75, oy = Math.floor(i / C) * 99;
        if (all) { const px = new Uint8ClampedArray(75 * 99 * 4); for (let y = 0; y < 99; y++) { const s0 = ((oy + y) * im.width + ox) * 4; px.set(all.subarray(s0, s0 + 300), y * 300); } return px; }
        cx.clearRect(0, 0, 75, 99); cx.drawImage(im, ox, oy, 75, 99, 0, 0, 75, 99); return new Uint8ClampedArray(cx.getImageData(0, 0, 75, 99).data); };
      arr._done = () => { all = null; };
      arr._im = im;
      window.addCards(arr);
    };
    im.onerror = () => { try {   // the card pictures could not download: say so, with a way to try again
      if (document.getElementById('artFail')) return;
      const o = document.createElement('div'); o.id = 'artFail'; o.setAttribute('role', 'alert');
      o.style.cssText = 'position:fixed;inset:0;z-index:2147483645;display:flex;align-items:center;justify-content:center;padding:20px;background:#000b';
      o.innerHTML = '<div style="max-width:420px;background:#241b33;color:#fff;border-radius:14px;padding:20px;font:15px/1.5 system-ui,sans-serif;text-align:center"><b style="font-size:18px">The card pictures could not load</b><p style="margin:10px 0 16px">Check your connection, then try again. Your progress is safe.</p><button id="artRetry" style="font-size:16px;padding:10px 18px">Try again</button></div>';
      (document.body || document.documentElement).appendChild(o); document.getElementById('artRetry').onclick = () => location.reload();
    } catch (_) {} };
    loadWithProgress(src, im);
  };
  // a small line at the bottom of the screen says what is still loading, so a slow connection doesn't look frozen
  const LOADS = {};
  function loadLine() {
    let el = document.getElementById('loadStatus');
    const ks = Object.keys(LOADS), busy = ks.filter(k => !LOADS[k].done);
    if (!busy.length) { if (el) el.remove(); return; }
    if (!el && document.body) { el = document.createElement('div'); el.id = 'loadStatus'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      // pixel text in one family's two colours, picked at random each load (Dragon bright/dark red, Warp green/purple,
      // Mystic pink/blue, Void purple/black; Void's black is lifted a little so it still reads on the dark screen)
      const PAIRS = [['#ff5a4e', '#9e1f1f'], ['#62c06e', '#9b5cd6'], ['#ff5fa2', '#4fb3ff'], ['#c07ae6', '#3a2250']];
      const pr = PAIRS[Math.floor(Math.random() * PAIRS.length)], flip = Math.random() < .5;
      const st = document.createElement('style'); st.textContent = '#loadStatus::after{content:"";animation:ldots 1.2s steps(4) infinite}@keyframes ldots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}';
      document.head.appendChild(st);
      el.style.cssText = `position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:2147483600;font:400 13px/1.3 Silkscreen,monospace;letter-spacing:.6px;padding:6px 14px;border-radius:99px;pointer-events:none;white-space:nowrap;background:linear-gradient(90deg,${flip ? pr[1] : pr[0]},${flip ? pr[0] : pr[1]});-webkit-background-clip:text;background-clip:text;color:transparent;text-transform:uppercase`;
      document.body.appendChild(el); }
    if (!el) return;
    const tot = ks.reduce((a, k) => a + (LOADS[k].total || 0), 0), got = ks.reduce((a, k) => a + LOADS[k].got, 0), known = ks.every(k => LOADS[k].total);
    const decoding = busy.every(k => LOADS[k].got && LOADS[k].got >= (LOADS[k].total || Infinity));
    el.textContent = decoding ? 'Preparing the cards' : known && tot ? `Loading card art ${Math.min(99, Math.floor(got / tot * 100))}%` : 'Loading card art';
  }
  function loadWithProgress(src, im) {
    LOADS[src] = { got: 0, total: 0, done: false }; loadLine();
    const fin = () => { LOADS[src].done = true; loadLine(); };
    im.addEventListener('load', fin); im.addEventListener('error', fin);
    if (!window.fetch || !window.ReadableStream || location.protocol === 'file:') { im.src = src; return; }
    fetch(src).then(r => {
      if (!r.ok || !r.body) throw new Error('no stream');
      LOADS[src].total = +r.headers.get('content-length') || 0;
      const rd = r.body.getReader(), parts = [];
      const pump = () => rd.read().then(({ done, value }) => {
        if (done) { im.src = URL.createObjectURL(new Blob(parts, { type: 'image/png' })); loadLine(); return; }
        parts.push(value); LOADS[src].got += value.length; loadLine(); return pump();
      });
      return pump();
    }).catch(() => { im.src = src; });   // anything odd about the download: load the plain way, just without a percentage
  }
  window.NF = { NEW, mode, cpuCard, cpuPack, packStill, draw, snap, info: () => ({ gl: !!G, field: !!(G && G.F) }), _inline: v => { NF_inline = !!v; }, glOK: () => !!glInit(), setStill: s => { tStill = !!s; }, now, FS };
})();
