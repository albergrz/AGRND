/** El movimiento de cada sección. Todas heredan de Pieza, que limpia al salir. La regla: al bajar, las cosas crecen. */
import { gsap, lenis, limitar, ScrollTrigger, suave, tramo } from './nucleo';
import { definir, Pieza, type Condiciones } from './pieza';
import { manchas } from './manchas';

const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const ELASTICO = 'elastic.out(1, 0.62)';

/** Carga el vídeo al acercarse y lo para cuando no se ve. */
function cuidarVideo(v: HTMLVideoElement, movil: boolean, quieto: boolean) {
  if (quieto) return () => {};
  const o = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) { v.pause(); return; }
    cargar(v, movil);
    v.play().catch(() => {});
  }, { rootMargin: '30% 0px' });
  o.observe(v);
  return () => { o.disconnect(); v.pause(); };
}
function cargar(v: HTMLVideoElement, movil: boolean) {
  if (v.src) return;
  v.src = (movil && v.dataset.movil) || v.dataset.src!;
  v.addEventListener('playing', () => v.classList.add('viva'), { once: true });
}

/** Baja y prepara las imágenes de la sección en ratos libres, para que no den un tirón la primera vez que se ven. */
function preparar(zona: Element) {
  const libre = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
  const cola = [...zona.querySelectorAll('img')];
  const una = () => { const i = cola.shift(); if (!i || !zona.isConnected) return; i.loading = 'eager'; i.decode().catch(() => {}).finally(() => libre(una)); };
  window.setTimeout(() => libre(una), 1800); // cuando ha terminado la entrada de la portada
}

/** Llama a f cuando el elemento entra o sale de la pantalla. */
function alVer(el: Element, f: (dentro: boolean) => void) {
  const o = new IntersectionObserver(([e]) => f(e.isIntersecting));
  o.observe(el);
  return () => o.disconnect();
}

