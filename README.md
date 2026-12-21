# AGRND

La web de la marca y su portafolio. Una bandada de pájaros acompaña el scroll: al principio están posados en los cables, luego echan a volar, escriben el nombre y se abren para enseñar cada trabajo. La página va del amanecer a la noche.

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

Tarda alrededor de un minuto. Opciones: `--segundos 14` alarga el vídeo; `--desde 0.1 --hasta 0.7` graba solo ese tramo de la página (0 es arriba, 1 abajo); `--solo web`, `--solo escritorio` o `--solo movil` repiten solo esa parte.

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
destacado: true          # true: ocupa la pantalla entera al bajar. false: va a «Más trabajos»
---

Dos o tres párrafos contando la idea. El primero sale más grande.
```

Con muchos trabajos, deja tres o cuatro como `destacado: true` y el resto en `false`: así la portada no se hace eterna.

## Dónde se cambia cada cosa

- `src/ajustes.ts`: el nombre de la marca, el titular y tu contacto. El nombre también es lo que escriben los pájaros, así que se actualiza solo. El contacto vacío no aparece en la web publicada; en `npm run dev` sale un aviso para que no se te olvide.
- `src/pages/index.astro`: los textos de «Cada web empieza por…» y la lista de servicios.
- `src/styles/global.css`: colores del cielo a cada hora, letras y márgenes.
- `src/components/Marca.astro`: marcas invisibles repartidas por la página. Cuando el scroll llega a una, la bandada cambia de forma (`posada`, `nube`, `nombre`, `abierta`) o el cielo cambia de hora.
- `src/scripts/bandada.ts`: cómo vuelan. La posición y la velocidad de cada pájaro las calcula la tarjeta gráfica: 9.000 en escritorio y 4.400 en móvil.
- `src/scripts/secciones.ts`: el movimiento de cada sección: el cable que se abre como un ojo, el texto que se enciende y el panel con el borde curvo.

## Accesibilidad y equipos sin tarjeta gráfica

Con «reducir movimiento» activado en el sistema, no hay escenas fijas ni scroll suave: los trabajos se ven como tarjetas normales y los pájaros se quedan quietos en sus cables. Si el navegador no tiene WebGL 2, la página funciona igual, sin pájaros.

## Publicar

Sube la carpeta `dist` a cualquier alojamiento estático gratuito (Cloudflare Pages, Netlify o Vercel). Pesa unos 48 MB porque lleva dentro las copias de Cota y Sirgo y los vídeos.

## Licencias

Tipografías Newsreader y Hanken Grotesk (SIL Open Font License). GSAP con su licencia estándar gratuita. Astro y Lenis, MIT. La herramienta de grabación usa ffmpeg (ffmpeg-static, GPL) solo en tu ordenador; no va en la web.
