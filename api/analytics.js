// api/analytics.js
import { createClient } from '@supabase/supabase-js'

const VERCEL_API = 'https://api.vercel.com/v1/query/web-analytics'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const supabaseKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({ error: 'Supabase environment variables are missing' })
  }

  try {
    const authorization = req.headers.authorization
    if (!authorization?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const accessToken = authorization.slice(7)

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
    })

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(accessToken)

    if (userError || !user) {
      return res.status(401).json({ error: 'Invalid session' })
    }

    const { data: isAdmin, error: adminError } = await supabase.rpc('is_chat_admin')

    if (adminError || !isAdmin) {
      return res.status(403).json({ error: 'Admin access required' })
    }

    const token = process.env.VERCEL_ACCESS_TOKEN
    const projectId = process.env.VERCEL_PROJECT_ID

    if (!token || !projectId) {
      return res.status(500).json({
        error: 'VERCEL_ACCESS_TOKEN or VERCEL_PROJECT_ID is missing in environment variables',
      })
    }

    const until = new Date()
    const since = new Date()
    since.setDate(since.getDate() - 29)

    const formatDate = (date) => date.toISOString().slice(0, 10)

    const commonParams = {
      projectId,
      since: formatDate(since),
      until: formatDate(until),
    }

    if (process.env.VERCEL_TEAM_ID) {
      commonParams.teamId = process.env.VERCEL_TEAM_ID
    }

    const fetchAnalytics = async (dimension) => {
      const params = new URLSearchParams({
        ...commonParams,
        by: dimension,
        limit: '10',
      })

      const response = await fetch(`${VERCEL_API}/visits/aggregate?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Vercel API (${response.status}): ${errorText}`)
      }

      const result = await response.json()
      return result.data || []
    }

    const [daily, pages, countries, referrers, devices] = await Promise.all([
      fetchAnalytics('day'),
      fetchAnalytics('requestPath'),
      fetchAnalytics('country'),
      fetchAnalytics('referrerHostname'),
      fetchAnalytics('deviceType'),
    ])

    const totals = daily.reduce(
      (acc, item) => ({
        pageviews: acc.pageviews + (Number(item.pageviews) || 0),
        visitors: acc.visitors + (Number(item.visitors) || 0),
      }),
      { pageviews: 0, visitors: 0 }
    )

    return res.status(200).json({
      totals,
      daily,
      pages,
      countries,
      referrers,
      devices,
      updatedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Analytics endpoint error:', error)
    return res.status(500).json({
      error: error.message || 'Unable to load analytics',
    })
  }
}