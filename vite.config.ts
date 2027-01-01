import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { version } from './package.json' with { type: 'json' };

export default defineConfig({
  // Rutas relativas: la misma compilación sirve en GitHub Pages y dentro de la app de Android.
  base: './',
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { port: 5190, strictPort: true },
  test: { include: ['src/**/*.test.ts'] },
});
