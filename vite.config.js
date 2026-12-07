import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['WinataJaya.png'],
      manifest: {
        name: 'Toko Pakan Winata Jaya - Stok & Keuangan',
        short_name: 'Winata Jaya',
        description: 'Aplikasi manajemen stok pakan hewan dan pencatatan transaksi UMKM',
        theme_color: '#198754',
        background_color: '#f4f7f6',
        display: 'standalone',
        start_url: '/',
        icons: [
          {
            src: 'WinataJaya.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'WinataJaya.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
})