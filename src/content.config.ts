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

export const collections = { trabajos };
