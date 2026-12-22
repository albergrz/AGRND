# AGRND

La web de la marca y su portafolio. AGRND se lee como «agranda», y esa es la idea: al bajar, todo crece. La caja pequeña de la portada se hace pantalla, las webs suben por una escalera de menor a mayor y el nombre crece letra a letra. Blanco y verdes claros.

El diseño anterior, el de los pájaros, sigue guardado: `git checkout v1-bandada` lo enseña y `git checkout diseno-nuevo` vuelve a este.

## Arrancar

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # genera dist/, que es lo que se sube
npm run preview  # sirve dist/ para probarla antes de subirla
npm run check    # comprueba tipos
```

## Añadir un trabajo

Un solo comando:

```bash
npm run trabajo -- <nombre-corto> <carpeta de la web o enlace>
```

Por ejemplo, `npm run trabajo -- carbon ../web2` o `npm run trabajo -- carbon https://cuantocarbon.es`.

Hace cuatro cosas:

1. Si le das una carpeta, compila la web (si es de Astro) y la copia en `public/webs/<nombre-corto>`, para que se pueda abrir desde el portafolio sin publicarla aparte. Si le das un enlace, usa la web publicada.
2. Graba un recorrido de 10 segundos en escritorio y otro en móvil (`public/videos`).
3. Guarda cinco capturas de cada uno (`src/capturas/<nombre-corto>`).
4. La primera vez crea `src/trabajos/<nombre-corto>.md`. Ábrelo y escribe los textos.

Tarda alrededor de un minuto. Opciones: `--segundos 14` alarga el vídeo; `--desde 0.1 --hasta 0.7` graba solo ese tramo de la página (0 es arriba, 1 abajo); `--consulta arrancado` graba la dirección con `?arrancado`, para webs que tienen una puerta de entrada; `--solo web`, `--solo escritorio` o `--solo movil` repiten solo esa parte.

Si cambias Cota, Sirgo u otra web tuya, vuelve a lanzar el comando para que el portafolio tenga la versión nueva. Los textos que hayas escrito no se tocan.

### La ficha de cada trabajo

```md
---
nombre: Cota
orden: 1                 # 1 sale el primero
tipo: Café de especialidad
frase: Una montaña que se baja con el ratón.
fecha: 2026-12           # año y mes
enlace: /webs/cota/      # o la dirección publicada
nota: Marca inventada    # opcional
destacado: true          # true: sale en la portada y en la escalera. false: solo en la lista
---

Dos o tres párrafos contando la idea. El primero sale más grande.
```

La web se reparte sola según cuántos trabajos haya: con pocos, cada uno pone varias imágenes en la escalera; con ocho o más, una cada uno. En la lista salen siempre todos.

## Dónde se cambia cada cosa

- `src/ajustes.ts`: el nombre, el titular, la presentación y tu contacto. El logotipo se dibuja solo con cualquier nombre. El contacto vacío no aparece en la web publicada; en `npm run dev` sale un aviso para que no se te olvide.
- `src/components/Oficios.astro`: los tres servicios. Sus miniaturas para jugar están en `src/scripts/juguetes.ts`.
- `src/components/Proceso.astro`: los tres pasos de «De una frase a una web».
- `src/styles/global.css`: los colores (arriba del todo), la letra y los márgenes. Las manchas del final usan los mismos colores.
- `src/scripts/secciones.ts`: el movimiento de cada sección. `lupa.ts` hace crecer las letras bajo el ratón y `manchas.ts` dibuja el fondo del cierre.

## Accesibilidad

Con «reducir movimiento» activado en el sistema no hay tramos fijos ni scroll suave: todo se ve en su tamaño final. Si el navegador no tiene WebGL, el fondo del cierre es un degradado.

## Publicar

La web se publica en Vercel desde la rama `main` de GitHub: cada vez que se sube un cambio, Vercel la monta y la actualiza sola en un par de minutos. `vercel.json` le dice que no instale las herramientas de grabar y cuánto tiempo puede guardar cada archivo el navegador.

La dirección está en `astro.config.mjs` (`site`). La imagen que sale al compartir el enlace es `public/compartir.jpg`; la de cada trabajo se hace sola con su primera captura.

También vale cualquier otro alojamiento estático: basta con subir la carpeta `dist` (unos 90 MB, por las copias de Cota, Sirgo y el 911 y los vídeos).

## Licencias

Tipografía Special Gothic (SIL Open Font License). GSAP con su licencia estándar gratuita. Astro y Lenis, MIT. La herramienta de grabación usa ffmpeg (ffmpeg-static, GPL) solo en tu ordenador; no va en la web.
