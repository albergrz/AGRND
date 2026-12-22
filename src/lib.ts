import { existsSync } from 'node:fs';
import type { ImageMetadata } from 'astro';
import { getCollection } from 'astro:content';

const capturas = import.meta.glob<{ default: ImageMetadata }>('/src/capturas/**/*.jpg', { eager: true });

/** Captura n (1 a 5) de un trabajo o de un programa. */
export function captura(trabajo: string, vista: 'escritorio' | 'tableta' | 'movil', n: number) {
  const c = capturas[`/src/capturas/${trabajo}/${vista}-${n}.jpg`];
  if (!c) throw new Error(`Falta la captura ${vista}-${n} de «${trabajo}». Las de una web se hacen con: npm run trabajo -- ${trabajo} <carpeta o enlace>`);
  return c.default;
}

export const trabajos = async () => (await getCollection('trabajos')).sort((a, b) => a.data.orden - b.data.orden);

export const programas = async () => (await getCollection('programas')).sort((a, b) => a.data.orden - b.data.orden);

/** El anuncio de un programa, si ya está hecho. Se prepara con: npm run anuncio -- <nombre> <vídeo> [vídeo vertical] */
export function anuncio(programa: string) {
  const hay = (f: string) => existsSync(`public${f}`), ruta = `/videos/${programa}-anuncio`;
  if (!hay(`${ruta}.mp4`)) return null;
  const vertical = hay(`${ruta}-vertical.mp4`);
  return { video: `${ruta}.mp4`, portada: `${ruta}.jpg`, corto: `${ruta}-corto.mp4`, vertical: vertical ? `${ruta}-vertical.mp4` : undefined, portadaVertical: vertical ? `${ruta}-vertical.jpg` : undefined };
}

export const cuando = (f: string) => new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${f}-15`));

export const fuera = (enlace: string) => ({ href: enlace, target: '_blank', rel: 'noopener' });
