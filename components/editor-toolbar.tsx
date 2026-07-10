'use client'

import { motion } from 'framer-motion'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Scissors,
  ZoomIn,
  ZoomOut,
  Undo2,
  Redo2,
  Download,
  Loader2,
} from 'lucide-react'
import { formatTimecode } from '@/lib/format'
import { cn } from '@/lib/utils'

interface EditorToolbarProps {
  playing: boolean
  currentTime: number
  totalDuration: number
  canSplit: boolean
  canExport: boolean
  exporting: boolean
  zoomIndex: number
  zoomMax: number
  canUndo: boolean
  canRedo: boolean
  onTogglePlay: () => void
  onToStart: () => void
  onToEnd: () => void
  onSplit: () => void
  onZoomIn: () => void
  onZoomOut: () => void
  onUndo: () => void
  onRedo: () => void
  onExport: () => void
}

function ToolButton({ label, onClick, disabled, active, children }: { label: string; onClick: () => void; disabled?: boolean; active?: boolean; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      whileHover={!disabled ? { scale: 1.1 } : {}}
      whileTap={!disabled ? { scale: 0.92 } : {}}
      className={cn('flex size-9 items-center justify-center rounded-md text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40', active && 'bg-accent')}
    >
      {children}
    </motion.button>
  )
}

export function EditorToolbar(props: EditorToolbarProps) {
  const {
    playing,
    currentTime,
    totalDuration,
    canSplit,
    canExport,
    exporting,
    zoomIndex,
    zoomMax,
    canUndo,
    canRedo,
    onTogglePlay,
    onToStart,
    onToEnd,
    onSplit,
    onZoomIn,
    onZoomOut,
    onUndo,
    onRedo,
    onExport,
  } = props
  return (
    <motion.div
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex items-center gap-1 border-t border-border bg-card px-3 py-2"
    >
      <ToolButton label="Undo" onClick={onUndo} disabled={!canUndo}><Undo2 className="size-4" /></ToolButton>
      <ToolButton label="Redo" onClick={onRedo} disabled={!canRedo}><Redo2 className="size-4" /></ToolButton>

      <div className="mx-1 h-6 w-px bg-border" />

      <ToolButton label="Jump to start" onClick={onToStart} disabled={!canExport}><SkipBack className="size-4" /></ToolButton>
      <motion.button
        type="button"
        aria-label={playing ? 'Pause' : 'Play'}
        onClick={onTogglePlay}
        disabled={!canExport}
        whileHover={!canExport ? {} : { scale: 1.05 }}
        whileTap={!canExport ? {} : { scale: 0.95 }}
        className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <motion.div key={playing ? 'pause' : 'play'} initial={{ rotate: -30, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={{ duration: 0.15 }}>
          {playing ? <Pause className="size-5" /> : <Play className="size-5 translate-x-px" />}
        </motion.div>
      </motion.button>
      <ToolButton label="Jump to end" onClick={onToEnd} disabled={!canExport}><SkipForward className="size-4" /></ToolButton>

      <motion.div className="mx-2 font-mono text-sm tabular-nums">
        <span className="text-foreground">{formatTimecode(currentTime)}</span>
        <span className="text-muted-foreground"> / {formatTimecode(totalDuration)}</span>
      </motion.div>

      <ToolButton label="Split at playhead" onClick={onSplit} disabled={!canSplit}><Scissors className="size-4" /></ToolButton>

      <div className="ml-auto flex items-center gap-1">
        <ToolButton label="Zoom out" onClick={onZoomOut} disabled={zoomIndex <= 0}><ZoomOut className="size-4" /></ToolButton>
        <ToolButton label="Zoom in" onClick={onZoomIn} disabled={zoomIndex >= zoomMax}><ZoomIn className="size-4" /></ToolButton>
        <motion.button
          type="button"
          onClick={onExport}
          disabled={!canExport || exporting}
          whileHover={canExport && !exporting ? { scale: 1.03 } : {}}
          whileTap={canExport && !exporting ? { scale: 0.97 } : {}}
          className="ml-2 flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {exporting ? <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}><Loader2 className="size-4" /></motion.div> : <Download className="size-4" />}
          {exporting ? 'Exporting…' : 'Export'}
        </motion.button>
      </div>
    </motion.div>
  )
}
