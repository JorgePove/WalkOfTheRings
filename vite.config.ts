import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Rutas relativas: la misma compilación sirve en GitHub Pages y dentro del APK.
  base: './',
  plugins: [react()],
  server: { port: 5190, strictPort: true },
  test: { include: ['src/**/*.test.ts'] },
});
