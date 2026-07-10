import jwt from 'jsonwebtoken'
import { getDb } from './db'
import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'

const JWT_SECRET = process.env.JWT_SECRET || 'clipline-dev-secret-key-change-in-production'
const SESSION_COOKIE = 'clipline_session'

export interface SessionUser {
  id: string
  email: string
  name: string
  avatar_url: string
  role: 'user' | 'admin'
}

export function generateToken(user: SessionUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' })
}

export function verifyToken(token: string): SessionUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionUser
  } catch {
    return null
  }
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(SESSION_COOKIE)?.value
    if (!token) return null
    return verifyToken(token)
  } catch {
    return null
  }
}

export function getSessionFromRequest(request: NextRequest): SessionUser | null {
  const token = request.cookies.get(SESSION_COOKIE)?.value
  if (!token) return null
  return verifyToken(token)
}

export function createSessionCookie(token: string): string {
  const maxAge = 7 * 24 * 60 * 60 // 7 days
  return `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; Max-Age=${maxAge}; SameSite=Lax`
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`
}

export function requireAdmin(user: SessionUser | null): asserts user is SessionUser & { role: 'admin' } {
  if (!user || user.role !== 'admin') {
    throw new Error('Unauthorized: Admin access required')
  }
}

export function logAudit(userId: string, action: string, resourceType?: string, resourceId?: string, details?: Record<string, unknown>) {
  try {
    const db = getDb()
    db.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(crypto.randomUUID(), userId, action, resourceType || null, resourceId || null, JSON.stringify(details || {}))
  } catch {
    // Silent fail for audit logs
  }
}

export function checkProjectLimit(userId: string): { allowed: boolean; limit: number; current: number } {
  const db = getDb()
  const plan = db.prepare(`
    SELECT p.max_projects FROM subscriptions s
    JOIN plans p ON s.plan_id = p.id
    WHERE s.user_id = ? AND s.status = 'active'
  `).get(userId) as { max_projects: number } | undefined

  const maxProjects = plan?.max_projects ?? 10
  const currentCount = db.prepare(
    'SELECT COUNT(*) as count FROM projects WHERE user_id = ? AND is_trashed = 0'
  ).get(userId) as { count: number }

  if (maxProjects === -1) return { allowed: true, limit: -1, current: currentCount.count }
  return { allowed: currentCount.count < maxProjects, limit: maxProjects, current: currentCount.count }
}

export function checkStorageLimit(userId: string): { allowed: boolean; used: number; limit: number } {
  const db = getDb()
  const profile = db.prepare('SELECT storage_used, storage_limit FROM profiles WHERE id = ?').get(userId) as { storage_used: number; storage_limit: number } | undefined
  if (!profile) return { allowed: false, used: 0, limit: 1073741824 }
  return { allowed: profile.storage_used < profile.storage_limit, used: profile.storage_used, limit: profile.storage_limit }
}