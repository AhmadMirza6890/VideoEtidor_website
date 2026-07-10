'use client'

import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Scissors, Type, Captions, Shapes, Smile, Undo2, Redo2, Download, X, Sparkles, Loader2 } from 'lucide-react'
import { useVideoEditor } from '@/lib/use-video-editor'
import { exportTimeline } from '@/lib/export'
import { ZOOM_STEPS, RESOLUTIONS } from '@/lib/editor-constants'
import { clipDuration, type EditorState } from '@/lib/types'
import { MediaPanel } from './media-panel'
import { PreviewPlayer } from './preview-player'
import { Timeline } from './timeline'
import { EditorToolbar } from './editor-toolbar'
import { Inspector } from './inspector'

const FORMATS = [
  { id: 'webm', label: 'WebM' },
  { id: 'mp4', label: 'MP4' },
  { id: 'mov', label: 'MOV' },
  { id: 'gif', label: 'GIF' },
] as const

interface ExportCfg {
  format: 'webm' | 'mp4' | 'mov' | 'gif'
  resolution: keyof typeof RESOLUTIONS
  fps: number
  bitrate: number
  watermark: string
}

export function VideoEditor({ projectId, initialName, initial }: { projectId?: string; initialName?: string; initial?: EditorState | null }) {
  const editor = useVideoEditor(projectId, initial)
  const [zoomIndex, setZoomIndex] = useState(4)
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showExport, setShowExport] = useState(false)
  const [exportCfg, setExportCfg] = useState<ExportCfg>({
    format: 'webm',
    resolution: '1080p',
    fps: editor.settings.fps,
    bitrate: 8_000_000,
    watermark: '',
  })

  const pps = ZOOM_STEPS[zoomIndex]
  const canExport = editor.clips.length > 0
  const canSplit = editor.clips.some((c) => {
    const local = editor.currentTime - c.start
    return local > 0.05 && local < clipDuration(c) - 0.05 && (c.kind === 'video' || c.kind === 'audio' || c.kind === 'image' || c.kind === 'gif' || c.kind === 'svg')
  })

  const handleExport = useCallback(async () => {
    if (!canExport) return
    setExporting(true)
    setProgress(0)
    editor.setPlaying(false)
    try {
      const { blob, ext } = await exportTimeline(editor.serialize(), {
        format: exportCfg.format,
        resolution: exportCfg.resolution,
        fps: exportCfg.fps,
        bitrate: exportCfg.bitrate,
        watermark: exportCfg.watermark || null,
        onProgress: setProgress,
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `clipline-${Date.now()}.${ext}`
      a.click()
      URL.revokeObjectURL(url)
      setShowExport(false)
      await new Promise((r) => setTimeout(r, 400))
    } catch (err) {
      console.log('[export] failed:', (err as Error).message)
    } finally {
      setExporting(false)
    }
  }, [canExport, editor, exportCfg])

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.code === 'Space') {
        e.preventDefault()
        if (canExport) editor.setPlaying(!editor.playing)
      } else if (e.key === 's' || e.key === 'S') {
        if (canSplit) editor.splitAtPlayhead()
      } else if (e.key === 'Home') {
        editor.seek(0)
      } else if (e.key === 'End') {
        editor.seek(editor.totalDuration)
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        editor.undo()
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault()
        editor.redo()
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && editor.selectedId) {
        editor.deleteClip(editor.selectedId)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editor, canExport, canSplit])

  const addBtns = [
    { label: 'Text', icon: <Type className="size-4" />, onClick: editor.addText },
    { label: 'Caption', icon: <Captions className="size-4" />, onClick: editor.addCaption },
    { label: 'Shape', icon: <Shapes className="size-4" />, onClick: editor.addShape },
    { label: 'Sticker', icon: <Smile className="size-4" />, onClick: editor.addSticker },
  ] as const

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="flex h-screen w-full flex-col overflow-hidden bg-background"
    >
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="flex items-center gap-3 border-b border-border bg-card px-4 py-2.5"
      >
        <div className="flex items-center gap-2">
          <motion.span
            initial={{ rotate: -90, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.1 }}
            className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground"
          >
            <Scissors className="size-4" />
          </motion.span>
          <span className="text-sm font-semibold tracking-tight">Clipline</span>
        </div>

        <input
          defaultValue={initialName ?? editor.settings.name}
          onBlur={(e) => editor.updateSettings((s) => (s.name = e.target.value || 'Untitled'))}
          className="ml-2 w-48 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-medium outline-none hover:border-border focus:border-primary"
        />

        <div className="ml-2 flex items-center gap-1">
          {addBtns.map((b) => (
            <motion.button
              key={b.label}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={b.onClick}
              className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent"
            >
              {b.icon}
              {b.label}
            </motion.button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <ToolBtn label="Undo" onClick={editor.undo} disabled={editor.historyDepth === 0}><Undo2 className="size-4" /></ToolBtn>
          <ToolBtn label="Redo" onClick={editor.redo} disabled={editor.futureDepth === 0}><Redo2 className="size-4" /></ToolBtn>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowExport(true)}
            disabled={!canExport}
            className="ml-2 flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
          >
            <Download className="size-4" /> Export
          </motion.button>
        </div>
      </motion.header>

      {/* Main area */}
      <div className="flex min-h-0 flex-1">
        <MediaPanel
          onAddFiles={editor.addFiles}
          onAddUrl={(url, kind, name) => editor.addUrlClip(url, kind, name)}
          clipCount={editor.clips.length}
        />

        <motion.main
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="flex min-w-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1">
            <PreviewPlayer
              settings={editor.settings}
              clips={editor.clips}
              currentTime={editor.currentTime}
              totalDuration={editor.totalDuration}
              playing={editor.playing}
              onTimeChange={(t) => editor.setCurrentTime(t)}
              onPlayingChange={editor.setPlaying}
            />
          </div>
          <EditorToolbar
            playing={editor.playing}
            currentTime={editor.currentTime}
            totalDuration={editor.totalDuration}
            canSplit={canSplit}
            canExport={canExport}
            exporting={exporting}
            zoomIndex={zoomIndex}
            zoomMax={ZOOM_STEPS.length - 1}
            canUndo={editor.historyDepth > 0}
            canRedo={editor.futureDepth > 0}
            onTogglePlay={() => editor.setPlaying(!editor.playing)}
            onToStart={() => editor.seek(0)}
            onToEnd={() => editor.seek(editor.totalDuration)}
            onSplit={editor.splitAtPlayhead}
            onZoomIn={() => setZoomIndex((i) => Math.min(i + 1, ZOOM_STEPS.length - 1))}
            onZoomOut={() => setZoomIndex((i) => Math.max(i - 1, 0))}
            onUndo={editor.undo}
            onRedo={editor.redo}
            onExport={() => setShowExport(true)}
          />
          <div className="border-t border-border bg-card" style={{ height: 260 }}>
            <Timeline
              tracks={editor.tracks}
              clips={editor.clips}
              selectedId={editor.selectedId}
              currentTime={editor.currentTime}
              totalDuration={editor.totalDuration}
              pixelsPerSecond={pps}
              snap={editor.settings.snap}
              onSeek={editor.seek}
              onSelect={editor.setSelectedId}
              onMove={editor.moveClip}
              onTrim={editor.updateTrim}
              onSplit={(id) => {
                const c = editor.clips.find((x) => x.id === id)
                if (c) editor.splitAtPlayhead(c.start + clipDuration(c) / 2)
              }}
              onDuplicate={editor.duplicateClip}
              onDelete={editor.deleteClip}
              onToggleLock={editor.toggleLock}
              onToggleHide={editor.toggleHide}
              onGroup={(id) => editor.groupSelected([id])}
              onUngroup={editor.ungroup}
              onToggleTrackLock={editor.toggleTrackLock}
              onToggleTrackHide={editor.toggleTrackHide}
              onAddTrack={editor.addTrack}
              onReorderTrack={editor.reorderTrack}
            />
          </div>
        </motion.main>

        <Inspector editor={editor} />
      </div>

      {/* Export dialog */}
      <AnimatePresence>
        {showExport && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowExport(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-96 rounded-xl border border-border bg-card p-6 shadow-xl"
            >
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="size-5 text-primary" />
                <h3 className="text-base font-semibold">Export video</h3>
                <button onClick={() => setShowExport(false)} className="ml-auto text-muted-foreground hover:text-foreground">
                  <X className="size-4" />
                </button>
              </div>

              <div className="space-y-4">
                <Field label="Format">
                  <div className="grid grid-cols-4 gap-1">
                    {FORMATS.map((f) => (
                      <Opt key={f.id} active={exportCfg.format === f.id} onClick={() => setExportCfg((c) => ({ ...c, format: f.id }))}>{f.label}</Opt>
                    ))}
                  </div>
                </Field>

                <Field label="Resolution">
                  <div className="grid grid-cols-4 gap-1">
                    {Object.keys(RESOLUTIONS).map((r) => (
                      <Opt key={r} active={exportCfg.resolution === r} onClick={() => setExportCfg((c) => ({ ...c, resolution: r as keyof typeof RESOLUTIONS }))}>{r}</Opt>
                    ))}
                  </div>
                </Field>

                <Field label={`FPS: ${exportCfg.fps}`}>
                  <input type="range" min={12} max={60} step={1} value={exportCfg.fps} onChange={(e) => setExportCfg((c) => ({ ...c, fps: Number(e.target.value) }))} className="w-full accent-primary" />
                </Field>

                <Field label="Quality / Bitrate">
                  <div className="grid grid-cols-3 gap-1">
                    {[['Low', 4_000_000], ['Std', 8_000_000], ['High', 16_000_000]].map(([l, b]) => (
                      <Opt key={l as string} active={exportCfg.bitrate === (b as number)} onClick={() => setExportCfg((c) => ({ ...c, bitrate: b as number }))}>{l as string}</Opt>
                    ))}
                  </div>
                </Field>

                <Field label="Watermark (optional)">
                  <input value={exportCfg.watermark} onChange={(e) => setExportCfg((c) => ({ ...c, watermark: e.target.value }))} placeholder="Clipline" className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary" />
                </Field>
              </div>

              <button
                onClick={handleExport}
                disabled={exporting}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {exporting ? <><Loader2 className="size-4 animate-spin" /> Rendering…</> : <><Download className="size-4" /> Render & Download</>}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Export progress overlay */}
      <AnimatePresence>
        {exporting && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 backdrop-blur-sm"
          >
            <div className="w-80 rounded-xl border border-border bg-card p-6 shadow-xl">
              <p className="text-sm font-medium">Rendering your video…</p>
              <p className="mt-1 text-xs text-muted-foreground">Playing the timeline through in real time. Keep this tab focused.</p>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
                <motion.div className="h-full rounded-full bg-primary" initial={{ width: 0 }} animate={{ width: `${Math.round(progress * 100)}%` }} transition={{ duration: 0.15 }} />
              </div>
              <p className="mt-2 text-right font-mono text-xs text-muted-foreground">{Math.round(progress * 100)}%</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function ToolBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <motion.button whileHover={!disabled ? { scale: 1.1 } : {}} whileTap={!disabled ? { scale: 0.92 } : {}} onClick={onClick} disabled={disabled} title={label} className="flex size-9 items-center justify-center rounded-md hover:bg-accent disabled:opacity-40">
      {children}
    </motion.button>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

function Opt({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${active ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-accent'}`}>
      {children}
    </button>
  )
}
