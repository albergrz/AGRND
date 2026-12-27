/** Cabecera, enlaces dentro de la página y cambios de página. */
import { gsap, lenis, limitar, quieto, ScrollTrigger, suave } from './nucleo';
import { iniciarLupa } from './lupa';

let anterior = 0;

function fotograma() {
  const s = window.scrollY, salto = s - anterior;
  anterior = s;
  const c = document.documentElement.classList;
  // La cabecera se aparta al bajar y vuelve al subir.
  if (Math.abs(salto) > 1.5) c.toggle('recogida', salto > 0 && s > window.innerHeight * 0.25);
  c.toggle('bajada', s > 40);
}

/** Enlaces a una parte de esta misma página: se llega deslizando, sin salto seco. */
function irA(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href*="#"]');
  if (!a || a.target || a.origin !== location.origin || a.pathname !== location.pathname) return;
  const meta = document.getElementById(decodeURIComponent(a.hash.slice(1)));
  if (!meta) return;
  e.preventDefault();
  e.stopImmediatePropagation(); // que Astro no lo trate como un cambio de página
  history.replaceState(history.state, '', a.hash);
  // «Quiero una web» deja esa opción marcada en Contacto.
  const opcion = a.dataset.opcion && [...meta.querySelectorAll<HTMLInputElement>('input[type="radio"]')].find((i) => i.value === a.dataset.opcion);
  if (opcion) { opcion.checked = true; opcion.dispatchEvent(new Event('change', { bubbles: true })); }
  const pantallas = Math.abs(meta.getBoundingClientRect().top) / window.innerHeight;
  lenis.scrollTo(meta, {
    duration: limitar(pantallas * 0.24, 1.1, 2.6), easing: suave, immediate: quieto.matches, force: true,
    onComplete: () => { meta.setAttribute('tabindex', '-1'); meta.focus({ preventScroll: true }); },
  });
}

/** Apunta dónde se ha pulsado: de ahí crece la página nueva. */
function apuntar(e: MouseEvent) {
  const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
  if (!a || a.target) return;
  const r = a.getBoundingClientRect(), teclado = e.detail === 0;
  const raiz = document.documentElement;
  raiz.style.setProperty('--px', `${teclado ? r.left + r.width / 2 : e.clientX}px`);
  raiz.style.setProperty('--py', `${teclado ? r.top + r.height / 2 : e.clientY}px`);
  for (const f of document.querySelectorAll<HTMLElement>('[data-foto]')) f.style.viewTransitionName = 'none';
  // Si el enlace lleva una imagen, es ella la que crece hasta ocupar su sitio en la otra página.
  const foto = a.querySelector<HTMLElement>('[data-foto]') ?? a.closest('[data-ficha]')?.querySelector<HTMLElement>('[data-foto]');
  raiz.classList.toggle('con-foto', !!foto);
  if (foto) foto.style.viewTransitionName = 'foto';
}

export function iniciarNavegacion() {
  // Con el formulario delante sobra el botón que lleva a él.
  let cerca: IntersectionObserver | undefined;
  document.addEventListener('astro:page-load', () => {
    cerca?.disconnect();
    const c = document.getElementById('contacto');
    if (!c) return;
    cerca = new IntersectionObserver(([e]) => document.documentElement.classList.toggle('en-contacto', e.isIntersecting), { rootMargin: '0px 0px -45% 0px' });
    cerca.observe(c);
  });
  document.addEventListener('astro:page-load', () => { anterior = window.scrollY; requestAnimationFrame(() => ScrollTrigger.refresh()); });
  document.addEventListener('astro:before-preparation', () => lenis.stop());
  // Astro cambia los atributos de <html> con cada página: hay que llevarse las clases.
  document.addEventListener('astro:before-swap', (e) => {
    const doc = (e as Event & { newDocument: Document }).newDocument, vieja = document.documentElement, nueva = doc.documentElement;
    for (const c of ['js', 'lenis', 'lenis-smooth', 'con-foto']) if (vieja.classList.contains(c)) nueva.classList.add(c);
    for (const v of ['--px', '--py']) nueva.style.setProperty(v, vieja.style.getPropertyValue(v));
    const llegada = doc.querySelector<HTMLElement>('[data-llegada]');
    if (llegada && vieja.classList.contains('con-foto')) llegada.style.viewTransitionName = 'foto';
  });
  document.addEventListener('astro:after-swap', () => { lenis.start(); lenis.resize(); lenis.scrollTo(window.scrollY, { immediate: true, force: true }); });
  window.addEventListener('popstate', () => document.documentElement.classList.remove('con-foto'));
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  document.addEventListener('click', irA, { capture: true });
  document.addEventListener('click', apuntar, { capture: true });
  gsap.ticker.add(fotograma);
  iniciarLupa();
}
