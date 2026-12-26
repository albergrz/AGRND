/**
 * Graba una extensión de Gmail para el portafolio: la extensión de verdad, dentro del correo de mentira con el que se prueba.
 *
 *   npm run extension -- apartado ../apartado [--solo video|ventana|panel]
 *
 * Deja en src/capturas/<nombre> la ventana entera (ventana-1) y el panel de cerca, uno por cada cosa que hace (panel-1, panel-2…),
 * y en public/videos/<nombre>-demo.mp4 un recorrido mudo que se repite. Los correos son inventados y no sale nada a internet.
 */
import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), i = args.indexOf('--solo');
const solo = i < 0 ? '' : args.splice(i, 2)[1];
const [slug, carpeta] = args;
if (!slug || !carpeta || !existsSync(path.join(carpeta, 'extension/manifest.json'))) {
  console.log('Uso: npm run extension -- <nombre-corto> <carpeta del programa>\nLa carpeta tiene que llevar dentro «extension» y «taller/pruebas/gmail-falso.html».');
  process.exit(1);
}
// Se graba una copia con todo abierto: así no sale el candado de lo que es de pago y no se toca la de verdad.
const EXT = await mkdtemp(path.join(tmpdir(), 'extension-copia-')), VENTA = path.join(EXT, 'venta.js');
await cp(path.resolve(carpeta, 'extension'), EXT, { recursive: true });
if (existsSync(VENTA)) await writeFile(VENTA, (await readFile(VENTA, 'utf8')).replace(/todo: false/, 'todo: true'));
const CHROME = process.env.CHROMIUM ?? path.join(homedir(), 'AppData/Local/ms-playwright/chromium-1260/chrome-win64/chrome.exe');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Remitentes sin marcas. La dirección es la que reconoce la extensión y no se ve. */
const CORREOS = [
  ['Tienda de ropa', 'a@zara.com', 'Tu pedido ha salido'], ['Boletín semanal', 'b@boletin.example', 'Las 10 noticias de hoy'], ['Mensajería', 'c@seur.com', 'Tu envío está en reparto'], ['Superofertas', 'd@ofertas.example', 'Solo hoy: −40 % en todo'],
  ['Lucía', 'lucia.ejemplo@gmail.com', '¿Quedamos el sábado?'], ['Tu banco', 'e@bbva.es', 'Tu extracto está disponible'], ['Hotel Mirador', 'i@booking.com', 'Tu reserva está confirmada'], ['Mensajería', 'g@correos.es', 'Entrega prevista mañana'],
  ['Gestoría Robles', 'h@gestoria.example', 'Papeles del trimestre'], ['Series y cine', 'f@netflix.com', 'Novedades de la semana'], ['Club de pádel', 'j@padel.example', 'Pista reservada'], ['Tienda de deporte', 'k@decathlon.es', 'Factura de tu compra'],
  ['Tren', 'm@renfe.es', 'Tus billetes a Valencia'], ['Música', 'l@spotify.com', 'Tu recibo de diciembre'], ['Tienda de ropa', 'n@zara.com', 'Devolución recibida'], ['Academia', 'o@academia.example', 'Empieza el curso de enero'],
  ['Pagos', 'p@paypal.es', 'Recibo de tu pago'], ['Segunda mano', 'q@vinted.es', 'Has vendido un artículo'], ['Vuelo', 's@vueling.com', 'Tu tarjeta de embarque'], ['Tienda de casa', 't@ikea.es', 'Tu carrito te espera'],
];
const COLOR = { Tiendas: ['#dcf0ff', '#0b6bc0'], Banco: ['#f3e5fc', '#7b40ad'], Paquetes: ['#ffe9cf', '#8f4e00'], Viajes: ['#d8f4ee', '#00786a'] };
const html = (await readFile(path.join(carpeta, 'taller/pruebas/gmail-falso.html'), 'utf8'))
  .replace(/const CORREOS=\[.*?\]\];/s, () => `const CORREOS=${JSON.stringify(CORREOS)};`)
  .replace(/1–50 de 235/, '1–50 de 8.412').replace(':235;', ':8412;').replace("'#inbox',6969", "'#inbox','8.412'");
