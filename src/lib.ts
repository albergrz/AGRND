import type { ImageMetadata } from 'astro';
import { getCollection } from 'astro:content';

const capturas = import.meta.glob<{ default: ImageMetadata }>('/src/capturas/**/*.jpg', { eager: true });

/** Captura n (1 a 5) de un trabajo, en escritorio o móvil. */
export function captura(trabajo: string, vista: 'escritorio' | 'movil', n: number) {
  const c = capturas[`/src/capturas/${trabajo}/${vista}-${n}.jpg`];
  if (!c) throw new Error(`Falta la captura ${vista}-${n} de «${trabajo}». Se hacen con: npm run trabajo -- ${trabajo} <carpeta o enlace>`);
  return c.default;
}

export const trabajos = async () => (await getCollection('trabajos')).sort((a, b) => a.data.orden - b.data.orden);

export const cuando = (f: string) => new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${f}-15`));

export const fuera = (enlace: string) => ({ href: enlace, target: '_blank', rel: 'noopener' });
