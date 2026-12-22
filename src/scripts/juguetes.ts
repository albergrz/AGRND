/** Las tres miniaturas de «¿Qué puedo hacer por ti?». Cada una enseña su servicio jugando. */
import { gsap } from './nucleo';
import { definir, Pieza, type Condiciones } from './pieza';

const VERDES = ['--verde', '--menta', '--lima'];
const caja = (clase: string, css: string, texto = '') => { const s = document.createElement('span'); s.className = clase; s.style.cssText = css; s.textContent = texto; return s; };

/** Confeti de bolitas desde el centro. */
function estallar(donde: HTMLElement, n = 26, radio = 170) {
  for (let i = 0; i < n; i++) {
    const t = 6 + Math.random() * 16, a = (i / n) * Math.PI * 2 + Math.random() * 0.4, d = radio * (0.45 + Math.random() * 0.75);
    const b = caja('', `position:absolute;left:50%;top:50%;width:${t}px;height:${t}px;margin:${-t / 2}px;border-radius:50%;background:var(${i % 4 ? VERDES[i % 3] : '--tinta'})`);
    donde.append(b);
    gsap.fromTo(b, { x: 0, y: 0, scale: 0.2 }, { x: Math.cos(a) * d * 1.5, y: Math.sin(a) * d * 0.7, scale: 1, duration: 0.9, ease: 'expo.out' });
    gsap.to(b, { scale: 0, duration: 0.4, delay: 0.5 + Math.random() * 0.3, onComplete: () => b.remove() });
  }
}

class Juguete extends Pieza {
  montar({ quieto }: Condiciones) {
    const boton = this.$<HTMLButtonElement>('.toca'), escena = this.$('.escena');
    const juego = { marca, cuentas, bot }[this.dataset.juego as 'marca']!(escena, quieto);
    boton.addEventListener('click', juego);
    return () => { boton.removeEventListener('click', juego); gsap.killTweensOf(escena.querySelectorAll('*')); escena.replaceChildren(); };
  }
}

/** Cada toque, otra marca: cambian el nombre, la letra, la forma y el color a la vez. */
function marca(escena: HTMLElement, quieto: boolean) {
  const M = [
    { n: 'miga', w: 700, s: 125, e: -0.05, r: '50%', g: 0, c: '--verde', f: 1 },
    { n: 'FARO', w: 640, s: 75, e: 0.02, r: '50% 50% 0 0', g: 0, c: '--menta', f: 1.35 },
    { n: 'Tilo', w: 480, s: 110, e: -0.02, r: '0 70% 0 70%', g: 0, c: '--lima', f: 1.15 },
    { n: 'RUIDO', w: 700, s: 125, e: -0.07, r: '14%', g: 45, c: '--verde', f: 0.9 },
    { n: 'oca', w: 560, s: 125, e: -0.06, r: '50% 50% 50% 0', g: 0, c: '--menta', f: 1.3 },
  ];
  const fila = caja('', 'display:flex;align-items:center;gap:.28em;font-size:clamp(2.4rem,5vw,5rem);line-height:1');
  const forma = caja('', 'display:block;width:.82em;height:.82em;background:var(--tinta)'), nombre = caja('', 'display:block');
  fila.append(forma, nombre); escena.append(fila);
  let i = 0;
  const poner = () => {
    const m = M[i];
    nombre.textContent = m.n;
    nombre.style.cssText = `display:block;font-weight:${m.w};font-stretch:${m.s}%;letter-spacing:${m.e}em;font-size:${m.f}em`;
    gsap.to(forma, { borderRadius: m.r, rotate: m.g, duration: quieto ? 0 : 0.6, ease: 'back.out(2)' });
    gsap.to(escena, { backgroundColor: getComputedStyle(document.documentElement).getPropertyValue(m.c).trim(), duration: quieto ? 0 : 0.4, ease: 'none' });
    if (!quieto) gsap.fromTo(nombre, { scale: 0.4, transformOrigin: '0 80%' }, { scale: 1, duration: 0.9, ease: 'elastic.out(1,.5)', overwrite: true });
  };
  poner();
  return () => { i = (i + 1) % M.length; poner(); };
}

