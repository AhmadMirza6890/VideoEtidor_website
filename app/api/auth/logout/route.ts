import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/lib/auth-utils'

export async function POST() {
  return NextResponse.json({ success: true }, {
    headers: { 'Set-Cookie': clearSessionCookie() }
  })
}