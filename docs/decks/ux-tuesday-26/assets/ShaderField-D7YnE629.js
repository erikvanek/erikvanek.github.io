import{F as e,J as t,L as n,T as r,b as i,ct as a,g as o,z as s}from"./modules/shiki-CsnjN-TS.js";import{rt as c,tt as l,vt as u}from"./index-YHPK3Yrh.js";import"./client-zW7w_Ks0.js";var d=192,f=108,p=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,m=`
precision highp float;
uniform sampler2D uState;
uniform vec2  uGrid;
uniform float uGen;
uniform float uBirth;

float cellAt(vec2 c) {
  // Torus wrap by hand: WebGL1 only repeats power-of-two textures.
  vec2 w = mod(c + uGrid, uGrid);
  return texture2D(uState, (w + 0.5) / uGrid).r;
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 c = floor(gl_FragCoord.xy);
  vec4 s = texture2D(uState, (c + 0.5) / uGrid);
  float alive = s.r;

  float n = cellAt(c + vec2(-1.0, -1.0)) + cellAt(c + vec2(0.0, -1.0)) + cellAt(c + vec2(1.0, -1.0))
          + cellAt(c + vec2(-1.0,  0.0))                               + cellAt(c + vec2(1.0,  0.0))
          + cellAt(c + vec2(-1.0,  1.0)) + cellAt(c + vec2(0.0,  1.0)) + cellAt(c + vec2(1.0,  1.0));

  // B3/S23, the original rules.
  float next = alive > 0.5
    ? ((n > 1.5 && n < 3.5) ? 1.0 : 0.0)
    : ((n > 2.5 && n < 3.5) ? 1.0 : 0.0);

  // A trickle of new cells so the field keeps provoking structure instead of
  // settling into still lifes a few minutes in.
  if (hash(c + uGen * 7.77) < uBirth)
    next = 1.0;

  // Afterglow: a dying cell fades over several generations rather than
  // blinking out, which is most of what makes this read as slow.
  float glow = max(next, s.g * 0.86);

  gl_FragColor = vec4(next, glow, 0.0, 1.0);
}
`,h=`
precision highp float;
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform vec2  uRes;
uniform vec2  uGrid;
uniform float uMix;
uniform float uTime;
uniform float uSeed;
uniform float uIntensity;
uniform vec3  uC0;
uniform vec3  uC1;
uniform vec3  uC2;
uniform vec3  uD0;
uniform vec3  uD1;
uniform vec3  uD2;
uniform vec3  uE0;
uniform vec3  uE1;
uniform vec3  uE2;
uniform float uN;
uniform float uCycle;
uniform float uSpin;
uniform float uPulse;
uniform float uPulsePeriod;
uniform float uWander;
uniform float uWanderSpeed;

// ramp i of the (up to) three in play, stop j
vec3 stopOf(float i, float j) {
  if (i < 0.5) return j < 0.5 ? uC0 : (j < 1.5 ? uC1 : uC2);
  if (i < 1.5) return j < 0.5 ? uD0 : (j < 1.5 ? uD1 : uD2);
  return j < 0.5 ? uE0 : (j < 1.5 ? uE1 : uE2);
}
uniform float uVignette;
uniform float uCenterAlpha;

float bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x / 2.0 + a.y * a.y * 0.75);
}
#define bayer4(a) (bayer2(0.5 * (a)) * 0.25 + bayer2(a))
#define bayer8(a) (bayer4(0.5 * (a)) * 0.25 + bayer2(a))

float sampleLife(vec2 uv) {
  vec2 w = fract(uv);
  vec4 a = texture2D(uCur, w);
  vec4 b = texture2D(uPrev, w);
  // Crossfade the two most recent generations, and weight the afterglow in.
  float cur = a.r * 0.62 + a.g * 0.38;
  float prv = b.r * 0.62 + b.g * 0.38;
  return mix(prv, cur, uMix);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float aspect = uRes.x / uRes.y;
  vec2 uv0 = frag / uRes;
  vec2 p0 = vec2(uv0.x * aspect, uv0.y);

  // ---- the drifting lens ----
  // Two incommensurable periods, so it never visibly repeats within a talk.
  vec2 drift = vec2(
    0.31 * aspect * sin(uTime * 0.00515 + uSeed * 2.4),
    0.27 * cos(uTime * 0.0035 + uSeed * 1.3)
  );
  // The wandering path: three sines per axis at unrelated rates and falling
  // weights, which reads as a random walk but stays smooth and in frame.
  float ws = uTime * uWanderSpeed;
  vec2 brown = vec2(
    0.31 * aspect * (0.5 * sin(ws * 0.071 + uSeed) + 0.3 * sin(ws * 0.133 + uSeed * 2.1) + 0.2 * sin(ws * 0.257 + uSeed * 3.7)),
    0.27 * (0.5 * cos(ws * 0.063 + uSeed * 1.7) + 0.3 * sin(ws * 0.119 + uSeed * 2.9) + 0.2 * cos(ws * 0.227 + uSeed * 0.3))
  );
  vec2 lens = vec2(0.5 * aspect, 0.5) + mix(drift, brown, uWander);
  // Breathing: a cosine from the normal size up to (1 + pulse) and back.
  float radius = 0.30 * (1.0 + uPulse * (0.5 - 0.5 * cos(6.28318 * uTime / uPulsePeriod)));
  float d = distance(p0, lens);
  float g = smoothstep(radius, radius * 0.55, d);
  float rim = smoothstep(radius * 1.05, radius, d) - smoothstep(radius, radius * 0.88, d);

  // Magnify toward the lens centre: inside the glass you are looking at fewer,
  // bigger cells, so the structure of the simulation becomes legible.
  vec2 target = lens + (p0 - lens) * 0.34;
  // With spin, the glass is a globe: the point is lifted onto a sphere and
  // read at its longitude and latitude, longitude advancing over time, so the
  // cells flow sideways and bunch up toward the rim the way a turning ball's
  // surface does.
  if (uSpin != 0.0) {
    vec2 lq = (p0 - lens) / radius;
    float z = sqrt(max(0.0, 1.0 - dot(lq, lq)));
    float lon = atan(lq.x, z) + uTime * uSpin;
    float lat = asin(clamp(lq.y, -1.0, 1.0));
    target = lens + vec2(lon, lat) * radius * 0.34;
  }
  vec2 p = mix(p0, target, g * uIntensity);
  vec2 uv = vec2(p.x / aspect, p.y);

  float v = sampleLife(uv);

  // Blur only inside the glass, in cell units so it scales with the zoom.
  if (g > 0.01) {
    vec2 e = vec2(1.6, 1.6) / uGrid * g;
    float b = sampleLife(uv + vec2(e.x, 0.0))
            + sampleLife(uv + vec2(-e.x, 0.0))
            + sampleLife(uv + vec2(0.0, e.y))
            + sampleLife(uv + vec2(0.0, -e.y));
    v = mix(v, (v + b) * 0.2, g * 0.85);
  }

  // Flatten outside the lens so the field stays wallpaper and the glass is the
  // event; lift contrast inside so it announces itself.
  v = mix(v * 0.68, smoothstep(0.06, 0.62, v), g);

  // ---- ordered dither ----
  float cellPx = mix(2.0, 6.0, g);
  float levels = mix(5.0, 3.0, g);
  float threshold = bayer8(frag / cellPx) - 0.5;
  float q = floor(v * levels + threshold) / (levels - 1.0);
  q = clamp(q + rim * 0.5, 0.0, 1.0);

  // ---- colour ramp ----
  // Biased hard toward the ground colour: the slide's type sits on top of this.
  // Several ramps at once: diagonal bands travel across the slide, each band
  // one ramp, cycling through them in order and softened so neighbours meet in
  // a blend rather than at a line. With a single ramp every band is the same.
  float phase = (uv0.x * 0.7 + uv0.y * 0.4) + uTime / uCycle
    + 0.12 * sin(uv0.y * 2.1 + uTime * 0.05);
  float t = fract(phase) * uN;
  float i0 = floor(t);
  float i1 = mod(i0 + 1.0, uN);
  float m = smoothstep(0.2, 0.8, fract(t));
  vec3 c0 = mix(stopOf(i0, 0.0), stopOf(i1, 0.0), m);
  vec3 c1 = mix(stopOf(i0, 1.0), stopOf(i1, 1.0), m);
  vec3 c2 = mix(stopOf(i0, 2.0), stopOf(i1, 2.0), m);

  float k = pow(q, 1.35) * uIntensity;
  vec3 col = k < 0.5
    ? mix(c0, c1, k * 2.0)
    : mix(c1, c2, (k - 0.5) * 2.0);
  col = mix(c0, col, mix(0.62, 1.0, g));

  // ---- the ellipse ----
  // One soft ellipse, wider than it is tall so it follows the shape of a 16:9
  // frame rather than sitting on it as a circle, breathing on a period of
  // several minutes. Slow enough that you never catch it moving, but two
  // dividers an hour apart are not the same frame. It drives two things.
  vec2 vc = (uv0 - 0.5) * vec2(1.0, 0.86);
  float breathe = 0.5 + 0.5 * sin(uTime * 0.00625 + uSeed * 0.7);
  float vd = length(vc) / (0.40 * mix(0.94, 1.10, breathe));

  // First: how much of the simulation shows through. Held down to uCenterAlpha
  // inside the ellipse, where the type sits, and rising to full outside it, so
  // the field is liveliest at the edges and quietest under the words. The ramp
  // is a smoothstep across the whole ellipse rather than a hard boundary, so
  // there is no visible rim where the two levels meet.
  float alpha = mix(uCenterAlpha, 1.0, smoothstep(0.0, 1.0, vd));
  col = mix(c0, col, alpha);

  // Second: a gentle vignette. Multiplying rather than mixing toward black
  // keeps it inside the ground colour on a dark ground; on a light one it greys
  // the corners, so light slides leave it at 0.
  float vig = 1.0 - uVignette * smoothstep(0.30, 1.35, vd);
  col *= vig;

  gl_FragColor = vec4(col, 1.0);
}
`,g=u(r({__name:`ShaderField`,props:{colors:{default:()=>[`#ffffff`,`#feeff6`,`#fbdfeb`]},colorsAlt:{default:void 0},cycle:{default:40},spin:{default:0},pulse:{default:0},pulsePeriod:{default:30},wander:{default:0},wanderSpeed:{default:1},seed:{default:1},intensity:{default:.62},speed:{default:.4},density:{default:.28},resolution:{default:520},motion:{default:`auto`},vignette:{default:0},centerAlpha:{default:.5},fadeIn:{default:7}},setup(r){let{$slidev:u,$nav:g,$clicksContext:ee,$clicks:te,$page:ne,$renderContext:re,$frontmatter:ie}=c(),_=r,v=a(null),y=l(),b=!1,x=a(typeof window<`u`&&!!window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches);typeof window<`u`&&window.matchMedia&&window.matchMedia(`(prefers-reduced-motion: reduce)`).addEventListener?.(`change`,e=>{x.value=e.matches});let S=o(()=>_.motion===`off`?!1:_.motion===`always`||!x.value);function C(e){let t=e.trim().replace(`#`,``);t.length===3&&(t=[...t].map(e=>e+e).join(``));let n=Number.parseInt(t,16);return[n>>16&255,n>>8&255,n&255].map(e=>e/255)}o(()=>_.colors.map(C));let w=o(()=>{let e=_.colorsAlt,t=e?Array.isArray(e[0])?e:[e]:[];return[_.colors,...t].slice(0,3).map(e=>e.map(C))}),T=null,E=null,D=null,O=null,k=null,A=null,j=null,M=!0,N=0,P=0,F=0,I=0,L=1;function R(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(console.warn(`[ShaderField] compile failed:`,e.getShaderInfoLog(r)),null)}function z(e,t){let n=R(e,e.VERTEX_SHADER,p),r=R(e,e.FRAGMENT_SHADER,t);if(!n||!r)return null;let i=e.createProgram();return e.attachShader(i,n),e.attachShader(i,r),e.linkProgram(i),e.getProgramParameter(i,e.LINK_STATUS)?i:(console.warn(`[ShaderField] link failed:`,e.getProgramInfoLog(i)),null)}function B(e){let t=new Uint8Array(82944),n=Math.imul(e||1,0x9e3779b1)>>>0,r=()=>(n^=n<<13,n>>>=0,n^=n>>17,n^=n<<5,n>>>=0,n/0xffffffff);for(let e=0;e<20736;e++){let n=r()<_.density?255:0;t[e*4]=n,t[e*4+1]=n,t[e*4+3]=255}return t}function V(e,t){let n=e.createTexture();e.bindTexture(e.TEXTURE_2D,n),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,d,f,0,e.RGBA,e.UNSIGNED_BYTE,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let r=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,r),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,n,0);let i=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;return e.bindFramebuffer(e.FRAMEBUFFER,null),i?{tex:n,fbo:r}:null}function H(){let e=v.value;if(!e||(T=e.getContext(`webgl`,{antialias:!1,alpha:!1,preserveDrawingBuffer:!0})||e.getContext(`experimental-webgl`,{antialias:!1,alpha:!1}),!T)||(E=z(T,m),D=z(T,h),!E||!D))return!1;let t=B(_.seed),n=V(T,t),r=V(T,t);if(!n||!r)return!1;O=n.tex,A=n.fbo,k=r.tex,j=r.fbo,M=!0,I=0;let i=T.createBuffer();T.bindBuffer(T.ARRAY_BUFFER,i),T.bufferData(T.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),T.STATIC_DRAW);for(let e of[E,D]){T.useProgram(e);let t=T.getAttribLocation(e,`aPos`);T.enableVertexAttribArray(t),T.vertexAttribPointer(t,2,T.FLOAT,!1,0,0)}return!0}function U(){if(!T||!E)return;let e=M?O:k,t=M?j:A;T.useProgram(E),T.bindFramebuffer(T.FRAMEBUFFER,t),T.viewport(0,0,d,f),T.activeTexture(T.TEXTURE1),T.bindTexture(T.TEXTURE_2D,null),T.activeTexture(T.TEXTURE0),T.bindTexture(T.TEXTURE_2D,e),T.uniform1i(T.getUniformLocation(E,`uState`),0),T.uniform2f(T.getUniformLocation(E,`uGrid`),d,f),T.uniform1f(T.getUniformLocation(E,`uGen`),I),T.uniform1f(T.getUniformLocation(E,`uBirth`),.0016),T.drawArrays(T.TRIANGLES,0,3),T.bindFramebuffer(T.FRAMEBUFFER,null),M=!M,I++}function W(){let e=v.value;if(!e)return;let t=Math.max(64,Math.round(_.resolution)),n=e.getBoundingClientRect(),r=Math.max(64,Math.round(t*(n.height||9)/(n.width||16)));(e.width!==t||e.height!==r)&&(e.width=t,e.height=r)}function G(e){let t=v.value;if(!T||!D||!t)return;W(),T.useProgram(D),T.viewport(0,0,t.width,t.height);let n=M?O:k,r=M?k:O;T.activeTexture(T.TEXTURE0),T.bindTexture(T.TEXTURE_2D,n),T.uniform1i(T.getUniformLocation(D,`uCur`),0),T.activeTexture(T.TEXTURE1),T.bindTexture(T.TEXTURE_2D,r),T.uniform1i(T.getUniformLocation(D,`uPrev`),1);let i=w.value,a=i[0],o=i[1]??a,s=i[2]??o;T.uniform2f(T.getUniformLocation(D,`uRes`),t.width,t.height),T.uniform2f(T.getUniformLocation(D,`uGrid`),d,f),T.uniform1f(T.getUniformLocation(D,`uMix`),L),T.uniform1f(T.getUniformLocation(D,`uTime`),e),T.uniform1f(T.getUniformLocation(D,`uSeed`),_.seed),T.uniform1f(T.getUniformLocation(D,`uIntensity`),_.intensity),T.uniform1f(T.getUniformLocation(D,`uVignette`),_.vignette),T.uniform1f(T.getUniformLocation(D,`uCenterAlpha`),_.centerAlpha),T.uniform3fv(T.getUniformLocation(D,`uC0`),a[0]),T.uniform3fv(T.getUniformLocation(D,`uC1`),a[1]),T.uniform3fv(T.getUniformLocation(D,`uC2`),a[2]),T.uniform3fv(T.getUniformLocation(D,`uD0`),o[0]),T.uniform3fv(T.getUniformLocation(D,`uD1`),o[1]),T.uniform3fv(T.getUniformLocation(D,`uD2`),o[2]),T.uniform3fv(T.getUniformLocation(D,`uE0`),s[0]),T.uniform3fv(T.getUniformLocation(D,`uE1`),s[1]),T.uniform3fv(T.getUniformLocation(D,`uE2`),s[2]),T.uniform1f(T.getUniformLocation(D,`uN`),i.length),T.uniform1f(T.getUniformLocation(D,`uCycle`),Math.max(1,_.cycle)),T.uniform1f(T.getUniformLocation(D,`uSpin`),_.spin),T.uniform1f(T.getUniformLocation(D,`uPulse`),_.pulse),T.uniform1f(T.getUniformLocation(D,`uPulsePeriod`),Math.max(1,_.pulsePeriod)),T.uniform1f(T.getUniformLocation(D,`uWander`),_.wander),T.uniform1f(T.getUniformLocation(D,`uWanderSpeed`),_.wanderSpeed),T.drawArrays(T.TRIANGLES,0,3)}function K(e){P||(P=e,F=e);let t=1e3/Math.max(.5,_.speed);e-F>=t&&(U(),F=e),L=Math.min(1,(e-F)/t),G((e-P)/1e3),N=requestAnimationFrame(K)}function q(){if(!N&&T){if(S.value)N=requestAnimationFrame(K);else{for(let e=0;e<12;e++)U();L=1,G(_.seed*7.3)}}}let J=null;function Y(){let e=v.value;e&&(J?.cancel(),e.style.opacity=`1`,!S.value||_.fadeIn<=0||(J=e.animate([{opacity:0},{opacity:1}],{duration:_.fadeIn*1e3,easing:`cubic-bezier(.35,.08,.6,.94)`,fill:`both`})))}function X(){let e=v.value;e&&(J?.cancel(),J=null,e.style.opacity=``)}function Z(){N&&=(cancelAnimationFrame(N),0)}function Q(){document.hidden?Z():y.value&&q()}function ae(){return b?!0:(b=H(),b)}function $(){y.value?ae()&&(q(),Y()):(Z(),X())}return n($),t(y,$,{flush:`post`}),t([S,()=>_.colors,()=>_.colorsAlt,()=>_.intensity,()=>_.speed,()=>_.vignette,()=>_.centerAlpha,()=>_.fadeIn],()=>{Z(),y.value&&b&&q()}),typeof document<`u`&&document.addEventListener(`visibilitychange`,Q),typeof window<`u`&&window.addEventListener(`resize`,W),e(()=>{Z(),window.removeEventListener(`resize`,W),document.removeEventListener(`visibilitychange`,Q)}),(e,t)=>(s(),i(`canvas`,{ref_key:`host`,ref:v,class:`shader-field`,"aria-hidden":`true`},null,512))}}),[[`__scopeId`,`data-v-75ef6b77`]]);export{g as t};