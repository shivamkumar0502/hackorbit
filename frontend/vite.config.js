import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),tailwindcss()],
  // One stylesheet, in the order App.jsx imports it.
  build: { cssCodeSplit: false },
  server: { proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } } },
})
