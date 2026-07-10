import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { getSession, requireAdmin } from '@/lib/auth-utils'
import { getDb } from '@/lib/db'

export async function POST(request: Request) {
  const user = await getSession()
  try { requireAdmin(user) } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 403 }) }

  try {
    const { name, description, price_monthly, price_yearly, storage_limit, max_projects, max_team_members, features } = await request.json()
    const db = getDb()
    const id = uuidv4()
    db.prepare(`
      INSERT INTO plans (id, name, description, price_monthly, price_yearly, storage_limit, max_projects, max_team_members, features)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, name, description || '', price_monthly || 0, price_yearly || 0, storage_limit || 1073741824, max_projects || 10, max_team_members || 1, JSON.stringify(features || []))
    return NextResponse.json({ id }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create plan' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  const user = await getSession()
  try { requireAdmin(user) } catch { return NextResponse.json({ error: 'Unauthorized' }, { status: 403 }) }

  try {
    const { id, name, description, price_monthly, price_yearly, storage_limit, max_projects, is_active, features } = await request.json()
    const db = getDb()
    db.prepare(`
      UPDATE plans SET name = ?, description = ?, price_monthly = ?, price_yearly = ?,
      storage_limit = ?, max_projects = ?, is_active = ?, features = ?
      WHERE id = ?
    `).run(name, description, price_monthly, price_yearly, storage_limit, max_projects, is_active ? 1 : 0, JSON.stringify(features || []), id)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update plan' }, { status: 500 })
  }
}