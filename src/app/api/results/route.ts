import { NextResponse } from 'next/server'
import { AdapterConfigError, getServerRepository } from '@/lib/db/server'
import { validateNewResult } from '@/lib/db/validate'
import type { GameMode } from '@/lib/db/types'

export const dynamic = 'force-dynamic'

const fail = (error: unknown) => {
  if (error instanceof AdapterConfigError) return NextResponse.json({ error: error.message }, { status: 501 })
  console.error('[api/results]', error)
  return NextResponse.json({ error: 'storage error' }, { status: 500 })
}

function parseFilters(params: URLSearchParams) {
  const mode = params.get('mode')
  const dailyKey = params.get('dailyKey')
  const limit = Number(params.get('limit') ?? '')
  if (mode && mode !== 'free' && mode !== 'daily') return 'invalid mode'
  if (dailyKey && !/^\d{4}-\d{2}-\d{2}$/.test(dailyKey)) return 'invalid dailyKey'
  return {
    mode: (mode as GameMode | null) ?? undefined,
    dailyKey: dailyKey ?? undefined,
    playerId: params.get('playerId') ?? undefined,
    limit: Number.isFinite(limit) && limit > 0 ? Math.min(limit, 100) : undefined,
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const filters = parseFilters(params)
  if (typeof filters === 'string') return NextResponse.json({ error: filters }, { status: 400 })

  try {
    const repo = await getServerRepository()
    if (params.get('view') === 'leaderboard') {
      return NextResponse.json(await repo.getLeaderboard({ mode: filters.mode, dailyKey: filters.dailyKey, limit: filters.limit }))
    }
    return NextResponse.json(await repo.listResults(filters))
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid JSON' }, { status: 400 })
  }
  const checked = validateNewResult(body)
  if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400 })

  try {
    return NextResponse.json(await (await getServerRepository()).saveResult(checked.value), { status: 201 })
  } catch (error) {
    return fail(error)
  }
}
