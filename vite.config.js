import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  base: "/v2/",
  plugins: [
    react(),
    tailwindcss(),
  ],
  define: {
    global: {},
  },
  resolve: {
    alias: {
      '@/context': path.resolve(__dirname, 'src/context'),
      '@/pages': path.resolve(__dirname, 'src/pages'),
      '@/routes': path.resolve(__dirname, 'src/routes'),
      '@/api': path.resolve(__dirname, 'src/api'),
      '@/utils': path.resolve(__dirname, 'src/utils'),
      '@/component': path.resolve(__dirname, 'src/component'),
      '@/hooks': path.resolve(__dirname, 'src/hooks'),
      '@/models': path.resolve(__dirname, 'src/models'),
    }
  },
  build: {
    build: {
      minify: 'terser',
      // Configure esbuild to keep console logs
    },
    target: "esnext",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id) return;

          try {
            if (id.includes('node_modules')) {
              return 'vendor';
            }

            if (id.includes('/src/pages/admin/')) return 'admin';
            if (id.includes('/src/pages/dewan/')) return 'dewan';
            if (id.includes('/src/pages/nilai/')) return 'nilai';
            if (id.includes('/src/api/')) return 'api';
            if (id.includes('/src/components/')) return 'components';
            if (id.includes('/src/hooks/')) return 'hooks';
            if (id.includes('/src/models/')) return 'models';
            if (id.includes('/src/utils/')) return 'utils';
            if (id.includes('/src/context/')) return 'context';
          } catch (e) {
            console.warn('manualChunks error for:', id, e);
          }
        }
      }
    }
  },
  server: {
    watch: {
      ignored: [
        // Ignore changes in the "server" folder
        '**/server/**',
      ],
    },
  },
})
