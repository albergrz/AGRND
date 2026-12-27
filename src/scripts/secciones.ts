/** El movimiento de cada sección. Todas heredan de Pieza, que limpia al salir. La regla: movimientos cortos y sin rebote. */
import { gsap, lenis, ScrollTrigger, suave, tramo } from './nucleo';
import { definir, Pieza, type Condiciones } from './pieza';

const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
/** Cómo llega todo: rápido al principio y frenando suave, sin rebotes. */
const LLEGA = 'expo.out';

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
  montar({ movil, quieto }: Condiciones) {
    const v = this.$<HTMLVideoElement>('video'), pausa = this.$('[data-pausa]'), sonido = this.$('[data-sonido]'), form = this.querySelector<HTMLFormElement>('form'), alSalir: (() => void)[] = [];
    const oye = (e: EventTarget, que: string, f: (e: Event) => void) => { e.addEventListener(que, f); alSalir.push(() => e.removeEventListener(que, f)); };
    let parado = quieto, viendo = false;
    const andar = () => { cargar(v, movil); v.play().catch(() => {}); };
    const pintar = () => {
      this.classList.toggle('andando', !v.paused); this.classList.toggle('suena', !v.muted);
      pausa.setAttribute('aria-label', v.paused ? 'Ver el vídeo' : 'Parar el vídeo'); sonido.setAttribute('aria-pressed', String(!v.muted)); sonido.querySelector('span')!.textContent = v.muted ? 'Con sonido' : 'Sin sonido';
    };
    for (const que of ['play', 'pause', 'volumechange']) oye(v, que, pintar);
    const alternar = () => { parado = !v.paused; if (parado) v.pause(); else andar(); };
    oye(pausa, 'click', alternar); oye(v, 'click', alternar);
    // Con sonido se ve desde el principio.
    oye(sonido, 'click', () => { v.muted = !v.muted; if (!v.muted) { cargar(v, movil); v.currentTime = 0; parado = false; andar(); } });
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
            if (!quieto) gsap.fromTo(hecho.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: LLEGA });
          } else avisar(r.texto ?? 'No te he podido apuntar.', r.grave);
        } catch { avisar('No te he podido apuntar.', true); }
        enviando = false; form.removeAttribute('aria-busy');
      });
    }

    if (!quieto) {
            gsap.timeline({ scrollTrigger: { trigger: this, start: 'top 68%' } })
        .fromTo(this.$('.cine'), { y: 40 }, { y: 0, duration: 1.2, ease: LLEGA }, 0)
        .fromTo(this.$$('[data-entra]'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.2);
    }
    return () => alSalir.forEach((f) => f());
  }
}

