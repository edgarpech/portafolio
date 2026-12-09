import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  build: {
    // No incrustar fuentes en base64: la CSP las bloquearía
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
  },
  // Pre-empaquetar al arrancar evita recargas a mitad de carga en desarrollo
  optimizeDeps: {
    include: ['vue', 'vue-router', 'gsap', 'gsap/ScrambleTextPlugin', 'lucide-vue-next'],
  },
})
