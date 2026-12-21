/**
 * Base de cada sección animada. Al salir de la página, o al cruzar de móvil a
 * escritorio, se deshace todo lo creado en montar().
 */
import { gsap } from './nucleo';

export interface Condiciones { movil: boolean; escritorio: boolean; quieto: boolean }

export abstract class Pieza extends HTMLElement {
  #medios?: gsap.MatchMedia;

  async connectedCallback() {
    await document.fonts.ready;
    if (!this.isConnected || this.#medios) return;
    this.#medios = gsap.matchMedia(this);
    this.#medios.add(
      { movil: '(max-width: 767px)', escritorio: '(min-width: 768px)', quieto: '(prefers-reduced-motion: reduce)' },
      (c) => this.montar(c.conditions as unknown as Condiciones),
    );
  }

  disconnectedCallback() {
    // Se suelta antes de deshacer: GSAP reengancha un instante el elemento para medirlo y volvería a entrar aquí.
    const medios = this.#medios;
    this.#medios = undefined;
    medios?.revert();
  }

  $<T extends Element = HTMLElement>(s: string) { return this.querySelector<T>(s)!; }
  $$<T extends Element = HTMLElement>(s: string) { return [...this.querySelectorAll<T>(s)]; }

  abstract montar(c: Condiciones): void | (() => void);
}

export const definir = (nombre: string, clase: CustomElementConstructor) => {
  if (!customElements.get(nombre)) customElements.define(nombre, clase);
};
