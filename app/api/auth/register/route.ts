import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { v4 as uuidv4 } from 'uuid'
import { getDb } from '@/lib/db'
import { generateToken, createSessionCookie } from '@/lib/auth-utils'

export async function POST(request: Request) {
  try {
    const { email, password, name } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }

    const db = getDb()

    const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email)
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
    }

    const id = uuidv4()
    const passwordHash = await bcrypt.hash(password, 12)

    db.prepare(`
      INSERT INTO profiles (id, email, name, password_hash, role, storage_limit)
      VALUES (?, ?, ?, ?, 'user', 1073741824)
    `).run(id, email, name || email.split('@')[0], passwordHash)

    // Free subscription
    db.prepare(`
      INSERT INTO subscriptions (id, user_id, plan_id, status)
      VALUES (?, ?, 'free', 'active')
    `).run(uuidv4(), id)

    const user = { id, email, name: name || email.split('@')[0], avatar_url: '', role: 'user' as const }
    const token = generateToken(user)
    const cookie = createSessionCookie(token)

    return NextResponse.json({ user }, {
      status: 201,
      headers: { 'Set-Cookie': cookie }
    })
  } catch (error) {
    console.error('Register error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}