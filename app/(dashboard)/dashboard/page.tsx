'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Plus, Video, Clock, HardDrive, Star, FolderOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function DashboardPage() {
  const [projects, setProjects] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/projects').then(r => r.json()),
      fetch('/api/auth/me').then(r => r.json()),
    ]).then(([projectsData, userData]) => {
      setProjects(projectsData.projects || [])
      const profile = userData.user || {}
      setStats({
        projects_count: userData.stats?.projects_count || 0,
        exports_count: userData.stats?.exports_count || 0,
        storage_used: profile.storage_used || 0,
      })
    }).finally(() => setLoading(false))
  }, [])

  const createProject = async () => {
    const r = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Untitled Project' }),
    })
    const data = await r.json()
    if (data.project) {
      window.location.href = `/editor/${data.project.id}`
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Manage your video projects</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={createProject}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="size-4" />
          New Project
        </motion.button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Projects', value: stats?.projects_count || 0, icon: Video, color: 'text-blue-500' },
          { label: 'Exports', value: stats?.exports_count || 0, icon: Clock, color: 'text-green-500' },
          { label: 'Storage', value: `${Math.round((stats?.storage_used || 0) / 1024 / 1024)}MB`, icon: HardDrive, color: 'text-purple-500' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl border border-border bg-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className={cn('rounded-lg bg-muted p-2', stat.color)}>
                <stat.icon className="size-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Projects */}
      <div>
        <h2 className="mb-3 text-lg font-semibold">Recent Projects</h2>
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1,2,3].map(i => <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />)}
          </div>
        ) : projects.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center"
          >
            <Video className="mb-3 size-10 text-muted-foreground/50" />
            <p className="text-sm font-medium">No projects yet</p>
            <p className="text-xs text-muted-foreground">Create your first project to get started</p>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={createProject}
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Create Project
            </motion.button>
          </motion.div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, i) => (
              <motion.div key={project.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="group relative overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/30"
              >
                <Link href={`/editor/${project.id}`} className="block p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                      <Video className="size-5 text-primary" />
                    </div>
                    {project.is_favorite ? <Star className="size-4 fill-yellow-500 text-yellow-500" /> : null}
                  </div>
                  <h3 className="truncate text-sm font-medium">{project.name}</h3>
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                    {project.width}&times;{project.height} &middot; {project.fps}fps
                  </p>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Updated {new Date(project.updated_at).toLocaleDateString()}
                  </p>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}