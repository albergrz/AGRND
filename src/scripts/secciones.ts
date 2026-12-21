/** El movimiento de cada sección. Todas heredan de Pieza, que limpia al salir. */
import { gsap, limitar, ScrollTrigger, SplitText, suave, tramo } from './nucleo';
import { definir, Pieza, type Condiciones } from './pieza';

/** Carga el vídeo al acercarse y lo para cuando no se ve. */
function cuidarVideo(v: HTMLVideoElement, movil: boolean, quieto: boolean) {
  if (quieto) return () => {};
  const o = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) { v.pause(); return; }
    if (!v.src) {
      v.src = (movil && v.dataset.movil) || v.dataset.src!;
      v.addEventListener('playing', () => v.classList.add('viva'), { once: true });
    }
    v.play().catch(() => {});
  }, { rootMargin: '60% 0px' });
  o.observe(v);
  return () => { o.disconnect(); v.pause(); };
}

/** Portada: el titular entra palabra a palabra y se queda atrás al bajar. */
class Portada extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    const t = this.$('h1');
    const partes = SplitText.create(t, { type: 'words', mask: 'words', aria: 'auto' });
    gsap.set(t, { opacity: 1 });
    gsap.from(partes.words, { yPercent: 115, rotate: 3, duration: 1.5, stagger: 0.09, delay: 0.15 });
    gsap.fromTo('.entrada', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.4, delay: 0.7 });
    gsap.to('.letra', { yPercent: -38, opacity: 0, ease: 'none', scrollTrigger: { trigger: this, start: 'top top', end: () => `+=${window.innerHeight * 0.6}`, scrub: true } });
  }
}

/**
 * Un trabajo a pantalla completa. Se tiende un cable, el cable se abre como un ojo
 * hasta llenar la ventana y, después, la web se encoge hasta quedar colgada con su ficha.
 */
class Escena extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const ventana = this.$('.ventana'), video = this.$<HTMLVideoElement>('video'), ficha = this.$('.ficha'), hilo = this.$('.hilo'), dentro = this.$('.dentro');
    const parar = cuidarVideo(video, movil, quieto);
    // Decodifica la portada en un rato libre: si no, la primera vez que se ve da un tirón.
    const portada = this.$<HTMLImageElement>('img');
    const libre = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
    libre(() => portada.decode().catch(() => {}));
    if (quieto) return parar;
    const lineas = gsap.utils.toArray<HTMLElement>(ficha.children);
    let W = 0, H = 0, margen = 0, escala = 1, subida = 0, antes = -1;

    const medir = () => {
      W = ventana.offsetWidth; H = ventana.offsetHeight;
      margen = this.$('.regla').offsetLeft;
      const arriba = movil ? 72 : 84, abajo = ficha.offsetHeight + (movil ? 34 : 44);
      ficha.style.left = ficha.style.right = '';
      escala = Math.min((W - margen * 2) / W, (H - arriba - abajo) / H);
      subida = arriba - (H - H * escala) / 2;
      if (!movil) ficha.style.left = ficha.style.right = `${((W - W * escala) / 2).toFixed(1)}px`; // la ficha, a plomo con la web
      antes = -1;
    };

    const pintar = (p: number) => {
      if (p === antes) return;
      if (antes <= 0.05 && p > 0.05 && video.readyState) video.currentTime = 0; // que se abra por el principio
      antes = p;
      const abre = suave(tramo(p, 0.07, 0.42)), cierra = suave(tramo(p, 0.54, 0.84));
      hilo.style.transform = `scaleX(${suave(tramo(p, 0, 0.1))})`;
      hilo.style.opacity = abre > 0.02 ? '0' : '1';

      if (abre < 1) {
        const x = margen * (1 - abre), m = H / 2, h = m * abre ** 1.25 + 0.5, c = Math.sin(Math.PI * Math.min(1, abre * 1.04)) * H * 0.3;
        const n = (v: number) => v.toFixed(1);
        ventana.style.clipPath = `path("M${n(x)} ${n(m - h)}Q${n(W / 2)} ${n(m - h - c)} ${n(W - x)} ${n(m - h)}L${n(W - x)} ${n(m + h)}Q${n(W / 2)} ${n(m + h + c)} ${n(x)} ${n(m + h)}Z")`;
      } else ventana.style.clipPath = `inset(0 round ${((cierra * 12) / escala).toFixed(1)}px)`;
      ventana.style.visibility = abre > 0 ? 'visible' : 'hidden';
      ventana.style.transform = `translate3d(0,${(subida * cierra).toFixed(2)}px,0) scale(${(1 - (1 - escala) * cierra).toFixed(5)})`;
      dentro.style.transform = `scale(${(1.28 - 0.28 * abre).toFixed(4)})`;

      lineas.forEach((l, i) => {
        const e = 1 - (1 - tramo(p, 0.7 + i * 0.035, 0.9 + i * 0.035)) ** 3;
        l.style.opacity = String(e);
        l.style.transform = `translateY(${((1 - e) * 46).toFixed(1)}px)`;
      });
      ficha.style.visibility = p > 0.7 ? 'visible' : 'hidden';
    };

    medir(); pintar(0);
    const st = ScrollTrigger.create({
      trigger: this, start: 'top top', end: 'bottom bottom',
      onRefresh: (s) => { medir(); pintar(s.progress); },
      onUpdate: (s) => pintar(s.progress),
    });
    return () => {
      parar(); st.kill();
      for (const e of [ventana, ficha, hilo, dentro, ...lineas]) e.removeAttribute('style');
    };
  }
}