/** Lo primero que se ve. El subrayado pasa de una palabra a otra y, con él, se marca la tarjeta que le toca. */
class Inicio extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    const palabras = this.$$('.palabra'), fichas = this.$$('[data-ficha]'), fotos = this.$$('.foto');
    let ahora = 0, foto = 0, viendo = true, encima = false, tocada = false, reloj: gsap.core.Tween | undefined;

    const cambiaFoto = () => {
      if (fotos.length < 2) return;
      const vieja = fotos[foto]; foto = (foto + 1) % fotos.length;
      const nueva = fotos[foto];
      gsap.set(fotos, { zIndex: 0 }); gsap.set(nueva, { zIndex: 1 }); nueva.classList.add('ya');
      gsap.fromTo(nueva, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut', onComplete: () => { vieja.classList.remove('ya'); nueva.style.clipPath = ''; } });
    };
    const ir = (i: number) => {
      if (i === ahora) return;
      ahora = i;
      for (const grupo of [palabras, fichas]) grupo.forEach((e, k) => e.classList.toggle('ya', k === i));
      if (i === 0) cambiaFoto();
    };
    const siguiente = () => { if (viendo && !encima && !tocada && !document.hidden) ir((ahora + 1) % palabras.length); reloj = gsap.delayedCall(3.2, siguiente); };

    // Con el ratón o el tabulador sobre una tarjeta, se marca esa y se espera.
    const entra = (e: Event) => { const i = fichas.findIndex((f) => f.contains(e.target as Node)); if (i < 0) { encima = false; return; } encima = true; ir(i); };
    const fuera = () => { encima = false; };
    const lista = this.$('ul');
    // Desde que alguien usa la demostración, la de IA se queda marcada.
    const usa = (e: Event) => { if ((e.target as Element).closest('p-demo button')) { tocada = true; ir(2); } };
    lista.addEventListener('click', usa);
    const raton = (e: PointerEvent) => { if (e.pointerType === 'mouse') entra(e); };
    lista.addEventListener('pointerover', raton); lista.addEventListener('pointerleave', fuera); lista.addEventListener('focusin', entra); lista.addEventListener('focusout', fuera);
    const noVer = alVer(this, (d) => { viendo = d; });

    gsap.fromTo(fichas, { y: 40 }, { y: 0, duration: 1.2, stagger: 0.08, clearProps: 'transform' });
    reloj = gsap.delayedCall(3.2, siguiente);
    return () => {
      reloj?.kill(); noVer(); lista.removeEventListener('click', usa);
      lista.removeEventListener('pointerover', raton); lista.removeEventListener('pointerleave', fuera); lista.removeEventListener('focusin', entra); lista.removeEventListener('focusout', fuera);
      gsap.set(fotos, { clearProps: 'all' });
      for (const grupo of [palabras, fichas, fotos]) grupo.forEach((e, i) => e.classList.toggle('ya', !i));
    };
  }
}

interface Pregunta { pregunta: string; pasos: [string, string][]; respuesta: string; opciones: string[]; cierre: string }

/** La demostración de IA: se elige una pregunta, se encienden los pasos y la respuesta sale palabra a palabra. Todo está escrito de antemano en ajustes.ts. */
class Demo extends Pieza {
  montar({ quieto }: Condiciones) {
    const preguntas = JSON.parse(this.dataset.preguntas!) as Pregunta[], clases = ['hablando', 'piensa', 'escribe', 'por-elegir', 'acabado'];
    const empieza = this.$('.empieza'), hilo = this.$('.hilo'), cliente = this.$('.cliente'), ve = this.$('.ve'), oye = this.$('.contesta .oculto'), pasos = this.$$('ol li'), elige = this.$$<HTMLButtonElement>('[data-elige]');
    let q = preguntas[0], tl: gsap.core.Timeline | undefined;
    const estado = (...c: string[]) => clases.forEach((k) => this.classList.toggle(k, c.includes(k)));
    const rotula = () => pasos.forEach((p, i) => { p.classList.remove('hecho'); p.querySelector('span')!.textContent = q.pasos[i][0]; });
    const hecho = (i: number, dicho = '') => { pasos[i].querySelector('em')!.textContent = q.pasos[i][1].replace('{}', dicho.toLowerCase().split(',')[0]); pasos[i].classList.add('hecho'); };

    /** Un turno: lo que dice el cliente, dos pasos y la respuesta. */
    const turno = (dice: string, a: number, texto: string, luego: string, dicho = '') => {
      tl?.kill(); cliente.textContent = dice; ve.textContent = ''; oye.textContent = ''; estado('hablando', 'piensa');
      hilo.inert = false; empieza.inert = true; hilo.focus({ preventScroll: true });
      const palabras = texto.split(' '), va = { n: 0 };
      tl = gsap.timeline().timeScale(quieto ? 50 : 1).call(hecho, [a, dicho], 0.45).call(hecho, [a + 1, dicho], 1.15)
        .call(() => { estado('hablando', 'escribe'); oye.textContent = texto; }, undefined, 1.45)
        .to(va, { n: palabras.length, duration: palabras.length * 0.07, ease: 'none', onUpdate: () => { ve.textContent = palabras.slice(0, Math.ceil(va.n)).join(' '); } }, 1.45)
        .call(() => estado('hablando', luego), undefined, '+=0.15');
    };
    const pulsa = (e: Event) => {
      const b = (e.target as Element).closest('button');
      if (!b) return;
      if (b.dataset.pregunta) {
        q = preguntas[+b.dataset.pregunta]; rotula(); elige.forEach((o, i) => { o.textContent = q.opciones[i]; });
        turno(q.pregunta, 0, q.respuesta, 'por-elegir');
      } else if (b.dataset.elige) {
        const o = q.opciones[+b.dataset.elige]; turno(o, 2, q.cierre.replace('{}', o.toLowerCase()), 'acabado', o);
      } else { reinicia(); this.$('[data-pregunta]').focus({ preventScroll: true }); }
    };
    const reinicia = () => { tl?.kill(); q = preguntas[0]; rotula(); estado(); hilo.inert = true; empieza.inert = false; };
    this.addEventListener('click', pulsa);
    return () => { this.removeEventListener('click', pulsa); reinicia(); };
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
    entrada.fromTo(letras, { scale: 0.0 }, { scale: 1, duration: 1.5, ease: LLEGA, stagger: 0.075, onComplete: () => { gsap.set(letras, { clearProps: 'transform' }); delete ultima.dataset.ocupada; } }, 0.5);
    entrada.fromTo(this.$$('[data-entra]'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.55);
    entrada.to(est, { entrada: 1, duration: 1.5, ease: LLEGA, onUpdate: pintar }, 0.75);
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
      if (e.classList.contains('mini')) tl.fromTo(e, { scale: 0 }, { scale: 1, duration: 5, ease: 'power3.out' }, i);
      else tl.fromTo(e, { opacity: 0.16 }, { opacity: 1, duration: 3, ease: 'none' }, i);
    });
  }
}

