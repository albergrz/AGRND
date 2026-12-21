/**
 * La bandada. Cada pájaro tiene posición y velocidad propias, que calcula la
 * tarjeta gráfica (WebGL 2, transform feedback). El director solo dice a dónde van.
 * Unidades: píxeles, con el origen en el centro de la ventana y la y hacia arriba.
 */
import { quieto } from './nucleo';

export type Forma = 'posada' | 'nube' | 'nombre' | 'abierta';
/** x, y: fracción de la ventana desde el centro. radio: fracción del ancho. cuantos: 0 a 1. fondo: px hacia atrás. */
export interface Orden { forma: Forma; x: number; y: number; radio: number; cuantos: number; fondo: number }
export interface Cuadro { a: Orden; b: Orden; mezcla: number; cables: [number, number, number][]; salto: number; dt: number }

const FORMAS: Record<Forma, number> = { posada: 0, nube: 1, nombre: 2, abierta: 3 };
const TINTAS: Record<string, [number, number, number]> = { alba: [35, 45, 54], dia: [32, 45, 56], tarde: [46, 34, 38], noche: [9, 14, 24] };
const CAMARA = 1100;
const MAX_CABLES = 6;

const VUELO = `#version 300 es
precision highp float;
layout(location=0) in vec4 iPos;   // xyz, susto
layout(location=1) in vec4 iVel;   // xyz, posado
layout(location=2) in vec4 aBola;  // punto en una esfera, número de pájaro
layout(location=3) in vec4 aAzar;
layout(location=4) in vec2 aNombre;
out vec4 oPos; out vec4 oVel;
uniform float uT, uDt, uMezcla, uSalto, uNCables, uPorCable;
uniform vec2 uMedio, uFondo;
uniform ivec2 uForma;
uniform vec4 uOrden[2], uCursor;
uniform vec3 uCable[${MAX_CABLES}];
uniform float uAnchoNombre;

vec3 nube(vec4 o, float fondo) {
  float R = o.z * uMedio.x * 2.;
  float t = uT * .34 - dot(aBola.xyz, vec3(.7, .2, .3)) * .55;
  vec3 q = aBola.xyz * vec3(1.6, .5, .7);
  q.y += .36 * sin(q.x * 1.9 + t * 1.3 + q.z * 1.4);
  q.x += .30 * sin(q.y * 3.1 - t * .9 + q.z);
  q.y += .17 * sin(q.x * 4.3 - t * 1.9);
  q.xy += .07 * vec2(sin(q.y * 9. + t * 2.1), sin(q.x * 8. + t * 2.6));
  float g = .22 * sin(t * .7);
  q.xy = mat2(cos(g), sin(g), -sin(g), cos(g)) * q.xy;
  vec2 c = o.xy * uMedio * 2. * (1. + fondo / ${CAMARA}.) + vec2(sin(uT * .23), .6 * sin(uT * .31 + 1.)) * R * .28;
  return vec3(c + q.xy * R, q.z * R * .9 - fondo);
}

void main() {
  vec3 P = iPos.xyz, V = iVel.xyz;
  float susto = iPos.w, posado = iVel.w, id = aBola.w;

  // Cada pájaro cambia de orden en su turno: el cambio recorre la bandada como una ola.
  float turno = mix(aAzar.x, aBola.x * .5 + .5, .5) * .96 + .02;
  int k = uMezcla > turno ? 1 : 0;
  int forma = k == 1 ? uForma.y : uForma.x;
  vec4 o = uOrden[k];
  float fondo = k == 1 ? uFondo.y : uFondo.x;

  float K = 2.6, C = 2.1, aire = 1.;
  bool percha = false;
  vec3 lejos = vec3(aBola.x * uMedio.x * 2.6, (uMedio.y * 1.35 + 160. + abs(aBola.y) * 260.) * (aAzar.y > .4 ? 1. : -1.), -300. + aBola.z * 200.);
  vec3 meta = aAzar.w < o.w ? nube(o, fondo) : lejos;

  if (forma == 0 && uNCables > 0.) {
    float c = mod(id, uNCables), j = floor(id / uNCables);
    if (j < uPorCable) {
      float u = fract(j * .61803 + c * .37 + .11);
      u = .5 + (u + .03 * sin(u * 17. + c * 2.4) - .5) * 1.02;
      vec3 w = uCable[int(c)];
      meta = vec3((u * 2. - 1.) * uMedio.x, mix(w.x, w.y, u) - w.z * 4. * u * (1. - u), 0.);
      percha = true; K = 15.; C = 6.6; aire = .25;
      vec2 d = meta.xy - uCursor.xy;
      if (uCursor.z > .5 && dot(d, d) < 8100.) susto = 1.;
      if (susto > .02) {
        percha = false; K = 5.; C = 2.4; aire = 1.6;
        meta += vec3(aBola.x * 260. + sin(uT * 1.7 + aAzar.x * 6.) * 70., 70. + aAzar.y * 210. + cos(uT * 1.9 + aAzar.z * 6.) * 40., aBola.z * 200.);
      }
    }
  } else if (forma == 2) {
    meta = vec3(aNombre * uAnchoNombre + o.xy * uMedio * 2., aBola.z * 26.);
    meta.xy += 1.6 * vec2(sin(uT * 1.3 + aAzar.x * 40.), cos(uT * 1.6 + aAzar.y * 40.));
    K = 20.; C = 7.6; aire = .12;
  } else if (forma == 3) {
    vec2 d = normalize(P.xy * vec2(1., 1.5) + (aAzar.xy - .5) * 60. + .001);
    meta = vec3(d * uMedio.x * (1.5 + aAzar.z), 260. + aAzar.y * 520.);
    K = 2.2; C = .8;
  }

  // Si está fuera de la ventana y va a esconderse o a esperar a la izquierda, no la cruza: aparece allí.
  bool espera = aAzar.w >= o.w || o.x < -.6;
  vec2 borde = uMedio * 1.12 + 40.;
  float ep = ${CAMARA}. / (${CAMARA}. - P.z), em = ${CAMARA}. / (${CAMARA}. - meta.z);
  if (any(greaterThan(abs(P.xy * ep), borde)) && any(greaterThan(abs(meta.xy * em), borde)) && forma == 1 && espera) { P = meta; V = vec3(aBola.x * 60., aBola.y * 60., 0.); }

  susto = max(0., susto - uDt * (.24 + aAzar.z * .2));
  vec3 a = meta - P;
  float lejania = length(a);
  a *= min(1., 700. / max(lejania, 1.));

  vec3 s = P * .0062 + aAzar.xyz * 2.;
  vec3 soplo = vec3(sin(s.y * 2.1 + uT * 1.1) + sin(s.z * 3. - uT * .8), sin(s.x * 2.3 - uT * 1.2) + cos(s.z * 2.6 + uT), sin(s.x * 1.7 + uT * .9)) * 85.;

  if (percha && (posado > .5 || lejania < 5.)) {
    P = meta; V = vec3(0.); posado = min(1., posado + uDt * 7.);
  } else {
    if (posado > .5) V = vec3((aAzar.y - .5) * 320., 150. + aAzar.z * 260., (aAzar.x - .5) * 200.);
    posado = max(0., posado - uDt * 7.);
    V += (a * K * (.75 + .5 * aAzar.z) - V * C + soplo * aire) * uDt;
    vec2 d = P.xy - uCursor.xy;
    if (uCursor.z > .5) V.xy += normalize(d + .01) * exp(-dot(d, d) / 9000.) * 3400. * uDt;
    float v = length(V);
    V *= min(1., 1500. / max(v, 1.));
    P += V * uDt;
    P.y += uSalto * .22;
    P.z = min(P.z, ${CAMARA - 130}.);
  }
  oPos = vec4(P, susto); oVel = vec4(V, posado);
}`;

