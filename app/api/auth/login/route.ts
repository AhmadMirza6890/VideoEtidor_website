import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { getSession, logAudit } from '@/lib/auth-utils'
import { getDb } from '@/lib/db'

export async function GET(request: Request) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('project_id')
  const db = getDb()
  let query = 'SELECT * FROM exports WHERE user_id = ?'
  const params: any[] = [user.id]
  if (projectId) { query += ' AND project_id = ?'; params.push(projectId) }
  query += ' ORDER BY created_at DESC'
  const exports = db.prepare(query).all(...params)
  return NextResponse.json({ exports })
}

export async function POST(request: Request) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  try {
    const { project_id, format, resolution, fps } = await request.json()
    const db = getDb()
    const id = uuidv4()
    const allowedFormats = ['mp4', 'webm', 'mov', 'gif']
    const allowedResolutions = ['720p', '1080p', '2k', '4k']
    const fmt = allowedFormats.includes(format) ? format : 'mp4'
    const res = allowedResolutions.includes(resolution) ? resolution : '1080p'
    db.prepare(`INSERT INTO exports (id, user_id, project_id, format, resolution, fps, status) VALUES (?, ?, ?, ?, ?, ?, 'pending')`)
      .run(id, user.id, project_id, fmt, res, fps || 30)
    logAudit(user.id, 'export_create', 'export', id)
    return NextResponse.json({ id }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Export failed' }, { status: 500 })
  }
}