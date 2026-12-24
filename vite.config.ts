import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  clearScreen: false,
  build: { target: ['safari15.4', 'chrome109'] },
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
});