/** Lo que Gmail trae y al de pruebas le falta: botón de redactar, casillas y las etiquetas de color en cada correo. */
const ESTILO = `.item{justify-content:space-between}.item .n{font-variant-numeric:tabular-nums}nav::before{content:"Redactar";display:block;width:138px;margin:0 0 16px 8px;padding:18px 0 18px 26px;border-radius:16px;background:#c2e7ff;color:#001d35;font-weight:500}
td.q::before{content:"☐  ☆";white-space:pre;color:#b4b8bf;font-weight:400;margin-right:12px}td.q{width:232px!important}
.et{display:inline-block;margin-right:8px;padding:0 7px;border-radius:5px;font-size:12px;line-height:19px;font-weight:500;animation:et .45s cubic-bezier(.2,1.3,.3,1) both}@keyframes et{from{opacity:0;transform:scale(.3)}}
#raton{position:fixed;z-index:9999;left:0;top:0;width:26px;pointer-events:none;transition:transform .7s cubic-bezier(.5,0,.15,1);filter:drop-shadow(0 2px 3px #0005)}#raton.pulsa svg{transform:scale(.8)}#raton svg{display:block;transition:transform .12s;transform-origin:20% 10%}`;

const abiertos = [];
const abre = () => puppeteer.launch({ executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--hide-scrollbars'] });
/** Cada parte abre su propio navegador, sin estrenar: así van a la vez y ninguna se encuentra el correo ya ordenado. */
async function correo(ancho, alto, escala) {
  const b = await abre(); abiertos.push(b);
  const ctx = await b.newPage(); await ctx.setViewport({ width: ancho, height: alto, deviceScaleFactor: escala }); await ctx.setRequestInterception(true);
  ctx.on('request', (r) => (r.url().startsWith('https://mail.google.com/') ? r.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: html }) : /^https?:/.test(r.url()) ? r.abort() : r.continue()));
  await ctx.goto('https://mail.google.com/mail/u/0/#inbox'); await ctx.waitForSelector('#apartado-panel'); await ctx.addStyleTag({ content: ESTILO }); await espera(1800);
  const dentro = (f, ...a) => ctx.evaluate(new Function('...a', `const R=document.getElementById('apartado-panel').shadowRoot;return (${f})(R,...a)`), ...a);
  /** Dónde está el centro de un botón: por su texto, o el interruptor de una categoría. */
  const sitio = (que, cual) => dentro(`(R,q,c)=>{const e=q==='interruptor'?[...R.querySelectorAll('.tarjeta')].find(t=>t.querySelector('.nombre')?.textContent.trim()===c)?.querySelector('.interruptor'):[...R.querySelectorAll(q)].filter(x=>x.getClientRects().length).find(x=>x.textContent.trim().startsWith(c)||x.getAttribute('aria-label')===c);if(!e)throw new Error('No está: '+q+' '+c);e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}`, que, cual);
  const toca = async (que, cual) => { const [x, y] = await sitio(que, cual); await ctx.mouse.click(x, y); };
  const listo = () => ctx.waitForFunction(() => document.getElementById('apartado-panel').shadowRoot.querySelector('.nota')?.textContent.startsWith('Listo'), { timeout: 30000 });
  /** Pone en cada correo de la lista la etiqueta que le ha tocado, como hace Gmail. */
  const etiqueta = (paso) => ctx.evaluate((COLOR, paso) => {
    const m = JSON.parse(localStorage.gmail ?? '{}').m ?? {}; let i = 0;
    for (const f of document.querySelectorAll('.lista tr')) { const de = f.querySelector('[email]').getAttribute('email'), n = Object.keys(m).find((k) => m[k].some((c) => c[1] === de)); if (!n || f.querySelector('.et')) continue; const s = document.createElement('span'); s.className = 'et'; s.textContent = n; const [c, t] = COLOR[n] ?? ['#ececf0', '#3c4043']; s.style.cssText = `background:${c};color:${t};animation-delay:${i++ * paso}ms`; f.querySelector('.bog').before(s); }
  }, COLOR, paso);
  return { p: ctx, dentro, sitio, toca, listo, etiqueta };
}

