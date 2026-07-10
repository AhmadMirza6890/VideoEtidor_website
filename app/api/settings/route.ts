import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { getSession } from '@/lib/auth-utils'
import { getDb } from '@/lib/db'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = getDb()
  return NextResponse.json({ folders: db.prepare('SELECT * FROM folders WHERE user_id = ? ORDER BY name').all(user.id) })
}

export async function POST(request: Request) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  try {
    const { name, parent_id, color } = await request.json()
    const db = getDb()
    const id = uuidv4()
    db.prepare('INSERT INTO folders (id, user_id, name, parent_id, color) VALUES (?, ?, ?, ?, ?)').run(id, user.id, name, parent_id || null, color || '#6366f1')
    return NextResponse.json({ folder: db.prepare('SELECT * FROM folders WHERE id = ?').get(id) }, { status: 201 })
  } catch { return NextResponse.json({ error: 'Failed to create folder' }, { status: 500 }) }
}

export async function PUT(request: Request) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  try {
    const { id, name, color } = await request.json()
    const db = getDb()
    db.prepare('UPDATE folders SET name = COALESCE(?, name), color = COALESCE(?, color) WHERE id = ? AND user_id = ?').run(name || null, color || null, id, user.id)
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: 'Failed to update folder' }, { status: 500 }) }
}

export async function DELETE(request: Request) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  try {
    const { id } = await request.json()
    const db = getDb()
    db.prepare('DELETE FROM folders WHERE id = ? AND user_id = ?').run(id, user.id)
    return NextResponse.json({ success: true })
  } catch { return NextResponse.json({ error: 'Failed to delete folder' }, { status: 500 }) }
}