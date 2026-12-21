/**
 * Las letras crecen cerca del ratón y las vecinas se apartan para hacerles sitio.
 * Se activa con data-lupa="fuerza" en un elemento que contenga letras (.l).
 */
import { gsap, quieto } from './nucleo';

interface Letra { el: HTMLElement; x: number; ancho: number; s: number }

export function iniciarLupa() {
  if (!window.matchMedia('(hover: hover)').matches) return;
  let zona: HTMLElement | null = null, letras: Letra[] = [], raton = 0, dentro = false, fuerza = 0, alcance = 1, izquierda = 0;

  const pintar = () => {
    let quedan = false;
    for (const l of letras) {
      const d = (raton - l.x) / alcance, meta = dentro ? 1 + fuerza * Math.exp(-d * d) : 1;
      l.s += (meta - l.s) * 0.16;
      if (Math.abs(l.s - 1) > 0.002) quedan = true;
    }
    // Lo que crece cada letra empuja a las demás; el conjunto se queda centrado en el ratón.
    const extra = letras.map((l) => l.ancho * (l.s - 1));
    const total = extra.reduce((a, b) => a + b, 0);
    const ancla = letras.length ? Math.min(1, Math.max(0, (raton - izquierda) / (letras.at(-1)!.x + letras.at(-1)!.ancho / 2 - izquierda))) : 0;
    let x = -total * ancla;
    letras.forEach((l, i) => {
      l.el.style.transform = quedan ? `translateX(${(x + extra[i] / 2).toFixed(2)}px) scale(${l.s.toFixed(4)})` : '';
      x += extra[i];
    });
    if (!quedan && !dentro) { gsap.ticker.remove(pintar); letras = []; zona = null; }
  };

  document.addEventListener('pointerover', (e) => {
    if (quieto.matches || e.pointerType !== 'mouse') return;
    const z = (e.target as Element).closest<HTMLElement>('[data-lupa]');
    if (!z) { dentro = false; return; }
    raton = e.clientX; dentro = true;
    if (z === zona || z.dataset.ocupada) return;
    for (const l of letras) l.el.style.transform = '';
    zona = z; fuerza = Number(z.dataset.lupa) || 0.3;
    letras = [...z.querySelectorAll<HTMLElement>('.l')].map((el) => { const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2, ancho: r.width, s: 1 }; });
    if (!letras.length) { zona = null; return; }
    izquierda = letras[0].x - letras[0].ancho / 2;
    alcance = Math.max(...letras.map((l) => l.ancho)) * 1.1;
    gsap.ticker.add(pintar);
  });
  document.addEventListener('pointermove', (e) => { raton = e.clientX; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { dentro = false; });
}
