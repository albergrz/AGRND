/**
 * Prepara el teaser del próximo lanzamiento, que es lo primero que se ve al entrar en la web.
 *
 *   npm run lanzamiento -- <nombre-corto> <teaser vertical.mp4> <portada.png>
 *
 * Deja el vídeo en public/videos y la portada en src/capturas/<nombre-corto>. Los textos van en `lanzamiento`, en src/ajustes.ts.
 */
import { spawn } from 'node:child_process'; import { existsSync, mkdirSync, statSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import ffmpeg from 'ffmpeg-static'; import sharp from 'sharp';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), [slug, video, portada] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(slug ?? '') || !video || !portada) { console.log('Uso: npm run lanzamiento -- <nombre-corto> <teaser vertical.mp4> <portada.png>'); process.exit(1); }
for (const f of [video, portada]) if (!existsSync(f)) { console.log(`No encuentro ${f}`); process.exit(1); }
const v = path.join(raiz, 'public/videos', `${slug}-teaser.mp4`), foto = path.join(raiz, 'src/capturas', slug, 'teaser-1.jpg');
mkdirSync(path.dirname(foto), { recursive: true }); await sharp(portada).resize(1080, 1920, { fit: 'cover' }).jpeg({ quality: 90 }).toFile(foto);
// El del móvil es más pequeño, para que gaste menos datos.
const m = v.replace(/\.mp4$/, '-movil.mp4');
for (const [salida, escala, crf] of [[v, 'scale=810:-2', '27'], [m, 'scale=720:-2,fps=30', '29']]) await new Promise((ok, mal) => spawn(ffmpeg, ['-y', '-loglevel', 'error', '-i', video, '-vf', escala, '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', salida], { stdio: ['ignore', 'inherit', 'inherit'] }).on('close', (c) => (c ? mal(new Error(`ffmpeg terminó con el error ${c}`)) : ok())));
for (const f of [v, m, foto]) console.log(path.relative(raiz, f), `${(statSync(f).size / 1e6).toFixed(1)} MB`);