const DIBUJO = `#version 300 es
precision highp float;
layout(location=0) in vec4 iPos;
layout(location=1) in vec4 iVel;
layout(location=2) in vec4 aBola;
layout(location=3) in vec4 aAzar;
layout(location=5) in vec4 aPunto; // xyz, tipo (0 vuela, 1 posado)
uniform float uT, uTam, uTamPosado;
uniform vec2 uMedio;
out float vNiebla;
void main() {
  float posado = iVel.w;
  vec3 p = aPunto.xyz, g;
  float variedad = .8 + aAzar.z * .45;
  if (aPunto.w > .5) {
    // Posado: se gira de vez en cuando y mueve un poco la cola.
    float lado = sin(aAzar.x * 90. + floor(uT * .22 + aAzar.y * 9.) * 2.4) > 0. ? 1. : -1.;
    p.y += min(0., p.x + .2) * .14 * sin(uT * 2.2 + aAzar.x * 30.);
    p.x *= lado;
    g = p * uTamPosado * variedad * posado;
  } else {
    vec3 f = normalize(iVel.xyz + vec3(46., 6., 0.) + .001);
    vec3 d = normalize(cross(vec3(0., .72, .69), f));
    vec3 u = cross(f, d);
    // Ratos de aleteo y ratos de planeo.
    float brio = .35 + .65 * smoothstep(-.4, .5, sin(uT * .9 + aAzar.x * 30.));
    float ala = sin(uT * (15. + aAzar.y * 7.) + aAzar.x * 40.) * brio;
    float z = abs(p.z);
    p.y += ala * (z * .75 + z * z * .35) + z * .12;
    p.z *= 1. - .22 * abs(ala);
    g = (f * p.x + u * p.y + d * p.z) * uTam * variedad * (1. - posado);
  }
  vec3 w = iPos.xyz + g;
  float e = ${CAMARA}. / (${CAMARA}. - w.z);
  vNiebla = 1. - .62 * smoothstep(0., 1300., -iPos.z);
  gl_Position = vec4(w.xy * e / uMedio, 0., 1.);
}`;

