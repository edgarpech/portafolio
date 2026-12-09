import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  // Pre-empaqueta las dependencias al arrancar el servidor de desarrollo.
  // Evita que Vite las "descubra" al navegar a una vista con carga diferida
  // y recargue la página a mitad de la carga (pantalla en blanco al refrescar).
  optimizeDeps: {
    include: ['vue', 'vue-router', 'gsap', 'gsap/ScrambleTextPlugin', 'lucide-vue-next'],
  },
})
