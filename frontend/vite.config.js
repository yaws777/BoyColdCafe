import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Caches the app files so the site opens without a connection.
    VitePWA({
      registerType: 'autoUpdate',
      manifest: { name: 'BoyColdCafe', short_name: 'BoyColdCafe' },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,wasm}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  // PowerSync uses web workers and WASM files that Vite must not pre-bundle.
  optimizeDeps: { exclude: ['@powersync/web'] },
  worker: { format: 'es' },
})
