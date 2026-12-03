// vite.config.js
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // Load .env variables into process.env so api/analytics.js can read them locally
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)

  return {
    plugins: [
      react(),
      tailwindcss(),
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