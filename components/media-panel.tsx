'use client'

import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Search, FolderOpen, Image as ImageIcon, Video, Music, FileImage, Trash2, Sparkles, Star } from 'lucide-react'
import { cn } from '@/lib/utils'

type MediaFilter = 'all' | 'video' | 'image' | 'audio' | 'gif' | 'svg'

interface MediaPanelProps {
  onAddFiles: (files: FileList | File[]) => void
  onAddUrl: (url: string, kind: 'image' | 'gif' | 'svg' | 'video', name: string) => void
  clipCount: number
}

const STOCK = [
  { id: 's1', kind: 'image' as const, name: 'Mountain Sunrise', color: 'linear-gradient(135deg,#f6d365,#fda085)' },
  { id: 's2', kind: 'image' as const, name: 'Ocean Waves', color: 'linear-gradient(135deg,#4facfe,#00f2fe)' },
  { id: 's3', kind: 'image' as const, name: 'City Night', color: 'linear-gradient(135deg,#30cfd0,#330867)' },
  { id: 's4', kind: 'image' as const, name: 'Forest', color: 'linear-gradient(135deg,#a8e063,#56ab2f)' },
  { id: 's5', kind: 'image' as const, name: 'Abstract', color: 'linear-gradient(135deg,#ff9a9e,#fecfef)' },
  { id: 's6', kind: 'video' as const, name: 'Clouds Loop', color: 'linear-gradient(135deg,#667eea,#764ba2)' },
  { id: 's7', kind: 'image' as const, name: 'Desert', color: 'linear-gradient(135deg,#f7971e,#ffd200)' },
  { id: 's8', kind: 'image' as const, name: 'Snow', color: 'linear-gradient(135deg,#e0eafc,#cfdef3)' },
]

const FOLDERS = [
  { id: 'f1', name: 'Intro', color: '#f59e0b' },
  { id: 'f2', name: 'B-roll', color: '#10b981' },
  { id: 'f3', name: 'Music', color: '#6366f1' },
  { id: 'f4', name: 'Brand', color: '#ec4899' },
]

export function MediaPanel({ onAddFiles, onAddUrl, clipCount }: MediaPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<MediaFilter>('all')
  const [tab, setTab] = useState<'uploads' | 'stock'>('uploads')
  const [activeFolder, setActiveFolder] = useState<string | null>(null)

  const filteredStock = STOCK.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) &&
      (filter === 'all' || s.kind === filter),
  )

  return (
    <motion.aside
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-sidebar"
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <ImageIcon className="size-4 text-primary" />
        <h2 className="text-sm font-semibold">Media</h2>
        <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {clipCount}
        </span>
      </div>

      <div className="flex gap-1 px-3 pt-3">
        {(['uploads', 'stock'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'flex-1 rounded-md px-2 py-1.5 text-xs font-medium capitalize transition-colors',
              tab === t ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-accent',
            )}
          >
            {t === 'stock' ? 'Stock' : 'Uploads'}
          </button>
        ))}
      </div>

      <div className="px-3 py-2">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search assets…"
            className="w-full rounded-md border border-border bg-background py-1.5 pl-7 pr-2 text-xs outline-none focus:border-primary"
          />
        </div>
      </div>

      {tab === 'uploads' ? (
        <>
          <div className="px-3">
            <motion.button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                if (e.dataTransfer.files.length) onAddFiles(e.dataTransfer.files)
              }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className={cn(
                'flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-4 py-5 text-center transition-colors hover:border-primary/60 hover:bg-accent',
                dragging && 'border-primary bg-accent',
              )}
            >
              <Upload className="size-5 text-primary" />
              <span className="text-sm font-medium">Import media</span>
              <span className="text-[11px] text-muted-foreground">Video · Image · Audio · GIF · SVG</span>
            </motion.button>
            <input
              ref={inputRef}
              type="file"
              accept="video/*,audio/*,image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) onAddFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>

          <div className="px-3 py-2">
            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <FolderOpen className="size-3" /> Folders
            </p>
            <div className="flex flex-wrap gap-1.5">
              {FOLDERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActiveFolder(activeFolder === f.id ? null : f.id)}
                  className={cn(
                    'flex items-center gap-1 rounded-full px-2 py-1 text-[11px] transition-colors',
                    activeFolder === f.id ? 'bg-accent text-foreground' : 'bg-muted text-muted-foreground hover:bg-accent',
                  )}
                >
                  <span className="size-2 rounded-full" style={{ background: f.color }} />
                  {f.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1 border-b border-border px-3 pb-2">
            {(['all', 'video', 'image', 'audio', 'gif', 'svg'] as MediaFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded px-2 py-1 text-[11px] capitalize transition-colors',
                  filter === f ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-accent',
                )}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 text-center text-xs text-muted-foreground">
            <AnimatePresence>
              {clipCount === 0 && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="px-2 py-6"
                >
                  Imported media appears here and is added to the timeline.
                </motion.p>
              )}
            </AnimatePresence>
            {filter !== 'all' && (
              <p className="mt-4">Tip: use the filter to locate {filter} files quickly.</p>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-1 border-b border-border px-3 pb-2">
            {(['all', 'image', 'video'] as MediaFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded px-2 py-1 text-[11px] capitalize transition-colors',
                  filter === f ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-accent',
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 px-3 py-2 text-[11px] text-muted-foreground">
            <Sparkles className="size-3 text-primary" /> Stock library (Pixabay · Pexels · Unsplash)
          </div>
          <div className="grid flex-1 grid-cols-2 content-start gap-2 overflow-y-auto px-3 pb-3">
            <AnimatePresence>
              {filteredStock.map((s) => (
                <motion.button
                  key={s.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onAddUrl(placeholderStockUrl(s.id), s.kind === 'video' ? 'image' : s.kind, s.name)}
                  className="group relative aspect-video overflow-hidden rounded-md ring-1 ring-inset ring-border"
                  style={{ background: s.color }}
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    {s.kind === 'video' ? (
                      <Video className="size-5 text-white/80" />
                    ) : (
                      <ImageIcon className="size-5 text-white/80" />
                    )}
                  </div>
                  <span className="absolute bottom-0 left-0 right-0 truncate bg-black/50 px-1.5 py-1 text-left text-[10px] text-white">
                    {s.name}
                  </span>
                  <Star className="absolute right-1 top-1 size-3 text-white/0 transition-colors group-hover:text-white/80" />
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </motion.aside>
  )
}

// Generate a deterministic SVG data URL as a stand-in for stock media.
function placeholderStockUrl(id: string): string {
  const colors: Record<string, [string, string]> = {
    s1: ['#f6d365', '#fda085'],
    s2: ['#4facfe', '#00f2fe'],
    s3: ['#30cfd0', '#330867'],
    s4: ['#a8e063', '#56ab2f'],
    s5: ['#ff9a9e', '#fecfef'],
    s6: ['#667eea', '#764ba2'],
    s7: ['#f7971e', '#ffd200'],
    s8: ['#e0eafc', '#cfdef3'],
  }
  const [a, b] = colors[id] ?? ['#888', '#444']
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='360'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='640' height='360' fill='url(%23g)'/></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
