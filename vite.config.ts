import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Le site est servi à la racine de https://junguck.is-a.dev (GitHub Pages).
// Trois pages : l'entrée et la version Jun (/), la version simple (/simple/), l'entreprise Shun (/shun/).
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: { port: 5199, strictPort: true },
  optimizeDeps: {
    entries: ['index.html', 'shun/index.html', 'simple/index.html', 'dev/*.html'],
    include: [
      'react', 'react-dom/client', 'three', '@react-three/fiber', '@react-three/drei', 'gsap', 'gsap/ScrollTrigger',
      'lenis', 'motion/react', 'ogl', 'pixi.js', 'p5', 'animejs', 'lottie-web', '@theatre/core', '@radix-ui/react-dialog',
    ],
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        shun: resolve(import.meta.dirname, 'shun/index.html'),
        simple: resolve(import.meta.dirname, 'simple/index.html'),
      },
    },
  },
})