const COLOR = `#version 300 es
precision mediump float;
in float vNiebla; uniform vec3 uTinta; out vec4 c;
void main() { c = vec4(uTinta * vNiebla, vNiebla); }`;

/** Silueta posada (de perfil, patas en el 0,0) y silueta en vuelo (morro hacia +x, alas en ±z). */
function geometria() {
  const v: number[] = [];
  const tri = (t: number, ...p: number[][]) => p.forEach((q) => v.push(q[0], q[1], q[2] ?? 0, t));
  const lomo = [[0.64, 0.8], [0.44, 0.93], [0.28, 0.97], [0.12, 0.86], [-0.12, 0.62], [-0.36, 0.34], [-0.62, 0.05], [-0.84, -0.18]];
  const pecho = [[0.64, 0.8], [0.44, 0.76], [0.42, 0.62], [0.34, 0.36], [0.1, 0.15], [-0.24, 0.1], [-0.62, -0.1], [-0.84, -0.18]];
  for (let i = 0; i < 7; i++) { tri(1, lomo[i], pecho[i], lomo[i + 1]); tri(1, pecho[i], pecho[i + 1], lomo[i + 1]); }
  tri(1, [0.02, 0.2], [0.06, 0.2], [0.05, -0.02]); tri(1, [0.12, 0.2], [0.16, 0.2], [0.15, -0.02]);
  tri(0, [0.56, 0.02, 0], [0.1, 0.02, 0.12], [0.1, 0.02, -0.12]);
  tri(0, [0.1, 0.02, 0.12], [-0.62, 0, 0.1], [0.1, 0.02, -0.12]); tri(0, [-0.62, 0, 0.1], [-0.62, 0, -0.1], [0.1, 0.02, -0.12]);
  tri(0, [0.5, 0.02, 0], [0, 0.12, 0], [0, -0.1, 0]); tri(0, [0, 0.12, 0], [-0.5, 0, 0], [0, -0.1, 0]);
  for (const l of [1, -1]) {
    tri(0, [0.24, 0, 0.06 * l], [-0.2, 0, 0.06 * l], [0.2, 0, 0.48 * l]);
    tri(0, [-0.2, 0, 0.06 * l], [-0.12, 0, 0.5 * l], [0.2, 0, 0.48 * l]);
    tri(0, [0.2, 0, 0.48 * l], [-0.12, 0, 0.5 * l], [-0.16, 0, 1.05 * l]);
  }
  return new Float32Array(v);
}

/** Reparte los pájaros por la superficie de las letras. Devuelve puntos con el ancho entre -0,5 y 0,5. */
function letras(texto: string, n: number) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!;
  const fuente = '800 300px "Newsreader Variable", serif';
  x.font = fuente;
  x.letterSpacing = '10px';
  const an = Math.ceil(x.measureText(texto).width) + 40;
  c.width = an; c.height = 420;
  x.font = fuente; x.letterSpacing = '10px'; x.textBaseline = 'alphabetic';
  x.fillText(texto, 20, 320);
  const d = x.getImageData(0, 0, an, 420).data, dentro: number[] = [];
  let arriba = 420, abajo = 0;
  for (let j = 0; j < 420; j += 2) for (let i = 0; i < an; i += 2) if (d[(j * an + i) * 4 + 3] > 128) { dentro.push(i, j); arriba = Math.min(arriba, j); abajo = Math.max(abajo, j); }
  const total = dentro.length / 2, medio = (arriba + abajo) / 2, puntos: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const k = Math.floor(((i + Math.random()) / n) * total) % total;
    puntos.push([(dentro[k * 2] + Math.random() * 2) / an - 0.5, (medio - dentro[k * 2 + 1] - Math.random() * 2) / an]);
  }
  return puntos.sort((p, q) => p[0] - q[0]);
}

