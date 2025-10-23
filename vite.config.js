import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 11133,
    proxy: {
      '/api': {
        target: 'http://localhost:11134',
        changeOrigin: true
      },
      '/imgshow': {
        target: 'http://localhost:11134',
        changeOrigin: true
      }
    }
  }
});