/** Una caja: cada toque cobra algo, el total crece y, al quinto, cuadra. */
function cuentas(escena: HTMLElement, quieto: boolean) {
  const COBROS: [string, number][] = [['Café', 3], ['Corte', 14], ['Ramo', 25], ['Cena', 48], ['Arreglo', 9]];
  const num = caja('', 'position:relative;font-weight:700;font-stretch:125%;font-size:clamp(2.2rem,4.4vw,4.4rem);line-height:1;letter-spacing:-.045em;font-variant-numeric:tabular-nums', '0 €');
  escena.append(num);
  const est = { v: 0 };
  const escribir = () => { num.textContent = `${Math.round(est.v)} €`; };
  let i = 0, suma = 0;
  return () => {
    if (i === COBROS.length) { i = 0; suma = 0; est.v = 0; }
    const [que, cuanto] = COBROS[i++], ultimo = i === COBROS.length;
    suma += cuanto;
    if (quieto) { est.v = suma; escribir(); return; }
    const nota = caja('', 'position:absolute;left:0;right:0;bottom:10%;width:max-content;margin-inline:auto;padding:.35em 1em .4em;border-radius:.8em;background:var(--verde);font-weight:600;white-space:nowrap', `${que}, ${cuanto} €`);
    escena.append(nota);
    gsap.timeline()
      .fromTo(nota, { scale: 0.2, y: 24 }, { scale: 1, y: 0, duration: 0.45, ease: 'back.out(2)' })
      .to(nota, { y: -escena.clientHeight * 0.32, scale: 0.2, opacity: 0, duration: 0.3, ease: 'power3.in', onComplete: () => nota.remove() }, '+=.12');
    gsap.to(est, { v: suma, duration: 0.6, delay: 0.75, overwrite: true, onUpdate: escribir });
    gsap.to(num, { scale: 1 + i * 0.08, duration: 0.9, delay: 0.75, ease: 'elastic.out(1,.5)', overwrite: true, onComplete: () => { if (ultimo && i === COBROS.length) estallar(escena, 34, 230); } });
  };
}

/** Un chat: cada toque, otra pregunta y su respuesta. */
function bot(escena: HTMLElement, quieto: boolean) {
  const CHARLA = [
    ['¿Abrís el sábado?', 'Sí, de 10 a 14. ¿Te guardo sitio?'],
    ['Avísame si se acaba el café', 'Hecho. Quedan dos sacos.'],
    ['¿Cómo ha ido hoy?', '31 pedidos y uno por revisar.'],
    ['Contesta tú a los correos', 'Tres listos. Míralos y los mando.'],
  ];
  const charla = caja('', 'display:grid;gap:.6rem;width:min(100%,29rem);padding:0 1rem;font-weight:560;font-size:clamp(1rem,1.55vw,1.6rem);line-height:1.25');
  escena.append(charla);
  const globo = (texto: string, mio: boolean) => caja('', `justify-self:${mio ? 'end' : 'start'};padding:.6em 1em .66em;border-radius:1.15em;border-bottom-${mio ? 'right' : 'left'}-radius:.3em;transform-origin:${mio ? '100%' : '0'} 100%;background:var(${mio ? '--tinta' : '--verde'});color:var(${mio ? '--blanco' : '--tinta'})`, texto);
  let i = 0, tl: gsap.core.Timeline | undefined;
  const hablar = (entrada: boolean) => {
    tl?.kill();
    const [p, r] = CHARLA[i], pregunta = globo(p, true), respuesta = globo(r, false);
    i = (i + 1) % CHARLA.length;
    charla.replaceChildren(pregunta, respuesta);
    if (quieto || entrada) return;
    // Mientras piensa, la burbuja es tres puntos; luego crece hasta la respuesta.
    respuesta.textContent = '· · ·';
    tl = gsap.timeline()
      .fromTo(pregunta, { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(1.8)' })
      .fromTo(respuesta, { scale: 0 }, { scale: 1, duration: 0.45, ease: 'back.out(1.8)' }, 0.45)
      .call(() => { respuesta.textContent = r; }, undefined, 1.25)
      .fromTo(respuesta, { scale: 0.45 }, { scale: 1, duration: 0.8, ease: 'elastic.out(1,.6)' }, 1.25);
  };
  hablar(true);
  return () => hablar(false);
}

definir('p-juguete', Juguete);
