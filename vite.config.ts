import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // GitHub Pages のプロジェクトサイトは /<リポジトリ名>/ の下で配信される。
  base: '/hoshi-no-gakko/',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
      manifest: {
        lang: 'ja',
        name: 'ほしの がっこう',
        short_name: 'ほしのがっこう',
        description: '小学 1 年生が、算数・国語・英語・プログラミングの考え方を遊びながら学べるゲーム。',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#1d2154',
        background_color: '#1d2154',
        categories: ['education', 'kids', 'games'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