/** Portada: la última línea crece letra a letra y la caja pequeña crece con el scroll hasta llenar la pantalla. */
class Crece extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    if (quieto) return;
    const caja = this.$('.caja'), hueco = this.$('.hueco'), hero = this.$('.hero'), fijo = this.$('.fijo'), pies = this.$('.pies');
    const capas = this.$$('.capa'), rotulos = this.$$('.rotulo'), videos = this.$$<HTMLVideoElement>('video');
    const est = { entrada: 0 };
    let x0 = 0, y0 = 0, s0 = 0.3, x1 = 0, y1 = 0, W = 1, H = 1, radio = 40, viaje = 1, p = 0;

    const medir = () => {
      W = caja.offsetWidth; H = caja.offsetHeight; x1 = caja.offsetLeft; y1 = caja.offsetTop;
      hueco.style.aspectRatio = `${W} / ${H}`;
      x0 = hueco.offsetLeft; y0 = hueco.offsetTop; s0 = hueco.offsetWidth / W;
      radio = parseFloat(getComputedStyle(this).getPropertyValue('--r')) || (movil ? 27 : Math.min(51, window.innerWidth * 0.032));
      viaje = this.offsetHeight - fijo.offsetHeight;
    };
    const pintar = () => {
      const c = suave(tramo(p, 0.02, 0.78)), s = mezcla(s0, 1, c) * Math.max(0.001, est.entrada);
      // Al entrar crece desde el centro de su hueco.
      const falta = (1 - est.entrada) * mezcla(s0, 1, c) / 2;
      caja.style.transform = `translate(${(mezcla(x0, x1, c) - x1 + falta * W).toFixed(2)}px,${(mezcla(y0, y1, c) - y1 + falta * H).toFixed(2)}px) scale(${s.toFixed(5)})`;
      caja.style.borderRadius = `${(mezcla(movil ? 20 : 30, radio, c) / s).toFixed(1)}px`;
      caja.style.visibility = 'visible';
      hero.style.transform = `translateY(${(-p * viaje).toFixed(1)}px)`;
      const pie = tramo(p, 0.7, 0.85);
      pies.style.opacity = String(pie); pies.style.pointerEvents = pie > 0.5 ? '' : 'none';
    };

    // Los vídeos se turnan: cada uno crece por encima del anterior.
    let actual = 0, viendo = false, turno: gsap.core.Tween | undefined;
    const sonar = (i: number) => { cargar(videos[i], movil); videos[i].play().catch(() => {}); };
    const siguiente = () => {
      if (videos.length < 2) { videos[0].currentTime = 0; sonar(0); return; }
      const viejo = actual; actual = (actual + 1) % capas.length;
      const capa = capas[actual];
      if (videos[actual].src) videos[actual].currentTime = 0;
      if (viendo) sonar(actual);
      gsap.set(capas, { zIndex: 0 }); gsap.set(capa, { zIndex: 1 });
      capa.classList.add('activa');
      rotulos.forEach((r, i) => r.classList.toggle('activa', i === actual));
      turno = gsap.fromTo(capa, { clipPath: 'inset(50% 50% 50% 50% round 60px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.3, ease: 'expo.inOut', onComplete: () => { capas[viejo].classList.remove('activa'); videos[viejo].pause(); capa.style.clipPath = ''; } });
    };
    videos.forEach((v) => v.addEventListener('ended', siguiente));
    const noVer = alVer(caja, (d) => { viendo = d; if (d) sonar(actual); else videos.forEach((v) => v.pause()); });

    medir();
    const st = ScrollTrigger.create({ trigger: this, start: 'top top', end: 'bottom bottom', onRefresh: (s) => { medir(); p = s.progress; pintar(); }, onUpdate: (s) => { p = s.progress; pintar(); } });
    p = st.progress; pintar();

    const letras = this.$$('.ultima .l'), ultima = this.$('.ultima');
    gsap.set(this.$$('.linea > span'), { opacity: 1 });
    gsap.from(this.$$('.linea > span:not(.l)'), { yPercent: 110, duration: 1.2, stagger: 0.1, delay: 0.1 });
    gsap.fromTo(letras, { scale: 0.0 }, { scale: 1, duration: 1.5, ease: ELASTICO, stagger: 0.075, delay: 0.5, onComplete: () => { gsap.set(letras, { clearProps: 'transform' }); delete ultima.dataset.ocupada; } });
    gsap.fromTo(this.$$('[data-entra]'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1, delay: 0.55 });
    gsap.to(est, { entrada: 1, duration: 1.5, ease: ELASTICO, delay: 0.75, onUpdate: pintar });

    return () => {
      st.kill(); noVer(); turno?.kill();
      videos.forEach((v) => { v.removeEventListener('ended', siguiente); v.pause(); });
      for (const e of [caja, hero, pies, hueco, ...capas]) e.removeAttribute('style');
      ultima.dataset.ocupada = '1';
    };
  }
}

/** Texto que se rellena palabra a palabra; las fotos crecen en su hueco cuando les toca. */
class Relleno extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    const partes = this.$$('.p, .mini');
    const tl = gsap.timeline({ scrollTrigger: { trigger: this.$('p'), start: 'top 82%', end: 'bottom 50%', scrub: 0.5 } });
    partes.forEach((e, i) => {
      if (e.classList.contains('mini')) tl.fromTo(e, { scale: 0 }, { scale: 1, duration: 5, ease: 'back.out(1.7)' }, i);
      else tl.fromTo(e, { opacity: 0.16 }, { opacity: 1, duration: 3, ease: 'none' }, i);
    });
  }
}

/**
 * Carrusel en escalera. Cada peldaño es «razón» veces mayor que el anterior, así que al
 * avanzar encajan solos: la posición de la tarjeta u es la suma de las que tiene a la izquierda.
 */
