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
    const juego = { marca, salida, globo }[this.dataset.juego as 'marca']!(escena, quieto);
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

/** Cuenta atrás y, al llegar a cero, la página se abre. */
function salida(escena: HTMLElement, quieto: boolean) {
  const grande = 'position:relative;font-weight:700;font-stretch:125%;font-size:clamp(3rem,6.4vw,6.4rem);line-height:1;letter-spacing:-.05em';
  const ola = caja('', 'position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px;border-radius:50%;background:var(--verde);transform:scale(0)');
  const n = caja('', grande, '3');
  escena.append(ola, n);
  let tl: gsap.core.Timeline | undefined;
  return () => {
    if (tl?.isActive()) return;
    if (quieto) { n.textContent = n.textContent === '3' ? '¡Ya!' : '3'; return; }
    tl = gsap.timeline();
    for (const c of ['3', '2', '1']) tl.call(() => { n.textContent = c; }).fromTo(n, { scale: 0.3, opacity: 1 }, { scale: 1.25, duration: 0.5, ease: 'back.out(2)' }).to(n, { opacity: 0, scale: 1.7, duration: 0.16, ease: 'none' });
    tl.call(() => { n.textContent = '¡Ya!'; estallar(escena, 34, 240); })
      .fromTo(ola, { scale: 0 }, { scale: 130, duration: 0.9, ease: 'expo.out' })
      .fromTo(n, { scale: 0.2, opacity: 1 }, { scale: 1.1, duration: 0.9, ease: 'elastic.out(1,.45)' }, '<')
      .to(ola, { scale: 0, duration: 0.6, ease: 'expo.in' }, '+=1')
      .to(n, { scale: 0, duration: 0.3 }, '<.2').call(() => { n.textContent = '3'; }).to(n, { scale: 1, duration: 0.6, ease: 'back.out(2)' });
  };
}

/** Un globo: cada toque lo infla y el décimo lo revienta. */
function globo(escena: HTMLElement, quieto: boolean) {
  const TOPE = 10;
  let n = 0;
  const bola = caja('', 'position:absolute;left:50%;top:50%;width:3.6rem;height:3.6rem;margin:-1.8rem;border-radius:50%;background:var(--verde)');
  const num = caja('', 'position:relative;font-weight:700;font-stretch:125%;font-size:1.6rem;letter-spacing:-.03em', '+');
  escena.append(bola, num);
  return () => {
    n++;
    if (n < TOPE) {
      num.textContent = String(n);
      gsap.to(bola, { scale: 1 + n * 0.3, duration: quieto ? 0 : 0.8, ease: 'elastic.out(1.2,.4)', overwrite: true });
      if (!quieto) gsap.fromTo(num, { scale: 1.5 }, { scale: 1 + n * 0.09, duration: 0.6, ease: 'back.out(2)', overwrite: true });
      return;
    }
    n = 0;
    num.textContent = '¡Pum!';
    if (quieto) { gsap.set(bola, { scale: 1 }); return; }
    estallar(escena, 40, 220);
    gsap.killTweensOf(bola);
    gsap.timeline().set(bola, { scale: 0 }).to(bola, { scale: 1, duration: 0.8, ease: 'elastic.out(1,.5)', delay: 0.9 }).call(() => { if (n === 0) num.textContent = '+'; });
    gsap.fromTo(num, { scale: 0.4 }, { scale: 2.2, duration: 0.7, ease: 'elastic.out(1,.4)', overwrite: true });
    gsap.to(num, { scale: 1, delay: 0.95, duration: 0.3 });
  };
}

definir('p-juguete', Juguete);