/** Los trabajos: cada cuadro crece al llegar. Con el ratón encima, la web se pone en marcha y un rótulo lo acompaña. */
class Obras extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    if (quieto) return;
    preparar(this);
    for (const e of this.$$('.escena')) {
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: e, start: 'top 105%', end: movil ? 'top 62%' : 'top 45%', scrub: 0.4 } });
      tl.fromTo(e, { scale: 0.95, transformOrigin: '50% 0%' }, { scale: 1 }, 0).fromTo(e.querySelector('.alta'), { yPercent: 16 }, { yPercent: 0 }, 0);
    }
    if (!window.matchMedia('(hover: hover)').matches) return;

    const ver = this.$('.ver'), x = gsap.quickTo(ver, 'x', { duration: 0.45, ease: 'power3' }), y = gsap.quickTo(ver, 'y', { duration: 0.45, ease: 'power3' });
    let en: HTMLElement | null = null;
    const video = (e: HTMLElement | null) => e?.querySelector<HTMLVideoElement>('video');
    const cambia = (e: HTMLElement | null) => {
      if (e === en) return;
      video(en)?.pause(); en = e; ver.classList.toggle('fuera', !!e);
      const v = video(e);
      if (v) { cargar(v, false); v.play().catch(() => {}); }
    };
    const mueve = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const escena = (e.target as Element).closest<HTMLElement>('.escena');
      if (escena && !en) gsap.set(ver, { x: e.clientX, y: e.clientY });
      x(e.clientX); y(e.clientY); cambia(escena);
    };
    const sale = () => cambia(null);
    // Al bajar con la rueda el ratón no se mueve, pero la ficha de debajo sí.
    const alBajar = () => { if (en && !en.matches(':hover')) cambia(null); };
    this.addEventListener('pointermove', mueve); this.addEventListener('pointerleave', sale); window.addEventListener('scroll', alBajar, { passive: true });
    return () => { sale(); this.removeEventListener('pointermove', mueve); this.removeEventListener('pointerleave', sale); window.removeEventListener('scroll', alBajar); };
  }
}

