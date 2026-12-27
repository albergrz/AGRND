/**
 * Añade o actualiza un trabajo del portafolio.
 *
 *   npm run trabajo -- <nombre-corto> <carpeta o enlace> [--hasta 0.5] [--segundos 10] [--consulta arrancado] [--solo web|escritorio|movil]
 *
 * Con una carpeta: compila la web (si hace falta), la copia en public/webs/<nombre-corto>
 * y la graba. Con un enlace: solo la graba, porque ya está publicada.
 * --consulta añade algo a la dirección al grabar (?arrancado), por si la web tiene una puerta de entrada.
 * La primera vez crea también src/trabajos/<nombre-corto>.md para que escribas los textos.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opcion = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const hasta = Number(opcion('hasta', '1'));
const desde = Number(opcion('desde', '0'));
const segundos = Number(opcion('segundos', '10'));
const consulta = opcion('consulta', '');
const solo = opcion('solo', '');
const [slug, origen] = args;

if (!slug || !origen || !/^[a-z0-9-]+$/.test(slug)) {
  console.log('Uso: npm run trabajo -- <nombre-corto> <carpeta o enlace> [--desde 0] [--hasta 1] [--segundos 10]');
  process.exit(1);
}

const TIPOS = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', woff2: 'font/woff2', webp: 'image/webp', avif: 'image/avif', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', webm: 'video/webm' };
const FPS = 30;
const TEMPORAL = '.compilada-para-portafolio';
const destino = path.join(raiz, 'public/webs', slug);

/* ---------- 1. Copiar la web dentro del portafolio ---------- */

