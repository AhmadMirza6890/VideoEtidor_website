import { NextResponse } from 'next/server'
import { getSession, logAudit } from '@/lib/auth-utils'
import { getDb } from '@/lib/db'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const { id } = await params
  const db = getDb()
  const project = db.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?').get(id, user.id)
  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  return NextResponse.json({ project })
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const { id } = await params
  try {
    const updates = await request.json()
    const db = getDb()
    const allowed = ['name', 'description', 'data', 'width', 'height', 'fps', 'folder_id', 'is_archived', 'is_favorite', 'is_trashed', 'thumbnail_url', 'duration']
    const sets: string[] = []
    const values: any[] = []
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        sets.push(`${key} = ?`)
        values.push(updates[key])
      }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No valid fields' }, { status: 400 })
    sets.push("version = version + 1", "updated_at = datetime('now')")
    values.push(id, user.id)
    db.prepare(`UPDATE projects SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`).run(...values)
    logAudit(user.id, 'project_update', 'project', id)
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id)
    return NextResponse.json({ project })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const { id } = await params
  const db = getDb()
  const result = db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(id, user.id)
  if (result.changes === 0) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  logAudit(user.id, 'project_delete', 'project', id)
  return NextResponse.json({ success: true })
}