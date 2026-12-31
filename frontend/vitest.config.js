import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Test runner for the route guards.
 *
 * Kept separate from vite.config.js so the dev server and the production build
 * keep their own settings (the dev proxy in particular). Same React plugin, so
 * JSX in tests behaves exactly like JSX in the app.
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    css: false,
    include: ['src/**/*.test.{js,jsx}'],
    restoreMocks: true
  }
});
