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

## El próximo lanzamiento

Lo primero que se ve al entrar es lo próximo que va a salir: su teaser, y un hueco para dejar el correo. Cada persona que se apunta te llega por correo con el asunto «Lista de Apartado: su@correo.es». El día que salga, busca «Lista de Apartado» en tu Gmail y ahí están todos.

Para cambiarlo por el siguiente:

```bash
npm run lanzamiento -- <nombre-corto> <teaser vertical.mp4> <portada.png>
```

y pon su nombre y su frase en `lanzamiento`, en `src/ajustes.ts`. Cuando ya se pueda instalar o comprar, escribe la dirección en `enlace`: el hueco del correo se cambia por un botón. Si no hay nada próximo, pon `null` y la web empieza por el titular.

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

## Añadir un programa

Los programas (Corte y Caja, Apartado y los que vengan) van aparte de las webs: salen en su sección de la portada y tienen su página en `/programas/<nombre-corto>`.

1. Copia `src/programas/corte-y-caja.md` con otro nombre y cambia los textos y el color. En `saber` di también lo que el programa no hace.
2. Pon sus capturas en `src/capturas/<nombre-corto>/`: `tableta-1.jpg` (2360 × 1476) y un `movil-1.jpg`, `movil-2.jpg`… (780 × 1688) por cada cosa de la lista `hace`, en el mismo orden.
3. Cuando tengas el anuncio:

```bash
npm run anuncio -- corte-y-caja ../ruta/horizontal.mp4 ../ruta/vertical.mp4 --portada 7
```

El vertical es opcional y sale en los móviles. Si solo hay vertical (`npm run anuncio -- apartado --vertical ../ruta/vertical.mp4 --portada 8.8`), va al lado del texto. `--portada` es el segundo del vídeo que se ve antes de darle a reproducir. No hay que tocar nada más: mientras no hay vídeo, en su sitio sale la tableta.

### Un programa que vive en el navegador

Apartado es una extensión, así que no sale en una tableta sino en una ventana. En su ficha lleva `vive: navegador`, y sus imágenes son `ventana-1.jpg` y un `panel-1.jpg`, `panel-2.jpg`… por cada cosa que hace. Se graban solas, con la extensión de verdad dentro de un correo inventado:

```bash
npm run extension -- apartado ../apartado
```

Hace falta repetirlo cuando cambie el aspecto del panel. `--solo video`, `--solo ventana` o `--solo panel` repiten solo esa parte. `cierre`, en la ficha, cambia el titular y la pregunta del final de la página.

Para esconder un programa sin borrar nada, pon `oculto: true` en su ficha: deja de salir en la portada y su página no se publica. Apartado está así hasta que salga; para enseñarlo, quita esa línea, borra su `redirects` de `vercel.json` y pon `ficha: '/programas/apartado'` en `lanzamiento`, en `src/ajustes.ts`.

Para que aparezca el botón «Probarlo», añade a la ficha la dirección donde está publicado: `prueba: https://…`.

## Dónde se cambia cada cosa

- `src/ajustes.ts`: el nombre, el titular, la presentación y tu contacto. El logotipo se dibuja solo con cualquier nombre. El contacto vacío no aparece en la web publicada; en `npm run dev` sale un aviso para que no se te olvide.
- `src/components/Oficios.astro`: la sección «¿Te suena?», con los tres servicios (webs, programas y bots). Las frases y los textos están al principio del archivo; las imágenes de webs y del programa salen solas de lo que haya en el portafolio.
- `src/components/Proceso.astro`: los tres pasos de «De una frase a la pantalla».
- `src/components/Pie.astro`: el formulario de contacto. Lo que se elige («Una web», «Un programa», «Un bot») es el asunto del correo que te llega. «Contesto en menos de un día» se cambia en `src/ajustes.ts`.
- `api/pide.js`: recibe los dos formularios (contacto y «Avísame») en Vercel y te los manda a info@agrndstudio.com con Resend. Necesita la variable `RESEND_LLAVE` en Vercel. `npm run prueba` lo comprueba sin mandar ningún correo de verdad.
- `src/styles/global.css`: los colores (arriba del todo), la letra y los márgenes. Las manchas del final usan los mismos colores.
- `src/scripts/secciones.ts`: el movimiento de cada sección. `lupa.ts` hace crecer las letras bajo el ratón y `manchas.ts` dibuja el fondo del cierre.

## Accesibilidad

Con «reducir movimiento» activado en el sistema no hay tramos fijos ni scroll suave: todo se ve en su tamaño final. Si el navegador no tiene WebGL, el fondo del cierre es un degradado.

## Publicar

La web se publica en Vercel desde la rama `main` de GitHub: cada vez que se sube un cambio, Vercel la monta y la actualiza sola en un par de minutos. `vercel.json` le dice que no instale las herramientas de grabar y cuánto tiempo puede guardar cada archivo el navegador.

La dirección está en `astro.config.mjs` (`site`). La imagen que sale al compartir el enlace es `public/compartir.jpg`; la de cada trabajo se hace sola con su primera captura.

También vale cualquier otro alojamiento estático: basta con subir la carpeta `dist` (unos 120 MB, por las copias de las webs y los vídeos).

## Licencias

Tipografía Special Gothic (SIL Open Font License). GSAP con su licencia estándar gratuita. Astro y Lenis, MIT. La herramienta de grabación usa ffmpeg (ffmpeg-static, GPL) solo en tu ordenador; no va en la web.
