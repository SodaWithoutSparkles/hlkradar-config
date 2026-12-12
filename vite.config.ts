import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [
    vue(),
    tailwind(),
    VitePWA({
      manifest: {
        name: 'HLK Radar Configurator',
        short_name: 'HLK Radar',
        theme_color: '#106d61',
        background_color: '#f6f7f5',
        icons: [{ src: 'radar.svg', sizes: 'any', type: 'image/svg+xml' }],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg}'] },
    }),
  ],
  test: { include: ['**/*.test.ts'], exclude: ['node_modules/**', 'dist/**'] },
})
