const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/escenario.CRxnHaCE.js","_astro/cafes.BZg_SYT3.js","_astro/director.Ddp_bb4y.js","_astro/nucleo.bd8CtntK.js"])))=>i.map(i=>d[i]);
import{r as e,t}from"./director.Ddp_bb4y.js";import{n,r}from"./nucleo.bd8CtntK.js";var i=`#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`,a=`#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uT, uY, uP; uniform vec3 uA, uB, uTinta;
out vec4 color;
vec2 h2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return -1. + 2.*fract(sin(p)*43758.5453); }
float n2(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(dot(h2(i),f), dot(h2(i+vec2(1,0)),f-vec2(1,0)),u.x),
             mix(dot(h2(i+vec2(0,1)),f-vec2(0,1)), dot(h2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes.y;
  vec2 q = uv*1.25 + vec2(uT*.012, -uY*.55);
  float h = n2(q) + .42*n2(q*2.1 + 7.3) + .1*n2(q*4.6 - uT*.02);
  h = clamp(h*.72 + .5, 0., 1.);
  float px = fwidth(h);
  float borde = mix(-.02, 1.02, uP);
  float m = 1. - smoothstep(borde - px, borde + px, h);
  if (uP <= 0.) m = 0.; if (uP >= 1.) m = 1.;
  vec3 c = mix(uA, uB, m);
  float f = h*26., df = fwidth(f);
  float d = abs(fract(f - .5) - .5) / df;
  float maestra = step(abs(mod(floor(f + .5), 5.)), .5);
  float linea = (1. - smoothstep(0., 1.2 + maestra*.7, d)) * mix(.13, .3, maestra);
  linea *= 1. - smoothstep(.25, .6, df);
  color = vec4(mix(c, uTinta, linea), 1.);
}`,o=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255),s=(function(){let e=typeof document<`u`&&document.createElement(`link`).relList;return e&&e.supports&&e.supports(`modulepreload`)?`modulepreload`:`preload`})(),c=function(e){return`/`+e},l={},u={},d=function(e){return e.pathname.endsWith(`.css`)},f=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},p=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{t=c(t,n);let r=function(e){return import.meta.resolve?new URL(import.meta.resolve(e)):new URL(e,import.meta.url)}(t),i=d(r);return f(l,r.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=i?e.styles:e.all,n=i?u[r.href]:void 0;if(!n&&t.has(r.href))return;let o=document.createElement(`link`);if(o.rel=i?`stylesheet`:s,i||(o.as=`script`),o.crossOrigin=``,o.href=r.href,a&&o.setAttribute(`nonce`,a),n&&delete u[r.href],n?.isConnected?n.replaceWith(o):document.head.appendChild(o),i)return new Promise((e,t)=>{let n=i=>{o.removeEventListener(`load`,n),o.removeEventListener(`error`,n),i.type===`error`?(u[r.href]=o,t(Error(`Unable to preload CSS for ${r}`))):e(i)};o.addEventListener(`load`,n),o.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})};(function(e){let s=e.getContext(`webgl2`,{alpha:!1,antialias:!1,powerPreference:`high-performance`});if(!s)return;let c=s.createProgram();for(let[e,t]of[[s.VERTEX_SHADER,i],[s.FRAGMENT_SHADER,a]]){let n=s.createShader(e);if(s.shaderSource(n,t),s.compileShader(n),!s.getShaderParameter(n,s.COMPILE_STATUS)){console.error(s.getShaderInfoLog(n));return}s.attachShader(c,n)}s.linkProgram(c),s.useProgram(c),s.bindBuffer(s.ARRAY_BUFFER,s.createBuffer()),s.bufferData(s.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),s.STATIC_DRAW);let l=s.getAttribLocation(c,`p`);s.enableVertexAttribArray(l),s.vertexAttribPointer(l,2,s.FLOAT,!1,0,0);let u=Object.fromEntries([`uRes`,`uT`,`uY`,`uP`,`uA`,`uB`,`uTinta`].map(e=>[e,s.getUniformLocation(c,e)])),d=0,f=()=>{if(e.clientWidth===d)return;d=e.clientWidth;let t=Math.min(window.devicePixelRatio,n.matches?1.25:1.5);e.width=Math.round(d*t),e.height=Math.round(e.clientHeight*t),s.viewport(0,0,e.width,e.height),s.uniform2f(u.uRes,e.width,e.height),p=``},p=``,m=0,h=!1;window.addEventListener(`resize`,f),f(),t((e,t)=>{r.matches||(m+=t);let n=`${Math.round(e.scroll)}|${e.fondoA}|${e.fondoB}|${e.inundacion.toFixed(3)}|${e.tinta}`;h=!h,(n!==p||!r.matches&&!h)&&(p=n,s.uniform1f(u.uT,m),s.uniform1f(u.uY,e.scroll/window.innerHeight*.42),s.uniform1f(u.uP,e.inundacion),s.uniform3fv(u.uA,o(e.fondoA)),s.uniform3fv(u.uB,o(e.fondoB)),s.uniform3fv(u.uTinta,o(e.tinta)),s.drawArrays(s.TRIANGLES,0,3))})})(document.querySelector(`#fondo`)),e();var m=()=>p(()=>import(`./escenario.CRxnHaCE.js`).then(e=>e.iniciarEscenario(document.querySelector(`#escenario`))),__vite__mapDeps([0,1,2,3])).catch(e=>{console.warn(`Sin escenario 3D:`,e),document.documentElement.classList.add(`sin-3d`)});document.readyState===`complete`?m():window.addEventListener(`load`,m,{once:!0});