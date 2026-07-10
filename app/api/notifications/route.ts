import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth-utils'
import { getDb } from '@/lib/db'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = getDb()
  const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(user.id)
  const unread = (db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(user.id) as any).count
  return NextResponse.json({ notifications, unread_count: unread })
}

export async function PUT(request: Request) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  try {
    const { id } = await request.json()
    const db = getDb()
    if (id) db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(id, user.id)
    else db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(user.id)
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 }) }
}