/** La página con todos los trabajos: los botones de arriba dejan solo las webs o solo los programas. */
class Todo extends Pieza {
  montar({ quieto }: Condiciones) {
    const botones = this.$$<HTMLButtonElement>('[data-filtro]'), fichas = this.$$('li[data-clase]');
    if (!quieto) gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.09, delay: 0.1, clearProps: 'transform' });
    const pulsa = (e: Event) => {
      const b = e.currentTarget as HTMLButtonElement;
      if (b.getAttribute('aria-pressed') === 'true') return;
      for (const o of botones) o.setAttribute('aria-pressed', String(o === b));
      const quedan = fichas.filter((f) => { const si = !b.dataset.filtro || f.dataset.clase === b.dataset.filtro; f.hidden = !si; return si; });
      const arriba = this.$('ul').getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2;
      if (window.scrollY > arriba) lenis.scrollTo(arriba, { immediate: true, force: true });
      lenis.resize(); ScrollTrigger.refresh();
      if (!quieto) gsap.fromTo(quedan, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.05, overwrite: true, clearProps: 'all' });
    };
    botones.forEach((b) => b.addEventListener('click', pulsa));
    return () => botones.forEach((b) => b.removeEventListener('click', pulsa));
  }
}

/** Programas: el bloque crece al llegar, la tableta le sigue y el teléfono salta el último. */
class Programas extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const quitar = this.$$<HTMLVideoElement>('video').map((v) => cuidarVideo(v, movil, quieto));
    if (!quieto) {
      preparar(this);
      gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, stagger: 0.09, scrollTrigger: { trigger: this, start: 'top 84%' } });
      for (const a of this.$$('article')) {
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: a, start: 'top 100%', end: movil ? 'top 20%' : 'top 8%', scrub: 0.4 } });
        tl.fromTo(a, { scale: movil ? 0.88 : 0.8, transformOrigin: '50% 0%' }, { scale: 1, duration: 1 }, 0)
          .fromTo(a.querySelector('[data-grande]'), { scale: 0.5, transformOrigin: '100% 100%' }, { scale: 1, duration: 0.7 }, 0.25);
        const telefono = a.querySelector('[data-alta]'); // con anuncio, la tableta va sola
        if (telefono) tl.fromTo(telefono, { scale: movil ? 0.6 : 0, transformOrigin: '50% 100%' }, { scale: 1, duration: 0.45, ease: 'power3.out' }, 0.55);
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
      gsap.fromTo(capas[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'power3.inOut', overwrite: true });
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
        gsap.fromTo(de(e, '.globo'), { scale: 0 }, { scale: 1, duration: 0.8, ease: 'power3.out', stagger: 0.16, scrollTrigger: { trigger: e, start: 'top 62%' } });
        gsap.fromTo(de(e, '.palabra'), { scale: 0.4 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: de(e, 'h3')[0], start: 'top 98%', end: 'top 60%', scrub: 0.4 } });
      }
      gsap.fromTo(columnas, { y: (i) => (i ? -70 : 0) }, { y: (i) => (i ? 0 : -110), ease: 'none', scrollTrigger: { trigger: columnas[0], start: 'top 100%', end: 'top -40%', scrub: true } });
      gsap.fromTo(this.$$('.moviles .aparato'), { y: 90, scale: 0.8 }, { y: 0, scale: 1, stagger: 0.15, ease: 'none', scrollTrigger: { trigger: this.$('.moviles'), start: 'top 100%', end: 'top 40%', scrub: 0.4 } });
      gsap.fromTo(mensajes, { scale: 0 }, { scale: 1, duration: 0.6, ease: 'power3.out', stagger: 0.45, scrollTrigger: { trigger: this.$('.charla'), start: 'top 72%' } });
      return;
    }

    // El bloque crece al llegar y se encoge al irse.
    const orilla = { trigger: this, scrub: true };
    const pequeno = { scale: 0.84, borderRadius: '5rem' }, entero = { scale: 1, borderRadius: '0rem' };
    gsap.fromTo(fijo, { ...pequeno, transformOrigin: '50% 0%' }, { ...entero, ease: 'none', scrollTrigger: { ...orilla, start: 'top 92%', end: 'top 8%' } });
    gsap.fromTo(fijo, { ...entero, transformOrigin: '50% 100%' }, { ...pequeno, ease: 'none', immediateRender: false, scrollTrigger: { ...orilla, start: 'bottom 92%', end: 'bottom 12%' } });
    gsap.timeline({ scrollTrigger: { trigger: this, start: 'top 45%' } })
      .fromTo(escenas[0].querySelector('h2'), { opacity: 0, y: 44 }, { opacity: 1, y: 0 }, 0)
      .fromTo(de(escenas[0], '.globo'), { scale: 0 }, { scale: 1, duration: 0.8, ease: 'power3.out', stagger: 0.18 }, 0.2);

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
      tl.fromTo(de(e, '.palabra'), { scale: 0 }, { scale: 1, duration: d * 0.55, ease: 'power3.out' }, a + d * 0.66)
        .fromTo(de(e, '.falta, .d, .botones'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: d * 0.3, stagger: d * 0.07, ease: 'power2.out' }, a + d * 0.76)
        .fromTo(de(e, '.globo'), { scale: 0 }, { scale: 1, duration: 0.05, ease: 'power3.out', stagger: 0.025 }, a + d * 0.7);
    });
    tl.fromTo(this.$$('.moviles .aparato'), { y: () => fijo.offsetHeight * 0.45, scale: 0.7 }, { y: 0, scale: 1, duration: 0.2, stagger: 0.04, ease: 'power2.out' }, 0.25)
      .fromTo(mensajes, { scale: 0 }, { scale: 1, duration: 0.03, ease: 'power3.out', stagger: 0.022 }, 0.76);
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
    const parar = cuidarVideo(this.$<HTMLVideoElement>('video'), movil, quieto);
    if (quieto) return parar;
    preparar(this);
    const bolas = this.$$('[data-bola]'), trazos = this.$$<SVGPathElement>('[data-trazo] path');
    gsap.fromTo(this.$('h2'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, scrollTrigger: { trigger: this, start: 'top 84%' } });
    this.$$('.textos li').forEach((l) => gsap.fromTo(l, { opacity: 0, y: 34 }, { opacity: 1, y: 0, scrollTrigger: { trigger: l, start: 'top 92%' } }));
    gsap.set(trazos, { strokeDasharray: 1, strokeDashoffset: 1 });
    if (movil) {
      bolas.forEach((b) => gsap.fromTo(b, { scale: 0.05 }, { scale: 1, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 98%', end: 'top 50%', scrub: 0.5 } }));
      gsap.to(trazos, { strokeDashoffset: 0, stagger: 0.07, duration: 0.8, ease: 'power2.inOut', scrollTrigger: { trigger: bolas[1], start: 'top 78%' } });
    } else {
      const tl = gsap.timeline({ scrollTrigger: { trigger: this.$('ol'), start: 'top 88%', end: 'bottom 88%', scrub: 0.6 } });
      bolas.forEach((b, i) => tl.fromTo(b, { scale: 0.02 }, { scale: 1, duration: 1, ease: 'power3.out' }, i * 0.55));
      tl.to(trazos, { strokeDashoffset: 0, stagger: 0.06, duration: 0.5, ease: 'power1.inOut' }, 0.95);
    }
    return () => { parar(); gsap.set(trazos, { clearProps: 'all' }); };
  }
}

/** Precio: la palabra «cerrado» llega abierta y se cierra. Las respuestas se abren de una en una. */
class Precio extends Pieza {
  montar({ quieto }: Condiciones) {
    // Al abrir una respuesta, lo de debajo se mueve: hay que volver a medir.
    let luego = 0;
    const mide = () => { window.clearTimeout(luego); luego = window.setTimeout(() => ScrollTrigger.refresh(), 700); };
    const dudas = this.$$('details');
    dudas.forEach((d) => d.addEventListener('toggle', mide));
    if (!quieto) {
      const cierra = this.$('.cierra'), letras = this.$$('.l'), medio = (letras.length - 1) / 2;
      gsap.fromTo(letras, { x: (i) => `${(i - medio) * 0.42}em`, opacity: 0 }, { x: 0, opacity: 1, duration: 1.5, ease: 'elastic.out(1, 0.75)', scrollTrigger: { trigger: this.$('h2'), start: 'top 78%' }, onComplete: () => { gsap.set(letras, { clearProps: 'transform,opacity' }); delete cierra.dataset.ocupada; } });
      for (const f of this.$$('[data-sube]')) gsap.fromTo(f, { opacity: 0, y: 34 }, { opacity: 1, y: 0, scrollTrigger: { trigger: f, start: 'top 94%' } });
    }
    return () => { window.clearTimeout(luego); dudas.forEach((d) => d.removeEventListener('toggle', mide)); };
  }
}

/** Cierre: el texto y el formulario suben al llegar. */
class Cierre extends Pieza {
  montar({ quieto }: Condiciones) {
    if (!quieto) gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.1, scrollTrigger: { trigger: this, start: 'top 72%' } });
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
          if (!quieto) gsap.fromTo(hecho.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: LLEGA });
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
      gsap.fromTo(this.$$('.l'), { scaleY: 0 }, { scaleY: 1, duration: 1.3, ease: LLEGA, stagger: 0.07, scrollTrigger: { trigger: this, start: 'top 88%' }, onComplete: () => { gsap.set(this.$$('.l'), { clearProps: 'transform' }); delete this.dataset.ocupada; } });
    }
    return () => o.disconnect();
  }
}