class Escalera extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    if (quieto) return;
    const pista = this.$('.pista'), items = this.$$('.peldano'), textos = items.map((i) => i.querySelector('p')!);
    const n = items.length, est = { pos: 0 };
    let base = 1, razon = 1.45, x0 = 0, W = 1, vel = 0, ventana = 0, viendo = false, cogida = false, pintado = NaN;
    const medir = () => {
      const c = getComputedStyle(this);
      razon = parseFloat(c.getPropertyValue('--razon')); W = window.innerWidth;
      base = items[0].offsetWidth / razon; x0 = movil ? W * 0.2 : W * 0.54; pintado = NaN;
    };
    const pintar = () => {
      const pos = est.pos + ventana;
      if (pos === pintado) return;
      pintado = pos;
      items.forEach((el, i) => {
        let u = (((i - pos) % n) + n) % n; // de 0 a n
        if (u >= 2) u -= n;
        const s = razon ** u, x = x0 + (base * (s - 1)) / (razon - 1);
        const fuera = x > W || x + base * s < 0;
        el.style.visibility = fuera ? 'hidden' : 'visible';
        if (fuera) return;
        el.style.transform = `translateX(${x.toFixed(2)}px) scale(${(s / razon).toFixed(5)})`;
        el.style.zIndex = String(Math.round(u) + n);
        textos[i].style.opacity = limitar(movil ? 1 + u * 1.4 : 1.9 + u).toFixed(3);
      });
    };
    const paso = () => { if (!viendo) return; if (!cogida && Math.abs(vel) > 0.0003) { est.pos += vel; vel *= 0.94; } pintar(); };
    const irA = (meta: number) => { vel = 0; gsap.to(est, { pos: meta, duration: 0.95, ease: 'expo.out', overwrite: true }); };

    let xa = 0, recorrido = 0, id = -1;
    const baja = (e: PointerEvent) => { if (e.button) return; cogida = true; id = e.pointerId; xa = e.clientX; recorrido = 0; vel = 0; gsap.killTweensOf(est); };
    const mueve = (e: PointerEvent) => {
      if (!cogida || e.pointerId !== id) return;
      const d = e.clientX - xa; xa = e.clientX; recorrido += Math.abs(d);
      if (recorrido > 6 && !pista.hasPointerCapture(id)) { pista.setPointerCapture(id); pista.classList.add('cogida'); }
      vel = -d / (base * 0.85); est.pos += vel;
    };
    const suelta = () => { cogida = false; pista.classList.remove('cogida'); vel = limitar(vel, -0.09, 0.09); };
    const pulsa = (e: MouseEvent) => { if (recorrido > 6) { e.preventDefault(); e.stopPropagation(); recorrido = 0; } };
    const enfoca = (e: FocusEvent) => {
      const i = items.indexOf(e.target as HTMLElement);
      if (i < 0 || !(e.target as HTMLElement).matches(':focus-visible')) return;
      const u = ((((i - est.pos - ventana) % n) + n + n / 2) % n) - n / 2;
      irA(est.pos + u);
    };
    const boton = (e: Event) => { const b = (e.target as Element).closest<HTMLElement>('[data-paso]'); if (b) irA(Math.round(est.pos + ventana + Number(b.dataset.paso)) - ventana); };
    const de: [HTMLElement | Window, string, (e: never) => void, boolean?][] = [[pista, 'pointerdown', baja], [window, 'pointermove', mueve], [window, 'pointerup', suelta], [window, 'pointercancel', suelta], [pista, 'click', pulsa, true], [pista, 'focusin', enfoca], [this, 'click', boton]];
    for (const [t, ev, f, c] of de) t.addEventListener(ev, f as EventListener, c);

    medir(); preparar(this);
    // Al bajar la página, la escalera avanza: cada web crece un peldaño y pico.
    const st = ScrollTrigger.create({ trigger: pista, start: 'top bottom', end: 'bottom top', onRefresh: (s) => { medir(); ventana = mezcla(1.3, -1.3, s.progress); pintar(); }, onUpdate: (s) => { ventana = mezcla(1.3, -1.3, s.progress); } });
    const noVer = alVer(pista, (d) => { viendo = d; });
    pintar();
    gsap.ticker.add(paso);
    return () => {
      gsap.ticker.remove(paso); gsap.killTweensOf(est); st.kill(); noVer();
      for (const [t, ev, f, c] of de) t.removeEventListener(ev, f as EventListener, c);
      for (const e of [...items, ...textos]) e.removeAttribute('style');
    };
  }
}

