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

/** Manda un formulario a la web y devuelve lo que contesta. */
async function mandar(form: HTMLFormElement, datos: Record<string, string>) {
  const r = await fetch(form.action, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos), signal: AbortSignal.timeout(15000) });
  return { bien: r.ok, grave: r.status >= 500, ...(await r.json() as { texto?: string }) };
}

/** Lo próximo que lanza el estudio: el teaser en marcha y el hueco para dejar el correo. */
class Lanzamiento extends Pieza {
  montar({ quieto }: Condiciones) {
    const v = this.$<HTMLVideoElement>('video'), pausa = this.$('[data-pausa]'), sonido = this.$('[data-sonido]'), form = this.querySelector<HTMLFormElement>('form'), alSalir: (() => void)[] = [];
    const oye = (e: EventTarget, que: string, f: (e: Event) => void) => { e.addEventListener(que, f); alSalir.push(() => e.removeEventListener(que, f)); };
    let parado = quieto, viendo = false;
    const andar = () => { cargar(v, false); v.play().catch(() => {}); };
    const pintar = () => {
      this.classList.toggle('andando', !v.paused); this.classList.toggle('suena', !v.muted);
      pausa.setAttribute('aria-label', v.paused ? 'Ver el vídeo' : 'Parar el vídeo'); sonido.setAttribute('aria-pressed', String(!v.muted)); sonido.querySelector('span')!.textContent = v.muted ? 'Con sonido' : 'Sin sonido';
    };
    for (const que of ['play', 'pause', 'volumechange']) oye(v, que, pintar);
    const alternar = () => { parado = !v.paused; if (parado) v.pause(); else andar(); };
    oye(pausa, 'click', alternar); oye(v, 'click', alternar);
    // Con sonido se ve desde el principio.
    oye(sonido, 'click', () => { v.muted = !v.muted; if (!v.muted) { cargar(v, false); v.currentTime = 0; parado = false; andar(); } });
    alSalir.push(alVer(v, (d) => { viendo = d; if (!viendo) v.pause(); else if (!parado) andar(); }), () => { v.pause(); v.muted = true; pintar(); });

    if (form) {
      const correo = this.$<HTMLInputElement>('#avisa'), fallo = this.$('.fallo'), hecho = this.$('.hecho');
      let enviando = false;
      const avisar = (texto: string, conCorreo = false) => {
        fallo.textContent = texto;
        if (!conCorreo || !fallo.dataset.correo) return;
        const a = document.createElement('a');
        a.href = `mailto:${fallo.dataset.correo}?subject=${encodeURIComponent(`Avísame de ${form.aviso.value}`)}`; a.textContent = fallo.dataset.correo;
        fallo.append(' Prueba otra vez o escríbeme a ', a, '.');
      };
      oye(form, 'submit', async (e) => {
        e.preventDefault();
        if (enviando) return;
        avisar('');
        if (!correo.value.trim() || !correo.checkValidity()) { avisar(correo.value.trim() ? 'Revisa tu correo: así no te llegaría.' : 'Escribe tu correo y te aviso.'); correo.focus(); return; }
        enviando = true; form.setAttribute('aria-busy', 'true');
        try {
          const d = Object.fromEntries(new FormData(form)) as Record<string, string>, r = await mandar(form, d);
          if (r.bien) {
            this.$('[data-suyo]').textContent = d.correo.trim(); form.classList.add('oculta'); form.inert = true; hecho.hidden = false; hecho.focus({ preventScroll: true });
            if (!quieto) gsap.fromTo(hecho.children, { opacity: 0, y: 30, scale: 0.7, transformOrigin: '0 100%' }, { opacity: 1, y: 0, scale: 1, duration: 1, stagger: 0.12, ease: ELASTICO });
          } else avisar(r.texto ?? 'No te he podido apuntar.', r.grave);
        } catch { avisar('No te he podido apuntar.', true); }
        enviando = false; form.removeAttribute('aria-busy');
      });
    }

    if (!quieto) {
      const letras = this.$$('.l'), linea = this.$('.letras');
      gsap.set(linea, { opacity: 1 });
      gsap.fromTo(letras, { scale: 0 }, { scale: 1, duration: 1.4, ease: ELASTICO, stagger: 0.06, delay: 0.1, onComplete: () => { gsap.set(letras, { clearProps: 'transform' }); delete linea.dataset.ocupada; } });
      gsap.to(this.$('.cine'), { scale: 1, duration: 1.4, ease: ELASTICO, delay: 0.05 });
      gsap.fromTo(this.$$('[data-entra]'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1, delay: 0.3 });
    }
    return () => { alSalir.forEach((f) => f()); this.$('.letras').dataset.ocupada = '1'; };
  }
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
    // Si por encima está el lanzamiento, espera a que se llegue hasta aquí.
    const entrada = gsap.timeline({ paused: true }), llega = new IntersectionObserver(([e]) => { if (e.isIntersecting) { entrada.play(); llega.disconnect(); } }, { rootMargin: '0px 0px -10% 0px' });
    entrada.from(this.$$('.linea > span:not(.l)'), { yPercent: 110, duration: 1.2, stagger: 0.1 }, 0.1);
    entrada.fromTo(letras, { scale: 0.0 }, { scale: 1, duration: 1.5, ease: ELASTICO, stagger: 0.075, onComplete: () => { gsap.set(letras, { clearProps: 'transform' }); delete ultima.dataset.ocupada; } }, 0.5);
    entrada.fromTo(this.$$('[data-entra]'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.55);
    entrada.to(est, { entrada: 1, duration: 1.5, ease: ELASTICO, onUpdate: pintar }, 0.75);
    llega.observe(this.$('h1'));

    return () => {
      st.kill(); noVer(); llega.disconnect(); turno?.kill();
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
          .fromTo(a.querySelector('[data-grande]'), { scale: 0.5, transformOrigin: '100% 100%' }, { scale: 1, duration: 0.7 }, 0.25);
        const telefono = a.querySelector('[data-alta]'); // con anuncio, la tableta va sola
        if (telefono) tl.fromTo(telefono, { scale: movil ? 0.6 : 0, transformOrigin: '50% 100%' }, { scale: 1, duration: 0.45, ease: 'back.out(1.5)' }, 0.55);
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

/** El programa funcionando, en grande y sin sonido. En el móvil sale quieto, de cerca, porque la ventana entera no se lee. */
class Escaparate extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const v = this.querySelector('video');
    if (v && !movil) return cuidarVideo(v, false, quieto);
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

/** Lo que hace falta: el punto final de cada frase crece hasta llenar la pantalla y dentro está la siguiente. */
class Oficios extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    if (quieto) return;
    preparar(this);

    const escenas = this.$$('.escena'), fijo = this.$('.fijo'), n = escenas.length;
    const de = (e: Element, s: string) => [...e.querySelectorAll<HTMLElement>(s)];
    const mensajes = de(escenas[n - 1], '.charla > p:not(.oculto), .charla > small'), columnas = this.$$('.columna');

    if (movil) {
      for (const e of escenas) {
        gsap.fromTo(e, { scale: 0.88, transformOrigin: '50% 0%' }, { scale: 1, ease: 'none', scrollTrigger: { trigger: e, start: 'top 100%', end: 'top 45%', scrub: 0.3 } });
        gsap.fromTo(de(e, '.globo'), { scale: 0 }, { scale: 1, duration: 0.8, ease: 'back.out(1.5)', stagger: 0.16, scrollTrigger: { trigger: e, start: 'top 62%' } });
        gsap.fromTo(de(e, '.palabra'), { scale: 0.4 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: de(e, 'h3')[0], start: 'top 98%', end: 'top 60%', scrub: 0.4 } });
      }
      gsap.fromTo(columnas, { y: (i) => (i ? -70 : 0) }, { y: (i) => (i ? 0 : -110), ease: 'none', scrollTrigger: { trigger: columnas[0], start: 'top 100%', end: 'top -40%', scrub: true } });
      gsap.fromTo(this.$$('.moviles .aparato'), { y: 90, scale: 0.8 }, { y: 0, scale: 1, stagger: 0.15, ease: 'none', scrollTrigger: { trigger: this.$('.moviles'), start: 'top 100%', end: 'top 40%', scrub: 0.4 } });
      gsap.fromTo(mensajes, { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(1.5)', stagger: 0.45, scrollTrigger: { trigger: this.$('.charla'), start: 'top 72%' } });
      return;
    }

    // El bloque crece al llegar y se encoge al irse.
    const orilla = { trigger: this, scrub: true };
    const pequeno = { scale: 0.84, borderRadius: '5rem' }, entero = { scale: 1, borderRadius: '0rem' };
    gsap.fromTo(fijo, { ...pequeno, transformOrigin: '50% 0%' }, { ...entero, ease: 'none', scrollTrigger: { ...orilla, start: 'top 92%', end: 'top 8%' } });
    gsap.fromTo(fijo, { ...entero, transformOrigin: '50% 100%' }, { ...pequeno, ease: 'none', immediateRender: false, scrollTrigger: { ...orilla, start: 'bottom 92%', end: 'bottom 12%' } });
    gsap.timeline({ scrollTrigger: { trigger: this, start: 'top 45%' } })
      .fromTo(escenas[0].querySelector('h2'), { opacity: 0, y: 44 }, { opacity: 1, y: 0 }, 0)
      .fromTo(de(escenas[0], '.globo'), { scale: 0 }, { scale: 1, duration: 0.8, ease: 'back.out(1.5)', stagger: 0.18 }, 0.2);

    // Cada cambio va de a hasta b del recorrido; entre uno y otro, la escena se queda quieta.
    const CAMBIOS = [[0.2, 0.42], [0.6, 0.82]], PARADAS = [0.06, 0.5, 0.96];
    const botones = this.$$<HTMLButtonElement>('nav button'), centros: [number, number, number][] = [];
    let actual = -1;
    const medir = () => {
      const W = fijo.offsetWidth, H = fijo.offsetHeight;
      CAMBIOS.forEach((_, k) => {
        // Con offset y no con getBoundingClientRect: así no cuentan las escalas a medio animar.
        let e: HTMLElement | null = escenas[k].querySelector<HTMLElement>('.punto')!, x = e.offsetWidth / 2, y = e.offsetHeight / 2;
        while (e && e !== fijo) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
        centros[k] = [x, y, Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 4];
      });
    };
    const pintar = (p: number) => {
      CAMBIOS.forEach(([a, b], k) => {
        const q = tramo(p, a, b), [x, y, R] = centros[k];
        escenas[k + 1].style.clipPath = q >= 1 ? 'none' : `circle(${(R * q ** 2.4).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
      });
      const ahora = CAMBIOS.filter(([a, b]) => p > a + (b - a) * 0.7).length;
      if (ahora !== actual) { actual = ahora; botones.forEach((b, i) => (i === ahora ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); }
    };
    medir();
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: this, start: 'top top', end: 'bottom bottom', scrub: true, onRefresh: (s) => { medir(); pintar(s.progress); }, onUpdate: (s) => pintar(s.progress) } });
    const st = tl.scrollTrigger!;
    tl.set({}, {}, 1); // el recorrido mide 1, así los tiempos son los de CAMBIOS
    tl.fromTo(columnas[0], { y: 0 }, { y: () => -fijo.offsetHeight * 0.42, duration: 0.42 }, 0).fromTo(columnas[1], { y: () => -fijo.offsetHeight * 0.42 }, { y: 0, duration: 0.42 }, 0);
    CAMBIOS.forEach(([a, b], k) => {
      const e = escenas[k + 1], d = b - a;
      // Lo de dentro espera a que el círculo haya pasado, para que no se mezclen los dos textos.
      tl.fromTo(de(e, '.palabra'), { scale: 0 }, { scale: 1, duration: d * 0.55, ease: 'back.out(1.2)' }, a + d * 0.66)
        .fromTo(de(e, '.falta, .d, .botones'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: d * 0.3, stagger: d * 0.07, ease: 'power2.out' }, a + d * 0.76)
        .fromTo(de(e, '.globo'), { scale: 0 }, { scale: 1, duration: 0.05, ease: 'back.out(1.5)', stagger: 0.025 }, a + d * 0.7);
    });
    tl.fromTo(this.$$('.moviles .aparato'), { y: () => fijo.offsetHeight * 0.45, scale: 0.7 }, { y: 0, scale: 1, duration: 0.2, stagger: 0.04, ease: 'power2.out' }, 0.25)
      .fromTo(mensajes, { scale: 0 }, { scale: 1, duration: 0.03, ease: 'back.out(1.4)', stagger: 0.022 }, 0.76);
    pintar(st.progress);

    const llevar = (i: number) => lenis.scrollTo(st.start + PARADAS[i] * (st.end - st.start), { duration: 1.4, easing: suave, force: true });
    const ir = (e: Event) => { const b = (e.target as Element).closest<HTMLElement>('[data-ir]'); if (b) llevar(Number(b.dataset.ir)); };
    // Con el tabulador se llega a lo que aún no se ve: la página baja hasta ello.
    const foco = (e: FocusEvent) => { const i = escenas.findIndex((s) => s.contains(e.target as Node)); if (i >= 0 && i !== actual && (e.target as Element).matches(':focus-visible')) llevar(i); };
    this.addEventListener('click', ir); this.addEventListener('focusin', foco);
    return () => { this.removeEventListener('click', ir); this.removeEventListener('focusin', foco); fijo.removeAttribute('style'); for (const e of escenas) e.style.clipPath = ''; };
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

/** Lo que escribes crece según lo escribes, y al enviarlo me llega por correo. */
class IdeaMia extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const form = this.$<HTMLFormElement>('form'), caja = this.$<HTMLTextAreaElement>('textarea'), correo = this.$<HTMLInputElement>('#correo'), fallo = this.$('.fallo'), hecho = this.$('.hecho');
    const min = 22, max = movil ? 44 : 84, tope = () => window.innerHeight * 0.3;
    let enviando = false;
    const crecer = () => {
      const n = caja.value.length;
      let t = n ? min + (max - min) * Math.min(1, n / 22) : min;
      const poner = () => { caja.style.fontSize = `${t}px`; caja.style.height = 'auto'; caja.style.height = `${caja.scrollHeight + 3}px`; };
      poner();
      while (caja.scrollHeight > tope() && t > min) { t -= 3; poner(); }
    };
    crecer();
    const avisar = (texto: string, conCorreo = false) => {
      fallo.textContent = texto;
      if (!conCorreo) return;
      // Si falla el envío, lo escrito no se pierde: se puede mandar con el programa de correo.
      const a = document.createElement('a'), asunto = this.$<HTMLInputElement>('input:checked')?.value ?? 'Tengo una idea';
      a.href = `mailto:${fallo.dataset.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(caja.value.trim())}`; a.textContent = fallo.dataset.correo!;
      fallo.append(' Prueba otra vez o escríbeme a ', a, '.');
    };
    const enviar = async (e: SubmitEvent) => {
      e.preventDefault();
      if (enviando) return;
      avisar('');
      const d = Object.fromEntries(new FormData(form)) as Record<string, string>;
      if (!d.idea?.trim() && !d.necesito) { avisar('Cuéntame algo, aunque sea una frase.'); caja.focus(); return; }
      if (!correo.value.trim() || !correo.checkValidity()) { avisar(correo.value.trim() ? 'Revisa tu correo: así no podría contestarte.' : 'Déjame tu correo para poder contestarte.'); correo.focus(); return; }
      enviando = true; form.setAttribute('aria-busy', 'true');
      try {
        const { bien, grave, texto } = await mandar(form, d);
        if (bien) {
          this.$('[data-suyo]').textContent = d.correo.trim(); form.reset(); crecer(); form.classList.add('oculta'); form.inert = true; hecho.hidden = false; hecho.focus({ preventScroll: true });
          if (!quieto) gsap.fromTo(hecho.children, { opacity: 0, y: 40, scale: 0.7, transformOrigin: '0 100%' }, { opacity: 1, y: 0, scale: 1, duration: 1, stagger: 0.12, ease: ELASTICO });
        } else avisar(texto ?? 'No se ha podido enviar.', grave);
      } catch { avisar('No se ha podido enviar.', true); }
      enviando = false; form.removeAttribute('aria-busy');
    };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); correo.focus(); } };
    caja.addEventListener('input', crecer); caja.addEventListener('keydown', tecla); form.addEventListener('submit', enviar);
    return () => { caja.removeEventListener('input', crecer); caja.removeEventListener('keydown', tecla); form.removeEventListener('submit', enviar); };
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

definir('p-lanzamiento', Lanzamiento);
definir('p-crece', Crece);
definir('p-relleno', Relleno);
definir('p-escalera', Escalera);
definir('p-lista', Lista);
definir('p-programas', Programas);
definir('p-pantallas', Pantallas);
definir('p-escaparate', Escaparate);
definir('p-anuncio', Anuncio);
definir('p-oficios', Oficios);
definir('p-proceso', Proceso);
definir('p-manchas', Manchas);
definir('p-idea-mia', IdeaMia);
definir('p-firma', Firma);
definir('p-nombre', Nombre);
definir('p-galeria', Galeria);
definir('p-sube', Sube);
