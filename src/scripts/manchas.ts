/** Manchas de color con bordes que pasan de nítidos a difuminados. Un solo rectángulo y un sombreador corto. */
import { gsap } from './nucleo';

const VERTICE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const COLOR = `precision highp float;
uniform vec2 r;uniform float t;uniform vec3 m;uniform vec3 c0,c1,c2,c3;
vec2 h(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(dot(h(i),f),dot(h(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h(i+vec2(0,1)),f-vec2(0,1)),dot(h(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
void main(){vec2 q=gl_FragCoord.xy/r.y;vec2 p=q*1.15+vec2(3.,7.);
p+=.35*vec2(n(p*.9+t*.11),n(p*.9+9.-t*.09));
vec2 d=q-m.xy;float g=m.z*exp(-dot(d,d)*9.);
float s=mix(.012,.2,smoothstep(-.12,.5,n(p*.8+20.)));
float a=n(p+vec2(t*.05,-t*.07))+g*.42;
float b=n(p*.85+vec2(31.-t*.06,t*.04))-g*.25;
vec3 c=mix(c0,c1,smoothstep(-s,s,b+.04));
c=mix(c,c2,smoothstep(-s,s,a-.1));
c=mix(c,c3,smoothstep(-s*1.4,s*1.4,-a-.24));
gl_FragColor=vec4(c,1.);}`;

/** Al compilar, #ffffff se acorta a #fff: hay que entender los dos. */
const hex = (v: string) => { const h = v.trim().slice(1), n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/** Devuelve la función que lo para y lo limpia. Si no hay WebGL, se queda el degradado del CSS. */
export function manchas(lienzo: HTMLCanvasElement, zona: HTMLElement, quieto: boolean) {
  const gl = lienzo.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { lienzo.style.display = 'none'; return () => {}; }
  const prog = gl.createProgram()!;
  for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, COLOR]] as const) { const s = gl.createShader(tipo)!; gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('Sin manchas:', gl.getProgramInfoLog(prog)); lienzo.style.display = 'none'; return () => {}; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const css = getComputedStyle(document.documentElement);
  ['--verde', '--lima', '--menta', '--blanco'].forEach((c, i) => gl.uniform3fv(u(`c${i}`), hex(css.getPropertyValue(c))));
  const uT = u('t'), uM = u('m'), uR = u('r');

  let t = 14, W = 1, H = 1, viendo = false;
  const m = { x: 0.5, y: 0.5, z: 0 }, meta = { x: 0.5, y: 0.5, z: 0 };
  const dibujar = () => { gl.uniform1f(uT, t); gl.uniform3f(uM, m.x, m.y, m.z); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const medir = () => {
    const d = Math.min(window.devicePixelRatio, 1.25);
    W = zona.offsetWidth; H = zona.offsetHeight;
    lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d);
    gl.viewport(0, 0, lienzo.width, lienzo.height); gl.uniform2f(uR, lienzo.width, lienzo.height); dibujar();
  };
  const paso = (_: number, dt: number) => {
    if (!viendo) return;
    t += Math.min(dt, 50) / 1000;
    for (const k of ['x', 'y', 'z'] as const) m[k] += (meta[k] - m[k]) * 0.06;
    dibujar();
  };
  const mueve = (e: PointerEvent) => { const r = zona.getBoundingClientRect(); meta.x = (e.clientX - r.left) / r.height; meta.y = 1 - (e.clientY - r.top) / r.height; meta.z = 1; };
  const sale = () => { meta.z = 0; };
  const tam = new ResizeObserver(medir); tam.observe(zona);
  const ver = new IntersectionObserver(([e]) => { viendo = e.isIntersecting; }); ver.observe(zona);
  medir();
  if (!quieto) { gsap.ticker.add(paso); zona.addEventListener('pointermove', mueve); zona.addEventListener('pointerleave', sale); }
  return () => { gsap.ticker.remove(paso); tam.disconnect(); ver.disconnect(); zona.removeEventListener('pointermove', mueve); zona.removeEventListener('pointerleave', sale); };
}

/** Lo mismo, pero no prepara nada hasta que la zona está cerca: el dibujo cuesta y al entrar no hace falta. */
export function manchasAlLlegar(lienzo: HTMLCanvasElement, zona: HTMLElement, quieto: boolean) {
  let quitar: (() => void) | undefined;
  const cerca = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; cerca.disconnect(); quitar = manchas(lienzo, zona, quieto); }, { rootMargin: '700px 0px' });
  cerca.observe(zona);
  return () => { cerca.disconnect(); quitar?.(); };
}
