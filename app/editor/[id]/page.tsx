'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { VideoEditor } from '@/components/video-editor'
import { type EditorState } from '@/lib/types'

export default function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const [project, setProject] = useState<{ id: string; name: string; data: EditorState | null } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [projectId, setProjectId] = useState('')

  useEffect(() => {
    let active = true
    params.then((p) => {
      setProjectId(p.id)
      fetch(`/api/projects/${p.id}`)
        .then((r) => r.json())
        .then((d) => {
          if (!active) return
          if (d.error) {
            setError(d.error)
            return
          }
          let data: EditorState | null = null
          try {
            const parsed = JSON.parse(d.project.data || '{}')
            if (parsed && parsed.tracks && parsed.clips) data = parsed as EditorState
          } catch {
            /* ignore */
          }
          setProject({ id: p.id, name: d.project.name, data })
        })
        .catch(() => active && setError('Failed to load project'))
    })
    return () => {
      active = false
    }
  }, [params])

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center text-muted-foreground">
        <p>{error}</p>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="flex h-screen items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
          <Loader2 className="size-8 text-primary" />
        </motion.div>
      </div>
    )
  }

  return <VideoEditor projectId={project.id} initialName={project.name} initial={project.data} />
}
