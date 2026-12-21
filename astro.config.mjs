import { defineConfig } from 'astro/config';

export default defineConfig({
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
});
