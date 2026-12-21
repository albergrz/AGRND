/**
 * Lee las marcas repartidas por la página (<Marca>) y, según el scroll, decide
 * qué hace la bandada, qué hora es en el cielo y cómo se balancean los cables.
 */
import { gsap, lenis, limitar, quieto, ScrollTrigger, suave } from './nucleo';
import type { Bandada, Forma, Orden } from './bandada';

interface Hito { inicio: number; tramo: number }
type HitoAve = Hito & Orden & { grupo: string };
type HitoCielo = Hito & { hora: string };
interface Cable { el: SVGSVGElement; trazo: SVGPathElement; grupo: string; comba: number; caida: number; extra: number; vel: number; dibujado: number }

let aves: HitoAve[] = [];
let cielos: HitoCielo[] = [];
let cables: Cable[] = [];
let bandada: Bandada | undefined;
let anterior = 0;
let mezclaAntes = 0;

const num = (v: string | undefined, d: number) => (v === undefined || v === '' ? d : Number(v));

function leer() {
  const alto = window.innerHeight, y0 = window.scrollY;
  const hito = (el: HTMLElement): Hito => ({
    inicio: el.getBoundingClientRect().top + y0 - num(el.dataset.linea, 0) * alto,
    tramo: Math.max(1, (num(el.dataset.tramo, 40) / 100) * alto),
  });
  const marcas = [...document.querySelectorAll<HTMLElement>('[data-marca]')];
  aves = marcas.filter((m) => m.dataset.ave).map((m) => ({
    ...hito(m),
    forma: m.dataset.ave as Forma,
    x: num(m.dataset.x, 50) / 100 - 0.5,
    y: 0.5 - num(m.dataset.y, 50) / 100,
    radio: num(m.dataset.radio, 20) / 100,
    cuantos: num(m.dataset.cuantos, 1),
    fondo: num(m.dataset.fondo, 0),
    grupo: m.dataset.grupo ?? '',
  })).sort((a, b) => a.inicio - b.inicio);
  cielos = marcas.filter((m) => m.dataset.cielo).map((m) => ({ ...hito(m), hora: m.dataset.cielo! })).sort((a, b) => a.inicio - b.inicio);
}

function leerCables() {
  cables = [...document.querySelectorAll<SVGSVGElement>('[data-cable]')].map((el) => ({
    el, trazo: el.querySelector('path')!, grupo: el.dataset.cable!, comba: num(el.dataset.comba, 24), caida: num(el.dataset.caida, 0), extra: 0, vel: 0, dibujado: NaN,
  }));
}

function donde<T extends Hito>(lista: T[], s: number): [T, T, number] | null {
  if (!lista.length) return null;
  let i = 0;
  while (i < lista.length - 1 && s >= lista[i + 1].inicio) i++;
  const b = lista[i], a = lista[Math.max(0, i - 1)];
  return [a, b, i === 0 ? 1 : limitar((s - b.inicio) / b.tramo)];
}

function pintarCielo(s: number) {
  const d = donde(cielos, s);
  if (!d) return;
  const [a, b, m] = d;
  for (const capa of document.querySelectorAll<HTMLElement>('#cielo [data-hora]')) {
    const h = capa.dataset.hora;
    // La capa de llegada se funde encima de la de salida, que sigue opaca debajo.
    const o = h === b.hora ? (a.hora === b.hora ? 1 : m) : h === a.hora ? 1 : 0;
    const z = h === b.hora ? '1' : '0';
    if (capa.dataset.o !== String(o)) { capa.style.opacity = String(o); capa.dataset.o = String(o); }
    if (capa.style.zIndex !== z) capa.style.zIndex = z;
  }
  const noche = m > 0.5 ? b.hora === 'noche' : a.hora === 'noche';
  document.documentElement.classList.toggle('de-noche', noche);
  bandada?.tinta(a.hora, b.hora, m);
}

