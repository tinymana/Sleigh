import { defineConfig } from 'vite';

// Relative base so the build works from any GitHub Pages subpath (e.g. /sleigh/).
export default defineConfig({
  base: './',
  build: { target: 'es2020', assetsInlineLimit: 0 },
  test: { environment: 'node' },
} as any);
