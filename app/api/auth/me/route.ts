import { NextResponse } from 'next/server'
import { getSession, logAudit } from '@/lib/auth-utils'
import { getDb } from '@/lib/db'

export async function GET() {
  const user = await getSession()
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const db = getDb()
  const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(user.id) as any
  const subscription = db.prepare(`
    SELECT s.*, p.name as plan_name, p.storage_limit, p.max_projects, p.features
    FROM subscriptions s JOIN plans p ON s.plan_id = p.id
    WHERE s.user_id = ? AND s.status = 'active'
  `).get(user.id)

  const projectsCount = (db.prepare('SELECT COUNT(*) as count FROM projects WHERE user_id = ? AND is_trashed = 0').get(user.id) as any).count
  const exportsCount = (db.prepare('SELECT COUNT(*) as count FROM exports WHERE user_id = ?').get(user.id) as any).count

  logAudit(user.id, 'profile_view')

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: profile?.name || user.name,
      avatar_url: profile?.avatar_url || '',
      role: user.role,
      storage_used: profile?.storage_used || 0,
      storage_limit: profile?.storage_limit || 1073741824,
      created_at: profile?.created_at,
    },
    subscription,
    stats: { projects_count: projectsCount, exports_count: exportsCount }
  })
}

export async function PUT(request: Request) {
  const user = await getSession()
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const { name, avatar_url } = await request.json()
    const db = getDb()
    db.prepare('UPDATE profiles SET name = COALESCE(?, name), avatar_url = COALESCE(?, avatar_url), updated_at = datetime(\'now\') WHERE id = ?')
      .run(name || null, avatar_url || null, user.id)

    logAudit(user.id, 'profile_update')

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Profile update error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}