/** Filas del listado: llegan un poco encogidas y crecen a su sitio. */
class Lista extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    preparar(this);
    for (const li of this.$$('li')) gsap.fromTo(li, { scale: 0.86, y: 60 }, { scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: li, start: 'top 105%', end: 'top 74%', scrub: 0.4 } });
  }
}

/** Programas: el bloque crece al llegar, la tableta le sigue y el teléfono salta el último. */
class Programas extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const quitar = this.$$<HTMLVideoElement>('video').map((v) => cuidarVideo(v, false, quieto));
    if (!quieto) {
      preparar(this);
      gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, stagger: 0.09, scrollTrigger: { trigger: this, start: 'top 84%' } });
      for (const a of this.$$('article')) {
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: a, start: 'top 100%', end: movil ? 'top 20%' : 'top 8%', scrub: 0.4 } });
        tl.fromTo(a, { scale: movil ? 0.88 : 0.8, transformOrigin: '50% 0%' }, { scale: 1, duration: 1 }, 0)
          .fromTo(a.querySelector('.tableta'), { scale: 0.5, transformOrigin: '100% 100%' }, { scale: 1, duration: 0.7 }, 0.25)
          .fromTo(a.querySelector('.movil'), { scale: movil ? 0.6 : 0, transformOrigin: '50% 100%' }, { scale: 1, duration: 0.45, ease: 'back.out(1.5)' }, 0.55);
      }
    }
    return () => quitar.forEach((q) => q());
  }
}

/** Lo que hace un programa: el teléfono se queda quieto y cada pantalla crece encima de la anterior. */
class Pantallas extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    if (movil || quieto) return;
    preparar(this.$('.fijo'));
    const pasos = this.$$('li'), capas = this.$$('.capa');
    let actual = 0;
    const ir = (i: number) => {
      if (i === actual) return;
      const vieja = actual; actual = i;
      pasos.forEach((p, k) => p.classList.toggle('activo', k === i));
      capas.forEach((c, k) => { c.style.zIndex = k === i ? '2' : k === vieja ? '1' : '0'; });
      gsap.fromTo(capas[i], { clipPath: 'circle(0% at 50% 90%)' }, { clipPath: 'circle(125% at 50% 90%)', duration: 0.95, ease: 'power3.inOut', overwrite: true });
      gsap.set(capas[vieja], { clipPath: 'none', overwrite: true });
    };
    const zonas = pasos.map((p, i) => ScrollTrigger.create({ trigger: p, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) ir(i); } }));
    return () => { zonas.forEach((z) => z.kill()); gsap.killTweensOf(capas); capas.forEach((c) => c.removeAttribute('style')); pasos.forEach((p, k) => p.classList.toggle('activo', !k)); };
  }
}

/** El anuncio de un programa: se ve con sonido al pulsar. En el móvil sale el vertical, si lo hay. */
class Anuncio extends Pieza {
  montar({ movil }: Condiciones) {
    const v = this.$<HTMLVideoElement>('video'), boton = this.$('button');
    const ancho = { src: v.getAttribute('src')!, poster: v.poster };
    if (movil && v.dataset.vertical) { v.src = v.dataset.vertical; v.poster = v.dataset.portada!; }
    const ver = () => { v.play().catch(() => {}); v.focus({ preventScroll: true }); }, suena = () => this.classList.add('sonando'), acaba = () => this.classList.remove('sonando');
    boton.addEventListener('click', ver); v.addEventListener('play', suena); v.addEventListener('ended', acaba);
    return () => { v.pause(); boton.removeEventListener('click', ver); v.removeEventListener('play', suena); v.removeEventListener('ended', acaba); acaba(); if (v.dataset.vertical) { v.src = ancho.src; v.poster = ancho.poster; } };
  }
}

