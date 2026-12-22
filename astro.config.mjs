import { defineConfig } from 'astro/config';

/** En `npm run dev` nadie busca el index.html de las carpetas de public/webs; aquí se le indica. */
const abreWebs = {
  name: 'abre-webs',
  configureServer(s) {
    s.middlewares.use((q, r, sigue) => {
      const m = /^(\/webs\/[a-z0-9-]+)(\/?)(\?.*)?$/.exec(q.url ?? '');
      if (m && !m[2]) { r.writeHead(302, { location: `${m[1]}/${m[3] ?? ''}` }).end(); return; }
      if (m) q.url = `${m[1]}/index.html${m[3] ?? ''}`;
      sigue();
    });
  },
};

export default defineConfig({
  // La dirección de verdad: de aquí salen los enlaces oficiales y la imagen que se ve al compartir.
  site: 'https://www.agrndstudio.com',
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
  vite: { plugins: [abreWebs] },
});