export class Bandada {
  #gl: WebGL2RenderingContext;
  #n: number;
  #vuelo: WebGLProgram;
  #dibujo: WebGLProgram;
  #u: Record<string, WebGLUniformLocation | null> = {};
  #sim: WebGLVertexArrayObject[] = [];
  #ver: WebGLVertexArrayObject[] = [];
  #tf: WebGLTransformFeedback[] = [];
  #turno = 0;
  #t = 0;
  #vertices: number;
  #medio = [1, 1];
  #cursor = { x: 9999, y: 9999, activo: 0 };
  #color = [0.13, 0.17, 0.21];
  #primero = true;

  constructor(private lienzo: HTMLCanvasElement, nombre: string) {
    const gl = lienzo.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Sin WebGL 2');
    this.#gl = gl;
    const movil = window.innerWidth < 768;
    const n = (this.#n = movil ? 4400 : 9000);

    this.#vuelo = this.#programa(VUELO, '#version 300 es\nprecision lowp float; out vec4 c; void main(){ c = vec4(0.); }', ['oPos', 'oVel']);
    this.#dibujo = this.#programa(DIBUJO, COLOR);

    const bola = new Float32Array(n * 4), azar = new Float32Array(n * 4), pos = new Float32Array(n * 4), vel = new Float32Array(n * 4);
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < n; i++) {
      const z = Math.random() * 2 - 1, g = Math.random() * Math.PI * 2, r = Math.random() ** 0.55, s = Math.sqrt(1 - z * z);
      bola.set([r * s * Math.cos(g), r * s * Math.sin(g), r * z, i], i * 4);
      azar.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
      // Entran por la izquierda, desde abajo, en varias tandas.
      pos.set([-W * (0.7 + Math.random() * 1.1), -H * (0.35 + Math.random() * 0.8), -300 + Math.random() * 400, 0], i * 4);
      vel.set([260 + Math.random() * 260, 80 + Math.random() * 160, 0, 0], i * 4);
    }
    // El pájaro que está a la izquierda en la nube va a la izquierda del nombre: así no se cruzan todos.
    const orden = Array.from({ length: n }, (_, i) => i).sort((a, b) => bola[a * 4] - bola[b * 4]);
    const puntos = letras(nombre, n), nombres = new Float32Array(n * 2);
    orden.forEach((i, k) => nombres.set(puntos[k], i * 2));

    const forma = geometria();
    this.#vertices = forma.length / 4;
    const crear = (datos: Float32Array, uso: number = gl.STATIC_DRAW) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, datos, uso); return b; };
    const bBola = crear(bola), bAzar = crear(azar), bNombre = crear(nombres), bForma = crear(forma);
    const bPos = [crear(pos, gl.DYNAMIC_COPY), crear(pos, gl.DYNAMIC_COPY)], bVel = [crear(vel, gl.DYNAMIC_COPY), crear(vel, gl.DYNAMIC_COPY)];
    const poner = (l: number, b: WebGLBuffer, t: number, div: number) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, t, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(l, div); };
    for (const i of [0, 1]) {
      const s = gl.createVertexArray()!; gl.bindVertexArray(s);
      poner(0, bPos[i], 4, 0); poner(1, bVel[i], 4, 0); poner(2, bBola, 4, 0); poner(3, bAzar, 4, 0); poner(4, bNombre, 2, 0);
      const v = gl.createVertexArray()!; gl.bindVertexArray(v);
      poner(0, bPos[i], 4, 1); poner(1, bVel[i], 4, 1); poner(2, bBola, 4, 1); poner(3, bAzar, 4, 1); poner(5, bForma, 4, 0);
      gl.bindVertexArray(null);
      const f = gl.createTransformFeedback()!; gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, f);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, bPos[1 - i]); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, bVel[1 - i]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      this.#sim.push(s); this.#ver.push(v); this.#tf.push(f);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    this.#medir();
    window.addEventListener('resize', () => this.#medir());
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.#cursor = { x: e.clientX, y: e.clientY, activo: 1 }; }, { passive: true });
    window.addEventListener('pointerdown', (e) => { this.#cursor = { x: e.clientX, y: e.clientY, activo: 1 }; if (e.pointerType !== 'mouse') setTimeout(() => { this.#cursor.activo = 0; }, 250); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { this.#cursor.activo = 0; });
  }

  #programa(v: string, f: string, salidas?: string[]) {
    const gl = this.#gl, p = gl.createProgram()!;
    for (const [t, c] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(t)!; gl.shaderSource(s, c); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(p, s);
    }
    if (salidas) gl.transformFeedbackVaryings(p, salidas, gl.SEPARATE_ATTRIBS);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'programa');
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i)!; this.#u[`${salidas ? 's' : 'd'}.${name.replace('[0]', '')}`] = gl.getUniformLocation(p, name); }
    return p;
  }

  #medir() {
    const W = this.lienzo.clientWidth, H = this.lienzo.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
    this.#medio = [W / 2, H / 2];
    this.lienzo.width = Math.round(W * d); this.lienzo.height = Math.round(H * d);
    this.#gl.viewport(0, 0, this.lienzo.width, this.lienzo.height);
  }

  tinta(a: string, b: string, m: number) {
    const p = TINTAS[a] ?? TINTAS.dia, q = TINTAS[b] ?? TINTAS.dia;
    this.#color = p.map((v, i) => (v + (q[i] - v) * m) / 255);
  }

  fotograma(c: Cuadro) {
    // Sin movimiento: solo los posados, ya en su sitio, y siempre pegados a su cable.
    if (quieto.matches) {
      const q = { ...c, a: { ...c.a, cuantos: 0 }, b: { ...c.b, cuantos: 0 } };
      for (const o of [q.a, q.b]) if (o.forma !== 'posada') o.forma = 'nube';
      for (let i = this.#primero || Math.abs(c.salto) > 0 ? 90 : 1; i > 0; i--) this.#paso({ ...q, dt: 1 / 30, salto: 0 }, false);
      this.#primero = false;
    } else {
      this.#t += c.dt;
      this.#paso(c, true);
    }
    this.#pintar();
  }

  #paso(c: Cuadro, cursor: boolean) {
    const gl = this.#gl, u = this.#u, [mx, my] = this.#medio;
    gl.useProgram(this.#vuelo);
    gl.uniform1f(u['s.uT'], this.#t); gl.uniform1f(u['s.uDt'], c.dt); gl.uniform1f(u['s.uMezcla'], c.mezcla); gl.uniform1f(u['s.uSalto'], c.salto);
    gl.uniform2f(u['s.uMedio'], mx, my); gl.uniform2i(u['s.uForma'], FORMAS[c.a.forma], FORMAS[c.b.forma]); gl.uniform2f(u['s.uFondo'], c.a.fondo, c.b.fondo);
    const estrecha = mx < 384 ? 1.7 : 1; // en vertical la nube necesita ocupar más ancho
    gl.uniform4fv(u['s.uOrden'], [c.a, c.b].flatMap((o) => [o.x, o.y, o.radio * estrecha, o.cuantos]));
    const cables = c.cables.slice(0, MAX_CABLES);
    gl.uniform1f(u['s.uNCables'], cables.length); gl.uniform1f(u['s.uPorCable'], Math.round(mx / (mx < 384 ? 15 : 24)));
    if (cables.length) gl.uniform3fv(u['s.uCable'], cables.flat());
    gl.uniform1f(u['s.uAnchoNombre'], Math.min(mx * 1.62, my * 3.4));
    gl.uniform4f(u['s.uCursor'], this.#cursor.x - mx, my - this.#cursor.y, cursor ? this.#cursor.activo : 0, 0);
    gl.bindVertexArray(this.#sim[this.#turno]);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.#tf[this.#turno]);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, this.#n); gl.endTransformFeedback();
    gl.disable(gl.RASTERIZER_DISCARD);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    this.#turno = 1 - this.#turno;
  }

  #pintar() {
    const gl = this.#gl, u = this.#u, [mx, my] = this.#medio, chica = mx < 384;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.#dibujo);
    gl.uniform1f(u['d.uT'], this.#t); gl.uniform1f(u['d.uTam'], chica ? 2.9 : 5.4); gl.uniform1f(u['d.uTamPosado'], chica ? 11 : 15);
    gl.uniform2f(u['d.uMedio'], mx, my); gl.uniform3f(u['d.uTinta'], this.#color[0], this.#color[1], this.#color[2]);
    gl.bindVertexArray(this.#ver[this.#turno]);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.#vertices, this.#n);
    gl.bindVertexArray(null);
  }
}