/** Servicios: el fijo crece hasta llenar la pantalla, cambia de verde y cada tarjeta se abre cuando le toca. */
class Oficios extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const fijo = this.$('.fijo'), filas = this.$$('li');
    const css = getComputedStyle(document.documentElement);
    const colores = filas.map((f) => css.getPropertyValue(`--${f.dataset.color}`).trim());
    if (quieto) { for (const f of filas) f.style.setProperty('--a', '1'); return; }

    // El bloque de color crece al llegar y se encoge al irse.
    const orilla = { trigger: this, scrub: true };
    const pequeno = { scale: movil ? 0.88 : 0.84, borderRadius: '5rem' }, entero = { scale: 1, borderRadius: '0rem' };
    gsap.fromTo(fijo, { ...pequeno, transformOrigin: '50% 0%' }, { ...entero, ease: 'none', scrollTrigger: { ...orilla, start: 'top 92%', end: 'top 8%' } });
    gsap.fromTo(fijo, { ...entero, transformOrigin: '50% 100%' }, { ...pequeno, ease: 'none', immediateRender: false, scrollTrigger: { ...orilla, start: 'bottom 92%', end: 'bottom 12%' } });
    gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, stagger: 0.09, scrollTrigger: { trigger: this, start: 'top 55%' } });

    if (movil) {
      for (const f of filas) f.style.setProperty('--a', '1');
      filas.forEach((f, i) => {
        gsap.fromTo(f, { scale: 0.88 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top 100%', end: 'top 62%', scrub: 0.3 } });
        if (i) gsap.fromTo(fijo, { backgroundColor: colores[i - 1] }, { backgroundColor: colores[i], ease: 'none', immediateRender: false, scrollTrigger: { trigger: f, start: 'top 75%', end: 'top 35%', scrub: true } });
      });
      return () => { fijo.removeAttribute('style'); filas.forEach((f) => { f.style.removeProperty('--a'); f.style.removeProperty('transform'); }); };
    }

    const lista = this.$('ul'), color = gsap.utils.interpolate(colores), n = filas.length;
    let alto = 400, antes = -1;
    const ANCHO = 0.52, BAJO = 0.3;
    const medir = () => { alto = lista.clientHeight; const w = lista.clientWidth - parseFloat(getComputedStyle(lista).paddingLeft) * 2; const hijo = filas[0].querySelector<HTMLElement>('.dentro')!; this.style.setProperty('--ancho', `${Math.round((w - 24) * ANCHO - parseFloat(getComputedStyle(hijo).paddingLeft) * 2)}px`); antes = -1; };
    const pintar = (p: number) => {
      // Cada tarjeta se queda quieta casi todo su tramo; el cambio ocupa el resto.
      const t = limitar(p * 1.06) * n, i = Math.min(n - 1, Math.floor(t));
      const a = i === n - 1 ? n - 1 : i + suave(tramo(t - i, 0.5, 1));
      if (a === antes) return;
      antes = a;
      filas.forEach((f, k) => {
        const w = Math.max(0, 1 - Math.abs(a - k));
        f.style.flexGrow = String(mezcla((1 - ANCHO) / (n - 1), ANCHO, w));
        f.style.height = `${(alto * mezcla(BAJO, 1, w)).toFixed(1)}px`;
        f.style.setProperty('--a', w.toFixed(3));
        f.classList.toggle('abierta', w > 0.6);
        const c = f.querySelector<HTMLElement>('.cuerpo')!; c.style.visibility = w > 0.55 ? 'visible' : 'hidden';
      });
      const c = color(a / (n - 1));
      fijo.style.backgroundColor = c; fijo.style.setProperty('--fondo', c);
    };
    medir();
    const st = ScrollTrigger.create({ trigger: this, start: 'top top', end: 'bottom bottom', onRefresh: (s) => { medir(); pintar(s.progress); }, onUpdate: (s) => pintar(s.progress) });
    pintar(st.progress);
    const ir = (e: Event) => { const b = (e.target as Element).closest<HTMLElement>('[data-ir]'); if (b) { const y = st.start + ((Number(b.dataset.ir) + 0.25) / n / 1.06) * (st.end - st.start); lenis.scrollTo(y, { duration: 1.2, easing: suave, force: true }); } };
    this.addEventListener('click', ir);
    return () => {
      st.kill(); this.removeEventListener('click', ir); this.style.removeProperty('--ancho'); fijo.removeAttribute('style');
      for (const f of filas) { for (const v of ['flex-grow', 'height', '--a']) f.style.removeProperty(v); f.querySelector<HTMLElement>('.cuerpo')!.style.visibility = ''; }
    };
  }
}

