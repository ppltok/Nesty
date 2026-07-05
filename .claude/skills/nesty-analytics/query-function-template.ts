// TEMPORARY read-only analytics query function — deploy, query, DELETE immediately.
// See .claude/skills/nesty-analytics/SKILL.md. Never leave this deployed.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const QUERY_SECRET = '__QUERY_SECRET__'

serve(async (req) => {
  const jsonHeaders = { 'Content-Type': 'application/json' }
  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'POST only' }), { status: 405, headers: jsonHeaders })
    }
    if (req.headers.get('x-analytics-secret') !== QUERY_SECRET) {
      return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers: jsonHeaders })
    }
    const { query } = await req.json()
    if (typeof query !== 'string' || !/^\s*(select|with)\b/i.test(query)) {
      return new Response(JSON.stringify({ error: 'SELECT/WITH queries only' }), { status: 400, headers: jsonHeaders })
    }

    const dbUrl = Deno.env.get('SUPABASE_DB_URL')
    if (!dbUrl) {
      return new Response(JSON.stringify({ error: 'No SUPABASE_DB_URL' }), { status: 500, headers: jsonHeaders })
    }

    const { Pool } = await import('https://deno.land/x/postgres@v0.17.0/mod.ts')
    const pool = new Pool(dbUrl, 1)
    const conn = await pool.connect()
    try {
      await conn.queryObject('BEGIN TRANSACTION READ ONLY')
      await conn.queryObject(`SET LOCAL statement_timeout = '15s'`)
      const result = await conn.queryObject(query)
      await conn.queryObject('COMMIT')
      return new Response(
        JSON.stringify({ rows: result.rows }, (_, v) => (typeof v === 'bigint' ? v.toString() : v)),
        { headers: jsonHeaders }
      )
    } finally {
      conn.release()
      await pool.end()
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: jsonHeaders })
  }
})