async function compilada(carpeta) {
  const pkg = path.join(carpeta, 'package.json');
  if (existsSync(pkg)) {
    const { dependencies = {} } = JSON.parse(await readFile(pkg, 'utf8'));
    if (dependencies.astro) {
      // En el mismo disco que la web: Astro no puede mover archivos de un disco a otro.
      const temporal = path.join(carpeta, 'node_modules', TEMPORAL);
      await rm(temporal, { recursive: true, force: true });
      console.log('Compilando…');
      const r = spawnSync(process.execPath, [path.join(carpeta, 'node_modules/astro/bin/astro.mjs'), 'build', '--outDir', temporal], { cwd: carpeta, encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`No se ha podido compilar:\n${r.stdout}\n${r.stderr}`);
      return temporal;
    }
  }
  for (const c of ['dist', 'publico', 'public', '.']) if (existsSync(path.join(carpeta, c, 'index.html'))) return path.join(carpeta, c);
  throw new Error(`No encuentro ningún index.html en ${carpeta}`);
}

/** Las webs usan rutas desde la raíz («/_astro/…»); aquí viven en /webs/<nombre-corto>/. */
async function traer(carpeta) {
  const base = await compilada(carpeta);
  await rm(destino, { recursive: true, force: true });
  await cp(base, destino, { recursive: true });
  const primeros = (await readdir(destino)).filter((n) => n !== 'index.html').map((n) => n.replace(/\.html$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const ruta = new RegExp(`(?<=["'\`(,\\s=])/(?=(?:${primeros.join('|')})(?:[/"'\`?#)\\s]|$))`, 'g');
  const inicio = /(\bhref=)(["'])\/(?=["'#?])/g;
  let n = 0;
  for (const f of await readdir(destino, { recursive: true })) {
    if (!/\.(html|js|css)$/.test(f)) continue;
    const p = path.join(destino, f);
    const antes = await readFile(p, 'utf8');
    const despues = antes.replace(ruta, `/webs/${slug}/`).replace(inicio, `$1$2/webs/${slug}/`);
    if (antes !== despues) { await writeFile(p, despues); n++; }
  }
  if (path.basename(base) === TEMPORAL) await rm(base, { recursive: true, force: true });
  console.log(`Copiada en public/webs/${slug} (${n} archivos con rutas ajustadas)`);
}

function servir() {
  const s = createServer(async (q, r) => {
    let p = path.join(raiz, 'public', decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (existsSync(p) && statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!existsSync(p)) { r.writeHead(404).end(); return; }
    const tipo = { 'content-type': TIPOS[path.extname(p).slice(1)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' }, todo = await readFile(p);
    const trozo = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range ?? '');   // los vídeos se piden a trozos
    if (!trozo) { r.writeHead(200, tipo).end(todo); return; }
    const i = Number(trozo[1]), j = Math.min(todo.length - 1, trozo[2] ? Number(trozo[2]) : Infinity);
    r.writeHead(206, { ...tipo, 'content-range': `bytes ${i}-${j}/${todo.length}` }).end(todo.subarray(i, j + 1));
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok(s)));
}

/* ---------- 2. Grabar el recorrido, fotograma a fotograma ---------- */

/** Reloj falso: la web avanza 1/30 s por foto, tarde lo que tarde cada captura. */
const reloj = () => {
  const real = performance.now.bind(performance), t0 = real(), d0 = Date.now();
  let falso = null, id = 1;
  const cola = new Map(), rafReal = window.requestAnimationFrame.bind(window);
  const ahora = () => falso ?? real();
  performance.now = ahora;
  Date.now = () => d0 + (ahora() - t0);
  window.requestAnimationFrame = (f) => { if (falso === null) return rafReal(f); cola.set(++id, f); return id + 1e9; };
  const cancelar = window.cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (n) => { if (n > 1e9) cola.delete(n - 1e9); else cancelar(n); };
  window.__congelar = () => { falso = real(); };
  window.__paso = (ms) => {
    falso += ms;
    for (const a of document.getAnimations()) { try { if (a.playState === 'running') a.pause(); if (a.playState === 'paused' && a.currentTime !== null) { a.currentTime += ms; const fin = a.effect?.getComputedTiming().endTime; if (Number(a.currentTime) >= Number(fin)) a.finish(); } } catch {} }
    const v = [...cola.values()]; cola.clear();
    for (const f of v) { try { f(falso); } catch (e) { console.error(e); } }
    // Los vídeos de la propia web también avanzan al ritmo de las fotos.
    return Promise.all([...document.querySelectorAll('video')].map((d) => {
      if (!d.paused) { d.__anda = true; d.pause(); }
      const c = d.getBoundingClientRect();
      if (!d.__anda || !d.duration || c.bottom < 0 || c.top > innerHeight) return null;
      return new Promise((ok) => { const fin = setTimeout(ok, 700); d.addEventListener('seeked', () => { clearTimeout(fin); ok(); }, { once: true }); d.currentTime = (d.currentTime + ms / 1000) % d.duration; });
    })).then(() => undefined);
  };
};

async function grabar(url, nombre, vista) {
  const carpeta = path.join(raiz, 'src/capturas', slug);
  const videos = path.join(raiz, 'public/videos');
  await mkdir(carpeta, { recursive: true });
  await mkdir(videos, { recursive: true });
  const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
  const nav = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'] });
  try {
    const p = await nav.newPage();
    await p.setViewport(vista);
    await p.evaluateOnNewDocument(reloj);
    await p.goto(url, { waitUntil: 'load', timeout: 45000 });
    await new Promise((r) => setTimeout(r, 4500)); // que termine su entrada
    await p.evaluate(() => window.__congelar());

    const total = segundos * FPS, foto = { type: 'jpeg', quality: 92, optimizeForSpeed: true };
    const salida = path.join(videos, `${slug}-${nombre}.mp4`);
    const ancho = vista.isMobile ? 540 : 1280;
    const f = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${ancho}:-2:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', vista.isMobile ? '32' : '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', salida]);
    f.stderr.on('data', (d) => process.stderr.write(d));
    const cerrado = new Promise((ok, mal) => f.on('close', (c) => (c ? mal(new Error(`ffmpeg: ${c}`)) : ok())));

    const alto = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const guardar = new Set([0, 0.2, 0.4, 0.6, 0.8].map((x) => Math.round(x * total)));
    let k = 0;
    for (let i = 0; i < total; i++) {
      // Quieto medio segundo, baja con arranque y frenada suaves, quieto al final.
      const x = Math.min(1, Math.max(0, (i / total - 0.05) / 0.9));
      const s = x < 0.15 ? (x * x) / (2 * 0.15 * 0.85) : x > 0.85 ? 1 - ((1 - x) ** 2) / (2 * 0.15 * 0.85) : (x - 0.075) / 0.85;
      await p.evaluate((y, ms) => { window.scrollTo({ top: y, behavior: 'instant' }); return window.__paso(ms); }, alto * (desde + (hasta - desde) * s), 1000 / FPS);
      const b = await p.screenshot(foto);
      if (!f.stdin.write(b)) await new Promise((r) => f.stdin.once('drain', r));
      if (guardar.has(i)) await sharp(Buffer.from(b)).jpeg({ quality: 88 }).toFile(path.join(carpeta, `${nombre}-${++k}.jpg`));
    }
    f.stdin.end();
    await cerrado;
    console.log(`Grabado ${nombre}: ${(statSync(salida).size / 1e6).toFixed(1)} MB, ${alto} px de recorrido`);
  } finally { await nav.close(); }
}

/* ---------- 3. Ficha con los textos ---------- */

const enlace = /^https?:/.test(origen);
async function ficha() {
  const f = path.join(raiz, 'src/trabajos', `${slug}.md`);
  if (existsSync(f)) return;
  const n = (await readdir(path.dirname(f)).catch(() => [])).length + 1;
  await mkdir(path.dirname(f), { recursive: true });
  await writeFile(f, `---
nombre: ${slug[0].toUpperCase()}${slug.slice(1)}
orden: ${n}
tipo: Escribe aquí qué es
frase: Una frase que lo cuente.
fecha: ${new Date().toISOString().slice(0, 7)}
enlace: ${enlace ? origen : `/webs/${slug}/`}
color: '#dff7c2'
---

Cuenta aquí la idea en dos o tres párrafos.
`);
  console.log(`Creada la ficha src/trabajos/${slug}.md: edítala con tus textos`);
}

const t = Date.now();
if (!enlace && (!solo || solo === 'web')) await traer(path.resolve(origen));
if (solo !== 'web') {
  const s = enlace ? null : await servir();
  const url = (enlace ? origen : `http://127.0.0.1:${s.address().port}/webs/${slug}/`) + (consulta && `?${consulta}`);
  const vistas = { escritorio: { width: 1440, height: 900 }, movil: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
  await Promise.all(Object.entries(vistas).filter(([n]) => !solo || solo === n).map(([n, v]) => grabar(url, n, v)));
  s?.close();
}
await ficha();
console.log(`Listo en ${Math.round((Date.now() - t) / 1000)} s`);