const capturas = path.join(raiz, 'src/capturas', slug); await mkdir(capturas, { recursive: true });
const jpg = async (png, nombre, ancho) => { await sharp(png).resize({ width: ancho }).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toFile(path.join(capturas, `${nombre}.jpg`)); console.log('captura', nombre); };

/* ---------- 1. El recorrido ---------- */
async function recorrido() {
  const v = await correo(1200, 750, 2), cdp = await v.p.createCDPSession(), tomas = await mkdtemp(path.join(tmpdir(), 'extension-')), cuadros = [];
  await v.p.evaluate(() => { const r = document.createElement('div'); r.id = 'raton'; r.innerHTML = '<svg viewBox="0 0 26 30"><path d="M4 2v21l5.600-5 3.500 8.200 3.900-1.700-3.500-8H21Z" fill="#111" stroke="#fff" stroke-width="1.800" stroke-linejoin="round"/></svg>'; r.style.transform = 'translate(560px,560px)'; document.body.append(r); });
  const lleva = async (x, y, ms = 700) => { await v.p.evaluate((x, y, ms) => { const r = document.getElementById('raton'); r.style.transitionDuration = `${ms}ms`; r.style.transform = `translate(${x - 4}px,${y - 2}px)`; }, x, y, ms); await espera(ms + 60); };
  const pulsa = async (x, y) => { await v.p.evaluate(() => document.getElementById('raton').classList.add('pulsa')); await espera(90); await v.p.mouse.click(x, y); await v.p.evaluate(() => document.getElementById('raton').classList.remove('pulsa')); };
  const va = async (que, cual, ms) => { const [x, y] = await v.sitio(que, cual); await lleva(x, y, ms); await pulsa(x, y); };
  let grabando = true;
  cdp.on('Page.screencastFrame', async (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (grabando) cuadros.push({ t: f.metadata.timestamp, d: f.data }); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 2400, maxHeight: 1500, everyNthFrame: 1 });
  await espera(900);
  for (const c of ['Tiendas', 'Banco', 'Paquetes', 'Viajes']) { await va('interruptor', c, c === 'Tiendas' ? 800 : 420); await espera(160); }
  await espera(300); await va('.negro', 'Ordenar 4', 600); await espera(800); await va('.nota .negro', 'Ordenar', 450); await espera(500);
  const corte = Date.now() / 1000; await v.listo(); await espera(500); await v.p.evaluate(() => { if (location.hash !== '#inbox') location.hash = '#inbox'; }); await espera(700);
  const sigue = Date.now() / 1000; await v.etiqueta(70); await espera(1700);
  const cerrar = await v.sitio('.nota .claro', 'Cerrar').catch(() => null); if (cerrar) { await lleva(...cerrar, 600); await pulsa(...cerrar); await espera(700); }
  const viajes = await v.p.evaluate(() => { const r = [...document.querySelectorAll('nav .item')].find((e) => e.textContent.startsWith('Viajes')).getBoundingClientRect(); return [r.left + 60, r.top + r.height / 2]; });
  await lleva(...viajes, 900); await v.p.evaluate(() => { document.getElementById('raton').classList.add('pulsa'); location.hash = '#label/Viajes'; setTimeout(() => document.getElementById('raton').classList.remove('pulsa'), 120); }); await espera(2600);
  grabando = false; await cdp.send('Page.stopScreencast');
  // Se quita el rato en que Gmail pasa por sus ajustes: queda un corte limpio de «ordenando» a «listo».
  const salto = sigue - corte, utiles = cuadros.filter((c) => c.t < corte || c.t > sigue).map((c) => ({ ...c, t: c.t > sigue ? c.t - salto : c.t }));
  const lista = []; for (const [i, c] of utiles.entries()) { const f = path.join(tomas, `${String(i).padStart(4, '0')}.jpg`); await writeFile(f, Buffer.from(c.d, 'base64')); lista.push(`file '${f.replaceAll('\\', '/')}'\nduration ${Math.max(0.001, (utiles[i + 1]?.t ?? c.t + 0.6) - c.t).toFixed(4)}`); }
  lista.push(lista.at(-1).split('\n')[0]); await writeFile(path.join(tomas, 'lista.txt'), lista.join('\n'));
  const demo = path.join(raiz, 'public/videos', `${slug}-demo.mp4`);
  await new Promise((ok, mal) => spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tomas, 'lista.txt'), '-vf', 'fps=30,scale=1600:-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', demo], { stdio: 'inherit' }).on('close', (c) => (c ? mal(new Error(`ffmpeg: ${c}`)) : ok())));
  console.log('vídeo', (statSync(demo).size / 1e6).toFixed(1), 'MB,', utiles.length, 'cuadros,', (utiles.at(-1).t - utiles[0].t).toFixed(1), 's'); await rm(tomas, { recursive: true, force: true }); 

}

