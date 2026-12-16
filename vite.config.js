
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico'],

      workbox: {
        importScripts: ['/push-sw.js']
      },

      manifest: {
        name: 'WeatherPro',
        short_name: 'WeatherPro',
        description: 'Aplikasi cuaca dengan lokasi otomatis',
        theme_color: '#0b1728',
        background_color: '#0b1728',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: '/weather-icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/weather-icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
})