/** Tres bolas que se inflan, cada una mayor que la anterior, y el dibujo que se traza solo. */
class Proceso extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const parar = cuidarVideo(this.$<HTMLVideoElement>('video'), false, quieto);
    if (quieto) return parar;
    preparar(this);
    const bolas = this.$$('[data-bola]'), trazos = this.$$<SVGPathElement>('[data-trazo] path');
    gsap.fromTo(this.$('h2'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, scrollTrigger: { trigger: this, start: 'top 84%' } });
    this.$$('.textos li').forEach((l) => gsap.fromTo(l, { opacity: 0, y: 34 }, { opacity: 1, y: 0, scrollTrigger: { trigger: l, start: 'top 92%' } }));
    gsap.set(trazos, { strokeDasharray: 1, strokeDashoffset: 1 });
    if (movil) {
      bolas.forEach((b) => gsap.fromTo(b, { scale: 0.05 }, { scale: 1, ease: 'back.out(1.3)', scrollTrigger: { trigger: b, start: 'top 98%', end: 'top 50%', scrub: 0.5 } }));
      gsap.to(trazos, { strokeDashoffset: 0, stagger: 0.07, duration: 0.8, ease: 'power2.inOut', scrollTrigger: { trigger: bolas[1], start: 'top 78%' } });
    } else {
      const tl = gsap.timeline({ scrollTrigger: { trigger: this.$('ol'), start: 'top 88%', end: 'bottom 88%', scrub: 0.6 } });
      bolas.forEach((b, i) => tl.fromTo(b, { scale: 0.02 }, { scale: 1, duration: 1, ease: 'back.out(1.35)' }, i * 0.55));
      tl.to(trazos, { strokeDashoffset: 0, stagger: 0.06, duration: 0.5, ease: 'power1.inOut' }, 0.95);
    }
    return () => { parar(); gsap.set(trazos, { clearProps: 'all' }); };
  }
}

/** Cierre: manchas de verde que respiran y se apartan del ratón. */
class Manchas extends Pieza {
  montar({ quieto }: Condiciones) {
    const quitar = manchas(this.$<HTMLCanvasElement>('canvas'), this, quieto);
    if (!quieto) {
      gsap.fromTo(this, { scale: 0.82 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: this, start: 'top 100%', end: 'top 45%', scrub: 0.4 } });
      gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, stagger: 0.1, scrollTrigger: { trigger: this, start: 'top 60%' } });
    }
    return quitar;
  }
}