/** Título de cada trabajo: las letras crecen una tras otra. */
class Nombre extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    const l = this.$$('.l');
    gsap.fromTo(l, { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: LLEGA, stagger: 0.03, delay: 0.1, clearProps: 'transform' });
  }
}

/** Imágenes de cada trabajo: llegan pequeñas y crecen hasta tocarse. */
class Galeria extends Pieza {
  montar({ movil, quieto }: Condiciones) {
    const quitar = this.$$<HTMLVideoElement>('video').map((v) => cuidarVideo(v, false, quieto));
    if (!quieto) for (const f of this.$$('[data-crece]')) gsap.fromTo(f, { scale: 0.94, transformOrigin: movil ? '50% 100%' : f.dataset.crece }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top 100%', end: 'top 50%', scrub: 0.4 } });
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

/** La lista de servicios: cada raya crece de lado a lado y su nombre crece con ella. */
class Servicios extends Pieza {
  montar({ quieto }: Condiciones) {
    if (quieto) return;
    gsap.fromTo(this.$$('[data-sube]'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.09, scrollTrigger: { trigger: this, start: 'top 88%' } });
    for (const fila of this.$$('ol > li')) {
      gsap.timeline({ scrollTrigger: { trigger: fila, start: 'top 90%' } })
        .fromTo(fila, { '--l': 0 }, { '--l': 1, duration: 1.3, ease: 'expo.out' }, 0)
        .fromTo(fila.querySelector('.que'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: LLEGA, clearProps: 'transform' }, 0.05)
        .fromTo(fila.querySelectorAll('ul li'), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: LLEGA, stagger: 0.03, clearProps: 'transform' }, 0.15)
        .fromTo(fila.querySelector('i'), { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.25);
    }
  }
}

definir('p-inicio', Inicio);
definir('p-demo', Demo);
definir('p-servicios', Servicios);
definir('p-lanzamiento', Lanzamiento);
definir('p-crece', Crece);
definir('p-relleno', Relleno);
definir('p-obras', Obras);
definir('p-todo', Todo);
definir('p-programas', Programas);
definir('p-pantallas', Pantallas);
definir('p-escaparate', Escaparate);
definir('p-anuncio', Anuncio);
definir('p-oficios', Oficios);
definir('p-proceso', Proceso);
definir('p-precio', Precio);
definir('p-cierre', Cierre);
definir('p-idea-mia', IdeaMia);
definir('p-firma', Firma);
definir('p-nombre', Nombre);
definir('p-galeria', Galeria);
definir('p-sube', Sube);
