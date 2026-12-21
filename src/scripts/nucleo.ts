/** Un solo reloj para todo: el de GSAP mueve el scroll, las secciones, el cielo y la bandada. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);
gsap.defaults({ ease: 'expo.out', duration: 1.1 });
ScrollTrigger.config({ ignoreMobileResize: true });

export const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');

export const lenis = new Lenis({ lerp: 0.085, smoothWheel: !quieto.matches });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (x: number, a: number, b: number) => limitar((x - a) / (b - a));
export const suave = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

export { gsap, ScrollTrigger, SplitText };
