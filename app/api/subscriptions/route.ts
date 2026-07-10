import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { getSession, logAudit } from '@/lib/auth-utils'
import { getDb } from '@/lib/db'

export async function GET() {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  const db = getDb()
  const subscription = db.prepare(`SELECT s.*, p.name as plan_name, p.description, p.price_monthly, p.price_yearly, p.storage_limit, p.max_projects, p.max_team_members, p.features FROM subscriptions s JOIN plans p ON s.plan_id = p.id WHERE s.user_id = ? ORDER BY s.created_at DESC LIMIT 1`).get(user.id)
  return NextResponse.json({ subscription })
}

export async function POST(request: Request) {
  const user = await getSession()
  if (!user) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  try {
    const { plan_id } = await request.json()
    const db = getDb()
    const plan = db.prepare('SELECT * FROM plans WHERE id = ? AND is_active = 1').get(plan_id)
    if (!plan) return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    db.prepare("UPDATE subscriptions SET status = 'canceled', canceled_at = datetime('now') WHERE user_id = ? AND status = 'active'").run(user.id)
    const id = uuidv4()
    db.prepare(`INSERT INTO subscriptions (id, user_id, plan_id, status, current_period_start, current_period_end) VALUES (?, ?, ?, 'active', datetime('now'), datetime('now', '+1 month'))`).run(id, user.id, plan_id)
    logAudit(user.id, 'subscription_change', 'subscription', id, { plan_id })
    return NextResponse.json({ id }, { status: 201 })
  } catch { return NextResponse.json({ error: 'Subscription failed' }, { status: 500 }) }
}