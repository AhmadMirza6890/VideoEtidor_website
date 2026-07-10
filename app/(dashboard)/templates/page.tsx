'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Search, Lock, Play, Clock, Monitor } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [activeCat, setActiveCat] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params = new URLSearchParams()
    if (activeCat) params.set('category', activeCat)
    if (search) params.set('search', search)
    fetch(`/api/templates?${params}`).then(r => r.json()).then(data => {
      setTemplates(data.templates || [])
      setCategories(data.categories || [])
    }).finally(() => setLoading(false))
  }, [activeCat, search])

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Templates</h1>
        <p className="text-sm text-muted-foreground">Start faster with pre-made templates</p>
      </div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input type="text" placeholder="Search templates..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border bg-card py-2 pl-10 pr-4 text-sm outline-none focus:border-primary" />
        </div>
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <button onClick={() => setActiveCat(null)}
          className={cn('rounded-full px-3 py-1.5 text-xs font-medium transition-colors', !activeCat ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent')}>All</button>
        {categories.map((cat) => (
          <button key={cat.id} onClick={() => setActiveCat(cat.slug)}
            className={cn('rounded-full px-3 py-1.5 text-xs font-medium transition-colors', activeCat === cat.slug ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent')}>{cat.name}</button>
        ))}
      </div>
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1,2,3,4].map(i => <div key={i} className="aspect-video animate-pulse rounded-xl bg-muted" />)}
        </div>
      ) : templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Monitor className="mb-3 size-10 text-muted-foreground/50" />
          <p className="text-sm font-medium">No templates found</p>
          <p className="text-xs text-muted-foreground">Try a different category or search term</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {templates.map((template, i) => (
            <motion.div key={template.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className="group relative cursor-pointer overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/30"
            >
              <div className="aspect-video bg-gradient-to-br from-muted to-accent flex items-center justify-center">
                {template.is_premium ? <Lock className="size-6 text-muted-foreground" /> : <Play className="size-6 text-muted-foreground" />}
              </div>
              <div className="p-3">
                <h3 className="text-sm font-medium">{template.name}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{template.description}</p>
                <div className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground">
                  <Clock className="size-3" /><span>{template.duration}s</span><span>&middot;</span>
                  <span>{template.width}&times;{template.height}</span>
                  {template.is_premium && <><span>&middot;</span><span className="text-yellow-500 font-medium">Premium</span></>}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}