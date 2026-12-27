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
    /** El color del fondo sobre el que se enseña. */
    color: z.string().regex(/^#[0-9a-f]{6}$/i).default('#dff7c2'),
    /** Qué altura de la captura se ve en la tarjeta del principio, que es muy baja: 0 arriba, 100 abajo. */
    encuadre: z.number().min(0).max(100).default(50),
    /** Aclaración corta, por ejemplo «Marca inventada». */
    nota: z.string().optional(),
  }),
});

/** Programas propios, de los que se venden. Las capturas van en src/capturas/<nombre>: una grande (tableta-1 o ventana-1) y una alta por cada cosa que hace (movil-1… o panel-1…). */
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
    /** Dónde se usa. «tableta»: en una tableta y un móvil. «navegador»: dentro de una página, en el ordenador. */
    vive: z.enum(['tableta', 'navegador']).default('tableta'),
    /** Con true no sale en la web: ni en la portada ni su página. */
    oculto: z.boolean().default(false),
    /** Dirección donde se puede probar. Sin ella no sale el botón. */
    prueba: z.string().optional(),
    /** Lo que hace. La primera usa la captura movil-1 (o panel-1), la segunda la 2, y así. */
    hace: z.array(z.object({ t: z.string(), d: z.string() })).min(1).max(5),
    /** Lo que conviene saber antes de pedirlo, también lo que no hace. */
    saber: z.array(z.object({ t: z.string(), d: z.string() })).default([]),
    nota: z.string().optional(),
    /** El final de su página: el titular y lo que se pregunta en el cuadro del correo. */
    cierre: z.object({ titular: z.string(), pregunta: z.string() }).optional(),
  }),
});

export const collections = { trabajos, programas };
