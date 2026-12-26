/**
 * Recibe los dos formularios de la web, el de contacto y el de «Avísame» del próximo lanzamiento, y te los manda por correo con Resend. Corre en Vercel, no en el navegador.
 * Necesita en Vercel la variable RESEND_LLAVE (una clave de Resend que solo pueda enviar). Al responder a ese correo, le contestas al cliente.
 */
const PARA = 'info@agrndstudio.com', DE = 'Web de AGRND <web@agrndstudio.com>', MINUTOS = 10, visitas = new Map();
const limpio = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n), linea = (v, n) => limpio(v, n).replace(/\s+/g, ' ');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Como mucho tantos mensajes cada 10 minutos desde el mismo sitio. */
function insiste(ip, maximo) {
  const ahora = Date.now(), v = (visitas.get(ip) ?? []).filter((t) => ahora - t < MINUTOS * 60000);
  if (visitas.size > 5000) visitas.clear();
  visitas.set(ip, [...v, ahora]);
  return v.length >= maximo;
}

/** Te lo manda. La misma huella para el mismo mensaje: si le dan dos veces al botón, llega uno. */
async function envia({ huella, correo, ...carta }) {
  const clave = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(huella)))].map((b) => b.toString(16).padStart(2, '0')).join('');
  try {
    const r = await fetch(process.env.RESEND_URL ?? 'https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { authorization: `Bearer ${process.env.RESEND_LLAVE}`, 'content-type': 'application/json', 'idempotency-key': `idea-${clave}` }, body: JSON.stringify({ from: DE, to: [PARA], reply_to: correo, ...carta }) });
    // 409: ese mismo mensaje ya había llegado antes.
    if (r.ok || r.status === 409) return true;
    console.error('Resend', r.status, (await r.json().catch(() => ({}))).name);
  } catch (e) { console.error('Resend', e.name); }
  return false;
}

export async function POST(peticion) {
  const json = peticion.headers.get('content-type')?.includes('application/json');
  // Sin JavaScript, el navegador enseña esta respuesta tal cual; con él, la lee la página.
  const di = (estado, texto) => json ? Response.json({ texto }, { status: estado }) : new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>AGRND</title><body style="font:600 1.5rem/1.3 sans-serif;padding:12vmin;background:#dff7c2;color:#14281a"><p>${texto}</p><p><a href="/" style="color:inherit">Volver a la web</a></p>`, { status: estado, headers: { 'content-type': 'text/html; charset=utf-8' } });

  const origen = peticion.headers.get('origin'), casa = peticion.headers.get('x-forwarded-host') ?? peticion.headers.get('host');
  if (origen && (!URL.canParse(origen) || new URL(origen).host !== casa)) return di(403, 'Este formulario solo funciona desde la web de AGRND.');
  let d;
  try {
    const crudo = await peticion.text();
    if (crudo.length > 8000) return di(413, 'Es demasiado largo. Cuéntamelo en menos palabras.');
    d = json ? JSON.parse(crudo) : Object.fromEntries(new URLSearchParams(crudo));
    if (!d || typeof d !== 'object') throw 0;
  } catch { return di(400, 'No he entendido el mensaje. Prueba otra vez.'); }

  // Este hueco no se ve en la página: si viene relleno, lo ha escrito un robot.
  if (d.empresa) return di(200, 'Recibido.');
  const correo = linea(d.correo, 200), idea = limpio(d.idea, 1000), quiere = linea(d.necesito, 60) || 'Tengo una idea', aviso = linea(d.aviso, 60), ip = peticion.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(correo)) return di(400, aviso ? 'Revisa tu correo: así no te llegaría.' : 'Revisa tu correo: así no podría contestarte.');
  if (!aviso && !idea && !d.necesito) return di(400, 'Cuéntame algo, aunque sea una frase.');
  // Mucha gente con el mismo operador de móvil sale por la misma dirección: para apuntarse a un lanzamiento hay más margen.
  if (aviso ? insiste(`aviso ${ip}`, 25) : insiste(ip, 5)) return di(429, aviso ? 'Se está apuntando mucha gente a la vez. Prueba en unos minutos.' : 'Ya me han llegado varios mensajes tuyos. Te contesto enseguida.');
  if (!process.env.RESEND_LLAVE) { console.error('Falta RESEND_LLAVE en Vercel'); return di(503, 'Ahora mismo no se puede enviar.'); }

  if (aviso) return await envia({ huella: `aviso|${aviso}|${correo.toLowerCase()}`, correo, subject: `Lista de ${aviso}: ${correo}`, text: `${correo} quiere que le avises cuando salga ${aviso}.\n\nPara verlos todos, busca en tu Gmail: "Lista de ${aviso}"`,
    html: `<div style="font:16px/1.5 Helvetica,Arial,sans-serif;color:#14281a;max-width:520px;margin:0 auto;padding:24px"><p style="display:inline-block;margin:0 0 18px;padding:6px 14px;border-radius:12px;background:#bdf09a;font-weight:bold">Quiere que le avises</p><p style="margin:0 0 22px;font-size:24px;line-height:1.3;font-weight:bold;word-break:break-word"><a href="mailto:${esc(correo)}" style="color:#14281a;text-decoration:none">${esc(correo)}</a></p><p style="margin:0;color:#536558;font-size:14px">Se ha apuntado en la web para saber cuándo sale ${esc(aviso)}. Para verlos todos, busca en tu Gmail «Lista de ${esc(aviso)}».</p></div>` })
    ? di(200, 'Apuntado. Te escribo el día que salga.') : di(502, 'No te he podido apuntar.');

  const antes = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(Date.now() + 864e5), corta = idea.replace(/\s+/g, ' ');
  const asunto = corta ? `${quiere}: ${corta.length > 60 ? `${corta.slice(0, 58)}…` : corta}` : quiere;
  const text = `${quiere}\n\n${idea || '(No ha escrito nada más.)'}\n\nSu correo: ${correo}\n\nDale a «Responder» y le llega. La web le ha prometido respuesta en menos de un día: tienes hasta el ${antes}.`;
  const html = `<div style="font:16px/1.5 Helvetica,Arial,sans-serif;color:#14281a;max-width:520px;margin:0 auto;padding:24px"><p style="display:inline-block;margin:0 0 18px;padding:6px 14px;border-radius:12px;background:#bdf09a;font-weight:bold">${esc(quiere)}</p><p style="margin:0 0 22px;font-size:24px;line-height:1.3;font-weight:bold;white-space:pre-line">${esc(idea) || 'No ha escrito nada más.'}</p><p style="margin:0 0 22px">Su correo: <a href="mailto:${esc(correo)}" style="color:#14281a;font-weight:bold">${esc(correo)}</a></p><p style="margin:0;color:#536558;font-size:14px">Dale a «Responder» y le llega. La web le ha prometido respuesta en menos de un día: tienes hasta el ${antes}.</p></div>`;
  return await envia({ huella: `${correo}|${quiere}|${idea}`, correo, subject: asunto, text, html }) ? di(200, 'Recibido. Te contesto en menos de un día.') : di(502, 'No se ha podido enviar.');
}
