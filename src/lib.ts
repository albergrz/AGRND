import { existsSync } from 'node:fs';
import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

const capturas = import.meta.glob<{ default: ImageMetadata }>('/src/capturas/**/*.jpg', { eager: true });

export type Vista = 'escritorio' | 'tableta' | 'movil' | 'ventana' | 'panel' | 'teaser';

/** Captura n (1 a 5) de un trabajo o de un programa. */
export function captura(trabajo: string, vista: Vista, n: number) {
  const c = capturas[`/src/capturas/${trabajo}/${vista}-${n}.jpg`];
  if (!c) throw new Error(`Falta la captura ${vista}-${n} de «${trabajo}». Las de una web se hacen con: npm run trabajo -- ${trabajo} <carpeta o enlace>`);
  return c.default;
}

export const trabajos = async () => (await getCollection('trabajos')).sort((a, b) => a.data.orden - b.data.orden);

export const programas = async () => (await getCollection('programas', (p) => !p.data.oculto)).sort((a, b) => a.data.orden - b.data.orden);

/** Con qué se enseña un programa: la pantalla grande y la alta. */
export const vistas = (p: CollectionEntry<'programas'>) => (p.data.vive === 'navegador' ? { grande: 'ventana', alta: 'panel' } as const : { grande: 'tableta', alta: 'movil' } as const);

const hay = (f: string) => existsSync(`public${f}`);

/** El programa funcionando, sin sonido, para la pantalla grande. El de una extensión se graba con: npm run extension */
export const demo = (programa: string) => [`/videos/${programa}-demo.mp4`, `/videos/${programa}-anuncio-corto.mp4`].find(hay);

/** Un trabajo listo para enseñarse en la rejilla: una web o un programa. */
export interface Obra { clase: 'web' | 'programa'; href: string; nombre: string; tipo: string; color: string; grande: ImageMetadata; alta: ImageMetadata; video?: string }
export const obraWeb = (t: CollectionEntry<'trabajos'>): Obra => ({ clase: 'web', href: `/trabajos/${t.id}`, nombre: t.data.nombre, tipo: t.data.tipo, color: t.data.color, grande: captura(t.id, 'escritorio', 1), alta: captura(t.id, 'movil', 1), video: `/videos/${t.id}-escritorio.mp4` });
export const obraPrograma = (p: CollectionEntry<'programas'>): Obra => ({ clase: 'programa', href: `/programas/${p.id}`, nombre: p.data.nombre, tipo: p.data.para, color: p.data.color, grande: captura(p.id, vistas(p).grande, 1), alta: captura(p.id, vistas(p).alta, 1), video: demo(p.id) });

/** El mismo vídeo, más ligero, si está hecho. Se usa en los móviles. */
export const ligero = (video?: string) => { const l = video?.replace(/\.mp4$/, '-movil.mp4'); return l && hay(l) ? l : undefined; };

/** El anuncio de un programa, si ya está hecho. Se prepara con: npm run anuncio -- <nombre> <vídeo> [vídeo vertical] */
export function anuncio(programa: string) {
  const ruta = `/videos/${programa}-anuncio`;
  // Solo hay vertical: va en su formato, al lado del texto.
  if (!hay(`${ruta}.mp4`)) return hay(`${ruta}-vertical.mp4`) ? { video: `${ruta}-vertical.mp4`, portada: `${ruta}-vertical.jpg`, vertical: undefined, portadaVertical: undefined, alto: true } : null;
  const vertical = hay(`${ruta}-vertical.mp4`);
  return { video: `${ruta}.mp4`, portada: `${ruta}.jpg`, alto: false, vertical: vertical ? `${ruta}-vertical.mp4` : undefined, portadaVertical: vertical ? `${ruta}-vertical.jpg` : undefined };
}

export const cuando = (f: string) => new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${f}-15`));

export const fuera = (enlace: string) => ({ href: enlace, target: '_blank', rel: 'noopener' });