/* ---------- 2. La ventana quieta ---------- */
async function ventana() {
  const w = await correo(1200, 750, 2); for (const c of ['Tiendas', 'Banco', 'Paquetes', 'Viajes']) { await w.toca('interruptor', c); await espera(120); }
  await w.toca('.negro', 'Ordenar 4'); await espera(700); await w.toca('.nota .negro', 'Ordenar'); await w.listo(); await espera(500); await w.p.evaluate(() => { location.hash = '#inbox'; }); await espera(700); await w.etiqueta(0); await w.toca('.nota .claro', 'Cerrar').catch(() => {}); await espera(1200);
  await jpg(await w.p.screenshot(), 'ventana-1', 2360); 

}

/* ---------- 3. El panel de cerca ---------- */
async function panel(q, n) {
  await q.p.mouse.move(300, 780); await espera(900);
  const r = await q.dentro(`R=>{const r=R.querySelector('.panel').getBoundingClientRect();return{x:r.left,y:r.top,width:r.width,height:r.height}}`); console.log(`panel-${n}`, r.width, r.height);
  await jpg(await q.p.screenshot({ clip: r }), `panel-${n}`, 1000);
}
/** Deja abierta la ficha de una categoría, esté como esté. */
const despliega = async (q, cual) => { if (await q.dentro(`R=>R.querySelector('.abierta .nombre')?.textContent.trim()??''`) !== cual) await q.toca('.nombre', cual); await espera(700); };
const enciende = async (q) => { for (const c of ['Tiendas', 'Banco', 'Paquetes', 'Viajes']) { await q.toca('interruptor', c); await espera(350); } };
async function eligiendo() {
  const q = await correo(1300, 790, 3);
  await enciende(q); await despliega(q, 'Tiendas'); await panel(q, 1);
  await q.toca('.abierta .texto', 'Ajustar'); await panel(q, 3);
  await despliega(q, 'Nueva regla'); await q.toca('.chip', 'Gestoría Robles'); await panel(q, 4);
}
async function ordenado() {
  const q = await correo(1300, 790, 3);
  await enciende(q); await q.toca('.negro', 'Ordenar 4'); await espera(700); await q.toca('.nota .negro', 'Ordenar'); await q.listo(); await espera(500);
  await q.toca('.nota .claro', 'Cerrar'); await espera(500); await despliega(q, 'Viajes'); await panel(q, 2);
}

const partes = { video: [recorrido], ventana: [ventana], panel: [eligiendo, ordenado] };
try { await Promise.all((solo ? partes[solo] : Object.values(partes).flat()).map((f) => f())); } finally { await Promise.all(abiertos.map((b) => b.close())); await rm(EXT, { recursive: true, force: true }); }