/** Lo que escribes crece según lo escribes, y se envía con tu programa de correo. */
class IdeaMia extends Pieza {
  montar({ movil }: Condiciones) {
    const caja = this.$<HTMLTextAreaElement>('textarea'), enviar = this.$<HTMLAnchorElement>('[data-enviar]');
    const min = 22, max = movil ? 44 : 84, tope = () => window.innerHeight * 0.3;
    const escribir = () => {
      const cuerpo = caja.value.trim(), asunto = this.$<HTMLInputElement>('input:checked')?.value ?? 'Tengo una idea';
      enviar.href = `mailto:${this.dataset.correo}?subject=${encodeURIComponent(asunto)}${cuerpo ? `&body=${encodeURIComponent(cuerpo)}` : ''}`;
    };
    const crecer = () => {
      const n = caja.value.length;
      let t = n ? min + (max - min) * Math.min(1, n / 22) : min;
      const poner = () => { caja.style.fontSize = `${t}px`; caja.style.height = 'auto'; caja.style.height = `${caja.scrollHeight + 3}px`; };
      poner();
      while (caja.scrollHeight > tope() && t > min) { t -= 3; poner(); }
      escribir();
    };
    crecer();
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); enviar.click(); } };
    caja.addEventListener('input', crecer); caja.addEventListener('keydown', tecla); this.addEventListener('change', escribir);
    return () => { this.removeEventListener('change', escribir); caja.removeEventListener('input', crecer); caja.removeEventListener('keydown', tecla); };
  }
}

/** El nombre gigante del final: las letras crecen desde el suelo, de menor a mayor. */
class Firma extends Pieza {
  montar({ quieto }: Condiciones) {
    const c = this.$('.crecida');
    const medir = () => { this.style.fontSize = ''; const f = parseFloat(getComputedStyle(this).fontSize); this.style.fontSize = `${(f * this.clientWidth / c.offsetWidth) * 0.985}px`; };
    medir();
    const o = new ResizeObserver(() => { if (Math.abs(c.offsetWidth - this.clientWidth * 0.985) > 3) medir(); });
    o.observe(this);
    if (!quieto) {
      this.dataset.ocupada = '1';
      gsap.fromTo(this.$$('.l'), { scaleY: 0, scaleX: 0.6 }, { scaleY: 1, scaleX: 1, duration: 1.4, ease: ELASTICO, stagger: 0.09, scrollTrigger: { trigger: this, start: 'top 88%' }, onComplete: () => { gsap.set(this.$$('.l'), { clearProps: 'transform' }); delete this.dataset.ocupada; } });
    }
    return () => o.disconnect();
  }
}

/** Título de cada trabajo: las letras crecen una tras otra. */
class Nombre extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    const l = this.$$('.l');
    gsap.set(l, { opacity: 1 });
    gsap.fromTo(l, { scale: 0 }, { scale: 1, duration: 1.4, ease: ELASTICO, stagger: 0.08, delay: 0.2, clearProps: 'transform' });
  }
}

/** Imágenes de cada trabajo: llegan pequeñas y crecen hasta tocarse. */
class Galeria extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const quitar = this.$$<HTMLVideoElement>('video').map((v) => cuidarVideo(v, false, quieto));
    if (!quieto) for (const f of this.$$('[data-crece]')) gsap.fromTo(f, { scale: movil ? 0.8 : 0.62, transformOrigin: movil ? '50% 100%' : f.dataset.crece }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top 100%', end: 'top 40%', scrub: 0.4 } });
    return () => quitar.forEach((q) => q());
  }
}

/** Entrada sencilla para textos sueltos. */
class Sube extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.09, delay: 0.2, scrollTrigger: { trigger: this, start: 'top 92%' } });
  }
}

definir('p-crece', Crece);
definir('p-relleno', Relleno);
definir('p-escalera', Escalera);
definir('p-lista', Lista);
definir('p-programas', Programas);
definir('p-pantallas', Pantallas);
definir('p-anuncio', Anuncio);
definir('p-oficios', Oficios);
definir('p-proceso', Proceso);
definir('p-manchas', Manchas);
definir('p-idea-mia', IdeaMia);
definir('p-firma', Firma);
definir('p-nombre', Nombre);
definir('p-galeria', Galeria);
definir('p-sube', Sube);
