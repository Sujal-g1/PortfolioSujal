// vite.config.js
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  // Load .env variables into process.env so api/analytics.js can read them locally
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        devOptions: {
          enabled: true, // Enables manifest & service worker on localhost during npm run dev
        },
        includeAssets: ['logo7.webp', 'apple-touch-icon.png'],
        manifest: {
          id: '/',
          name: 'Sujal Garg | Portfolio',
          short_name: 'Sujal',
          description: 'Full-Stack Developer & Software Engineer Portfolio',
          theme_color: '#000000',
          background_color: '#000000',
          display: 'standalone',
          start_url: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          globIgnores: ['**/assets/projects/*.png'],
          navigateFallbackDenylist: [/^\/api\//],
        },
      }),
      {
        name: 'local-vercel-api',
        configureServer(server) {
          server.middlewares.use('/api/analytics', async (req, res, next) => {
            try {
              const { default: handler } = await server.ssrLoadModule('/api/analytics.js')
              res.status = (code) => {
                res.statusCode = code
                return res
              }
              res.json = (data) => {
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify(data))
              }
              await handler(req, res)
            } catch (err) {
              next(err)
            }
          })
        },
      },
    ],
  }
})