/** Texto que se enciende palabra a palabra con el scroll. */
class Idea extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    for (const p of this.$$('p')) {
      const partes = SplitText.create(p, { type: 'words', aria: 'auto' });
      gsap.fromTo(partes.words, { opacity: 0.13, y: 10 }, { opacity: 1, y: 0, ease: 'none', stagger: 0.12, duration: 0.5, scrollTrigger: { trigger: p, start: 'top 84%', end: 'bottom 46%', scrub: 0.4 } });
    }
  }
}

/** Panel que llega con el borde curvado. La curva se tensa con la velocidad del scroll y vuelve sola. */
class Curva extends Pieza {
  montar({ quieto, movil }: Condiciones) {
    const trazo = this.$<SVGPathElement>('.borde path');
    if (quieto) { trazo.setAttribute('d', 'M0 200H100V202H0Z'); return; }
    const est = { base: 1, tiron: 0 };
    const vuelve = gsap.quickTo(est, 'tiron', { duration: 1.1, ease: 'elastic.out(1, 0.45)' });
    const alto = movil ? 70 : 150;
    let antes = '';
    const st = ScrollTrigger.create({
      trigger: this, start: 'top bottom', end: 'top top',
      onUpdate: (s) => { est.base = 1 - s.progress; vuelve(limitar(s.getVelocity() * 0.018, -40, 70)); },
    });
    const pintar = () => {
      if (Math.abs(est.tiron) > 0.1 && Math.abs(st.getVelocity()) < 1) vuelve(0);
      const c = limitar(est.base * alto + est.tiron, -40, 260);
      const d = `M0 200Q50 ${(200 - c * 2).toFixed(1)} 100 200V202H0Z`;
      if (d !== antes) { trazo.setAttribute('d', d); antes = d; }
    };
    gsap.ticker.add(pintar);
    return () => { gsap.ticker.remove(pintar); st.kill(); };
  }
}

/** Lista de servicios: al pasar, la fila elegida se abre y las demás se apagan. */
class Oficios extends Pieza {
  montar({ quieto }: Condiciones) {
    const filas = this.$$('li');
    const abrir = (li: HTMLElement) => filas.forEach((f) => { const si = f === li; f.classList.toggle('abierta', si); f.querySelector('button')!.setAttribute('aria-expanded', String(si)); });
    const quitar = filas.map((li) => {
      const f = () => abrir(li), r = (e: PointerEvent) => { if (e.pointerType === 'mouse') abrir(li); };
      li.querySelector('button')!.addEventListener('click', f);
      li.addEventListener('pointerenter', r);
      return () => { li.querySelector('button')!.removeEventListener('click', f); li.removeEventListener('pointerenter', r); };
    });
    if (!quieto) gsap.from(filas, { y: 90, opacity: 0, stagger: 0.1, duration: 1.3, scrollTrigger: { trigger: this, start: 'top 82%' } });
    return () => quitar.forEach((q) => q());
  }
}

/** Imágenes que suben a distinta velocidad. data-ritmo: positivo va más deprisa que la página. */
class Ritmo extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const quitar = this.$$<HTMLVideoElement>('video').map((v) => cuidarVideo(v, false, quieto));
    if (!quieto) for (const e of this.$$('[data-ritmo]')) {
      const r = Number(e.dataset.ritmo) * (movil ? 0.4 : 1);
      gsap.fromTo(e, { y: () => r * window.innerHeight }, { y: () => -r * window.innerHeight, ease: 'none', scrollTrigger: { trigger: e.parentElement!, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    }
    return () => quitar.forEach((q) => q());
  }
}

/** Entrada sencilla para textos sueltos. */
class Sube extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.09, scrollTrigger: { trigger: this, start: 'top 86%' } });
  }
}

definir('p-portada', Portada);
definir('p-escena', Escena);
definir('p-idea', Idea);
definir('p-curva', Curva);
definir('p-oficios', Oficios);
definir('p-ritmo', Ritmo);
definir('p-sube', Sube);
