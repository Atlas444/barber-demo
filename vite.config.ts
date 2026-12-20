import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { brand } from './src/data/brand.ts'

export default defineConfig({
  build: {
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'motion', test: /node_modules[\\/](framer-motion|motion-|gsap|lenis)/ }] } } },
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      // Sekme başlığı ve açıklama da brand.ts'ten gelir.
      name: 'brand-html',
      transformIndexHtml: (html) =>
        html.replaceAll('%TITLE%', brand.seo.title).replaceAll('%DESCRIPTION%', brand.seo.description),
    },
  ],
})
