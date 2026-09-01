import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  css: {
    preprocessorOptions: {
      // Usa el compilador moderno de Dart Sass y evita el warning de API legacy.
      scss: { api: 'modern-compiler' }
    }
  },
  build: {
    rollupOptions: {
      output: {
        // Separa las dependencias grandes del codigo de la app.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          firebase: ['firebase/app', 'firebase/firestore']
        }
      }
    }
  },
  server: {
    port: 5173,
    open: true
  }
})
