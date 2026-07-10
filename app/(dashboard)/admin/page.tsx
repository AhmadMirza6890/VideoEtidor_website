'use client'

import { useEffect, useState } from 'react'
import { Users, Shield, User as UserIcon, Loader2 } from 'lucide-react'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchUsers = () => {
    fetch('/api/admin/users').then(r => r.json()).then(data => {
      setUsers(data.users || [])
    }).finally(() => setLoading(false))
  }

  useEffect(() => { fetchUsers() }, [])

  const toggleRole = async (userId: string, role: string) => {
    const newRole = role === 'admin' ? 'user' : 'admin'
    await fetch('/api/admin/users', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, role: newRole })
    })
    fetchUsers()
  }

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <Users className="size-6 text-primary" />
        <h1 className="text-2xl font-bold">User Management</h1>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="size-8 animate-spin text-muted-foreground" /></div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left font-medium">Email</th>
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Role</th>
                <th className="px-4 py-3 text-left font-medium">Plan</th>
                <th className="px-4 py-3 text-left font-medium">Joined</th>
                <th className="px-4 py-3 text-left font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u: any) => (
                <tr key={u.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">{u.name || '-'}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {u.role === 'admin' ? <Shield className="size-3" /> : <UserIcon className="size-3" />}
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">{u.plan_name || 'Free'}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleRole(u.id, u.role)}
                      className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent"
                    >
                      Toggle Admin
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}