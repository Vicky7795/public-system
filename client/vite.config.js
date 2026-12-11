import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/react-dom/') || id.includes('\\react-dom\\') ||
              id.includes('/react-router-dom/') || id.includes('\\react-router-dom\\') ||
              id.includes('/react-router/') || id.includes('\\react-router\\') ||
              id.includes('/react/') || id.includes('\\react\\')) {
            return 'react-vendor';
          }
          if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-vendor')) {
            return 'charts';
          }
          if (id.includes('leaflet')) {
            return 'maps';
          }
          if (id.includes('i18next')) {
            return 'i18n';
          }
          if (id.includes('lucide-react')) {
            return 'icons';
          }
        }
      }
    }
  },
  server: {
    host: true,
    port: 3000,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
      },
      '/socket.io': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        ws: true,
      }
    }
  },
})