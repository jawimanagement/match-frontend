import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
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
  }
})
