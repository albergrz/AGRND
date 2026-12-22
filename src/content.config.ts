import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const trabajos = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/trabajos' }),
  schema: z.object({
    nombre: z.string(),
    /** Posición en la lista: 1 sale primero. */
    orden: z.number(),
    tipo: z.string(),
    frase: z.string(),
    /** Año y mes, por ejemplo 2026-12. */
    fecha: z.string().regex(/^\d{4}-\d{2}$/),
    enlace: z.string(),
    /** true: ocupa toda la pantalla al bajar. false: va a la rejilla de «Más trabajos». */
    destacado: z.boolean().default(true),
    /** Aclaración corta, por ejemplo «Marca inventada». */
    nota: z.string().optional(),
  }),
});

/** Programas propios, de los que se venden. Las capturas van en src/capturas/<nombre>: tableta-1 y un móvil por cada cosa que hace. */
const programas = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/programas' }),
  schema: z.object({
    nombre: z.string(),
    orden: z.number(),
    /** Para quién es, por ejemplo Peluquerías. */
    para: z.string(),
    frase: z.string(),
    /** El color de su marca. Encima va texto blanco. */
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    /** Dirección donde se puede probar. Sin ella no sale el botón. */
    prueba: z.string().optional(),
    /** Lo que hace. La primera usa la captura movil-1, la segunda movil-2, y así. */
    hace: z.array(z.object({ t: z.string(), d: z.string() })).min(1).max(5),
    /** Lo que conviene saber antes de pedirlo, también lo que no hace. */
    saber: z.array(z.object({ t: z.string(), d: z.string() })).default([]),
    nota: z.string().optional(),
  }),
});

export const collections = { trabajos, programas };
