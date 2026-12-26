/**
 * Comprueba el formulario sin mandar ningún correo de verdad: hace de Resend y guarda lo que le llega.
 * `npm run build && npm run prueba`; con `npm run prueba -- abre` deja la web abierta en http://localhost:4330 para probarla a mano.
 */
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
const dist = fileURLToPath(new URL('../dist', import.meta.url)), PUERTO = 4330, buzon = [];
let falla = 0;
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const lee = async (q) => { const t = []; for await (const c of q) t.push(c); return Buffer.concat(t).toString(); };

const resend = http.createServer(async (q, r) => {
  const correo = JSON.parse(await lee(q));
  if (!falla) { buzon.push({ ...correo, huella: q.headers['idempotency-key'] }); console.log(`  ✉ ${correo.subject}`); }
  r.writeHead(falla || 200, { 'content-type': 'application/json' }).end(falla ? '{"name":"prueba"}' : '{"id":"prueba"}');
});
await new Promise((ok) => resend.listen(0, '127.0.0.1', ok));
process.env.RESEND_LLAVE = 'prueba'; process.env.RESEND_URL = `http://127.0.0.1:${resend.address().port}`;
const { POST } = await import('../api/pide.js');

const web = http.createServer(async (q, r) => {
  const ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (ruta === '/falla') { falla = falla ? 0 : 500; r.end(String(falla)); return; }
  if (ruta === '/buzon') { r.writeHead(200, { 'content-type': tipos['.html'] }).end(buzon.at(-1)?.html ?? 'Vacío'); return; }
  if (ruta === '/api/pide') {
    if (q.method !== 'POST') { r.writeHead(405).end(); return; }
    const s = await POST(new Request(`http://${q.headers.host}${q.url}`, { method: 'POST', headers: q.headers, body: await lee(q) }));
    r.writeHead(s.status, Object.fromEntries(s.headers)).end(await s.text()); return;
  }
  const base = normalize(join(dist, ruta));
  if (!base.startsWith(dist)) { r.writeHead(403).end(); return; }
  for (const f of extname(base) ? [base] : [join(base, 'index.html'), `${base}.html`]) try { const c = await readFile(f); r.writeHead(200, { 'content-type': tipos[extname(f)] ?? 'application/octet-stream' }).end(c); return; } catch {}
  r.writeHead(404).end('No está');
});
await new Promise((ok) => web.listen(PUERTO, ok));

const url = `http://localhost:${PUERTO}/api/pide`; let mal = 0, n = 0;
const manda = (cuerpo, cab = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${++n}`, ...cab }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) });
const mira = (que, bien) => { console.log(`${bien ? '✓' : '✗'} ${que}`); if (!bien) mal++; };
const bueno = { necesito: 'Quiero una web', idea: 'Para mi <b>panadería</b>', correo: 'ana@ejemplo.es' };
let s = await manda(bueno); const c = buzon.at(-1);
mira('llega a tu correo y se responde al cliente', s.status === 200 && c.to[0] === 'info@agrndstudio.com' && c.reply_to === bueno.correo && c.subject.startsWith('Quiero una web: Para mi'));
mira('lo que escriben no se cuela como código', !c.html.includes('<b>panadería') && c.html.includes('&lt;b&gt;'));
await manda(bueno); mira('el mismo mensaje dos veces lleva la misma huella', buzon.at(-1).huella === c.huella);
const van = buzon.length;
mira('sin correo no sale', (await manda({ ...bueno, correo: 'ana' })).status === 400);
mira('no se pueden colar otros destinatarios', (await manda({ ...bueno, correo: 'a@b.es,c@d.es' })).status === 400);
mira('vacío no sale', (await manda({ correo: bueno.correo })).status === 400);
mira('un robot no pasa', (await manda({ ...bueno, empresa: 'x' })).status === 200);
mira('desde otra web no sale', (await manda(bueno, { origin: 'https://otra.example' })).status === 403);
mira('algo ilegible no lo rompe', (await manda('{')).status === 400 && (await manda('null')).status === 400);
mira('algo enorme no entra', (await manda({ ...bueno, idea: 'a'.repeat(9000) })).status === 413);
mira('ninguno de esos te ha llegado', buzon.length === van);
falla = 500; mira('si el correo falla, lo dice', (await manda(bueno)).status === 502);
falla = 409; mira('si repite algo que ya llegó, no le sale un error', (await manda(bueno)).status === 200); falla = 0;
s = await manda(new URLSearchParams(bueno).toString(), { 'content-type': 'application/x-www-form-urlencoded' }); mira('funciona sin JavaScript', s.status === 200 && (await s.text()).includes('Recibido'));
s = await manda({ ...bueno, idea: 'uno\ndos', necesito: 'x\nBcc: y@z.es' }); mira('el asunto va en una sola línea', !buzon.at(-1).subject.includes('\n'));
const apunta = { aviso: 'Apartado', correo: 'luis@ejemplo.es' }, llevo = buzon.length;
s = await manda(apunta); const a = buzon.at(-1); mira('«Avísame» te llega con el correo a la vista', s.status === 200 && buzon.length === llevo + 1 && a.to[0] === 'info@agrndstudio.com' && a.subject === 'Lista de Apartado: luis@ejemplo.es' && a.reply_to === apunta.correo && a.html.includes('luis@ejemplo.es'));
await manda({ ...apunta, correo: 'Luis@ejemplo.es' }); mira('apuntarse dos veces lleva la misma huella', buzon.at(-1).huella === a.huella);
const van2 = buzon.length; mira('sin un correo que valga no se apunta', (await manda({ ...apunta, correo: 'luis' })).status === 400 && (await manda({ aviso: 'Apartado' })).status === 400); mira('un robot tampoco se apunta', (await manda({ ...apunta, empresa: 'x' })).status === 200 && buzon.length === van2);
s = await manda({ ...apunta, aviso: '<b>x</b>\nBcc: y@z.es' }); mira('en el aviso tampoco se cuela código', !buzon.at(-1).subject.includes('\n') && !buzon.at(-1).html.includes('<b>x'));
s = await manda(new URLSearchParams(apunta).toString(), { 'content-type': 'application/x-www-form-urlencoded' }); mira('«Avísame» funciona sin JavaScript', s.status === 200 && (await s.text()).includes('Apuntado'));
falla = 500; mira('si no se puede apuntar, lo dice', (await manda(apunta)).status === 502); falla = 0;
const cola = []; for (let i = 0; i < 27; i++) cola.push((await manda({ ...apunta, correo: `p${i}@ejemplo.es` }, { 'x-forwarded-for': '8.8.4.4' })).status); mira('caben 25 personas seguidas desde la misma red', cola.filter((x) => x === 200).length === 25 && cola.at(-1) === 429);
const seguidas = []; for (let i = 0; i < 7; i++) seguidas.push((await manda({ ...bueno, idea: `n${i}` }, { 'x-forwarded-for': '9.9.9.9' })).status);
mira('a la sexta seguida, para', seguidas.join() === '200,200,200,200,200,429,429');
console.log(mal ? `\n${mal} mal` : '\nTodo bien');
if (process.argv.includes('abre')) console.log(`\nAbierta en http://localhost:${PUERTO} (no manda correos de verdad). El último correo que te habría llegado, en http://localhost:${PUERTO}/buzon`);
else { web.close(); resend.close(); process.exitCode = mal ? 1 : 0; }
