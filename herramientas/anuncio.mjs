/**
 * Prepara el anuncio de un programa para la web.
 *
 *   npm run anuncio -- <nombre-corto> <vídeo.mp4> [vídeo vertical.mp4] [--portada 7]
 *   npm run anuncio -- <nombre-corto> --vertical <vídeo vertical.mp4> [--portada 7]     si solo hay vertical
 *
 * Deja en public/videos el anuncio con sonido, una copia pequeña y muda para la página
 * de inicio, y la imagen que se ve antes de darle a reproducir (el segundo de --portada).
 * Con el vertical, en el móvil sale ese. No hay que tocar nada más: la web lo encuentra sola.
 */
import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), i = args.indexOf('--portada');
const portada = i < 0 ? '7' : args.splice(i, 2)[1];
const j = args.indexOf('--vertical'), soloVertical = j < 0 ? undefined : args.splice(j, 2)[1];
const [slug, video, vertical = soloVertical] = args;

if (!slug || !(video || vertical) || !existsSync(path.join(raiz, 'src/programas', `${slug}.md`))) {
  console.log('Uso: npm run anuncio -- <nombre-corto> <vídeo.mp4> [vídeo vertical.mp4] [--portada 7]\nEl nombre corto es el de su ficha en src/programas.');
  process.exit(1);
}
for (const v of [video, vertical]) if (v && !existsSync(v)) { console.log(`No encuentro ${v}`); process.exit(1); }

const salida = (s) => path.join(raiz, 'public/videos', `${slug}-anuncio${s}`);
const lanza = (...a) => new Promise((ok, mal) => {
  const p = spawn(ffmpeg, ['-y', '-loglevel', 'error', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
  p.on('close', (c) => (c ? mal(new Error(`ffmpeg terminó con el error ${c}`)) : ok()));
});
const imagen = ['-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
const conSonido = [...imagen, '-crf', '24', '-c:a', 'aac', '-b:a', '128k'];
const foto = ['-frames:v', '1', '-q:v', '4'];

if (video) {
  await lanza('-i', video, ...conSonido, salida('.mp4'));
  await lanza('-i', video, '-vf', 'scale=1100:-2,fps=30', ...imagen, '-crf', '29', '-an', salida('-corto.mp4'));
  await lanza('-i', video, '-vf', 'scale=760:-2,fps=30', ...imagen, '-crf', '31', '-an', salida('-corto-movil.mp4'));
  await lanza('-ss', portada, '-i', video, ...foto, salida('.jpg'));
}
if (vertical) {
  await lanza('-i', vertical, ...conSonido, salida('-vertical.mp4'));
  await lanza('-ss', portada, '-i', vertical, ...foto, salida('-vertical.jpg'));
}
for (const s of ['.mp4', '-corto.mp4', '-corto-movil.mp4', '.jpg', '-vertical.mp4', '-vertical.jpg']) if (existsSync(salida(s))) console.log(path.relative(raiz, salida(s)), `${(statSync(salida(s)).size / 1e6).toFixed(1)} MB`);