function moverCables(grupo: string, dt: number, empujon: number) {
  const alto = window.innerHeight, activos: [number, number, number][] = [];
  for (const c of cables) {
    const r = c.el.getBoundingClientRect();
    const cerca = r.bottom > -200 && r.top < alto + 200;
    if (cerca && !quieto.matches) {
      c.vel += (-90 * c.extra - 3.2 * c.vel + empujon * (0.8 + 0.4 * Math.sin(c.comba))) * dt;
      c.extra = limitar(c.extra + c.vel * dt, -26, 26);
    }
    const comba = c.comba + c.extra;
    if (cerca && Math.abs(comba - (c.dibujado || 0)) > 0.02) {
      c.trazo.setAttribute('d', `M0 0Q50 ${(comba * 2 + c.caida / 2).toFixed(2)} 100 ${c.caida}`);
      c.dibujado = comba;
    }
    if (c.grupo === grupo) activos.push([alto / 2 - r.top, alto / 2 - r.top - c.caida, comba]);
  }
  return activos;
}

function fotograma(_t: number, delta: number) {
  const s = lenis.animatedScroll || window.scrollY;
  const dt = Math.min(delta / 1000, 1 / 30);
  const salto = s - anterior;
  anterior = s;
  // La cabecera se aparta al bajar y vuelve al subir.
  if (Math.abs(salto) > 1.5) document.documentElement.classList.toggle('recogida', salto > 0 && s > window.innerHeight * 0.4);
  pintarCielo(s);
  const d = donde(aves, s);
  const [a, b, m] = d ?? [undefined, undefined, 1];
  const grupo = b?.forma === 'posada' ? b.grupo : a?.forma === 'posada' ? a.grupo : '';
  // Al despegar o posarse, y con los tirones de scroll, los cables se balancean.
  const activos = moverCables(grupo, dt, limitar(salto, -60, 60) * 18 - (m - mezclaAntes) * 5200);
  mezclaAntes = m;
  if (bandada && a && b) bandada.fotograma({ a, b, mezcla: m, cables: activos, salto: Math.abs(salto) > 900 ? 0 : salto, dt });
}

/** Enlaces a una parte de esta misma página: se va volando, sin salto seco. */
function irA(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href*="#"]');
  if (!a || a.target || a.origin !== location.origin || a.pathname !== location.pathname) return;
  const meta = document.getElementById(decodeURIComponent(a.hash.slice(1)));
  if (!meta) return;
  e.preventDefault();
  e.stopImmediatePropagation(); // que Astro no lo trate como un cambio de página
  history.replaceState(history.state, '', a.hash);
  const pantallas = Math.abs(meta.getBoundingClientRect().top) / window.innerHeight;
  lenis.scrollTo(meta, {
    duration: limitar(pantallas * 0.24, 1.1, 2.9), easing: suave, immediate: quieto.matches, force: true,
    onComplete: () => { meta.setAttribute('tabindex', '-1'); meta.focus({ preventScroll: true }); },
  });
}

export function conectarBandada(b: Bandada) { bandada = b; }

export function iniciarDirector() {
  const preparar = () => { leerCables(); leer(); anterior = window.scrollY; };
  ScrollTrigger.addEventListener('refresh', leer);
  document.addEventListener('astro:page-load', () => { preparar(); requestAnimationFrame(() => ScrollTrigger.refresh()); });
  document.addEventListener('astro:before-preparation', () => lenis.stop());
  // Astro cambia los atributos de <html> con cada página: hay que llevarse las clases.
  document.addEventListener('astro:before-swap', (e) => {
    const nueva = (e as Event & { newDocument: Document }).newDocument.documentElement;
    for (const c of ['js', 'lenis', 'lenis-smooth']) if (document.documentElement.classList.contains(c)) nueva.classList.add(c);
  });
  document.addEventListener('astro:after-swap', () => { lenis.start(); lenis.resize(); lenis.scrollTo(window.scrollY, { immediate: true, force: true }); });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  document.addEventListener('click', irA, { capture: true });
  gsap.ticker.add(fotograma);
}
