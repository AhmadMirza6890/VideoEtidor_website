'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Save, Loader2, User, Bell, Palette, Key, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function SettingsPage() {
  const [profile, setProfile] = useState({ name: '', email: '', avatar_url: '' })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(data => {
      if (data.profile) {
        setProfile({ name: data.profile.name, email: data.profile.email, avatar_url: data.profile.avatar_url })
      }
    })
  }, [])

  const saveProfile = async () => {
    setSaving(true)
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: profile.name })
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      {/* Profile */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-border bg-card p-6 mb-4"
      >
        <div className="flex items-center gap-3 mb-4">
          <User className="size-5 text-primary" />
          <h2 className="font-semibold">Profile</h2>
        </div>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Name</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Email</label>
            <input
              type="email"
              value={profile.email}
              disabled
              className="mt-1 w-full rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground outline-none"
            />
          </div>
          <button
            onClick={saveProfile}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
          </button>
        </div>
      </motion.div>

      {/* Theme */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-xl border border-border bg-card p-6 mb-4"
      >
        <div className="flex items-center gap-3 mb-4">
          <Palette className="size-5 text-primary" />
          <h2 className="font-semibold">Appearance</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-3">Theme preference for the editor.</p>
        <div className="flex gap-2">
          {['Dark', 'Light', 'System'].map(theme => (
            <button key={theme}
              className={cn(
                'rounded-lg border px-4 py-2 text-sm transition-colors',
                theme === 'Dark' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent'
              )}
            >
              {theme}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Danger Zone */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-xl border border-destructive/20 bg-card p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <LogOut className="size-5 text-destructive" />
          <h2 className="font-semibold">Danger Zone</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-3">Permanently delete your account and all data.</p>
        <button className="rounded-lg border border-destructive/30 px-4 py-2 text-sm text-destructive transition-colors hover:bg-destructive/10">
          Delete Account
        </button>
      </motion.div>
    </div>
  )
}