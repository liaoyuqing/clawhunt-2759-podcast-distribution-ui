import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: { port: 5273, strictPort: true },
  preview: { port: 5273, strictPort: true },
  build: { outDir: 'dist', sourcemap: false },
  test: {
    environment: 'jsdom',
    globals: true,
    css: true,
    restoreMocks: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/__tests__/**/*.spec.{ts,tsx}'],
  },
});
