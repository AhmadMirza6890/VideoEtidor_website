'use client'

import { useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Lock, Unlock, Eye, EyeOff, Plus, Scissors, Copy, Trash2, Group, Ungroup } from 'lucide-react'
import type { Clip, Track } from '@/lib/types'
import { clipDuration } from '@/lib/types'
import { formatTimecode } from '@/lib/format'
import { cn } from '@/lib/utils'

interface TimelineProps {
  tracks: Track[]
  clips: Clip[]
  selectedId: string | null
  currentTime: number
  totalDuration: number
  pixelsPerSecond: number
  snap: boolean
  onSeek: (t: number) => void
  onSelect: (id: string) => void
  onMove: (id: string, start: number, trackId: string) => void
  onTrim: (id: string, inPoint: number, outPoint: number) => void
  onSplit: (id: string) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onToggleLock: (id: string) => void
  onToggleHide: (id: string) => void
  onGroup: (id: string) => void
  onUngroup: (id: string) => void
  onToggleTrackLock: (id: string) => void
  onToggleTrackHide: (id: string) => void
  onAddTrack: (type: Track['type']) => void
  onReorderTrack: (id: string, dir: -1 | 1) => void
}

const TRACK_H = 64

export function Timeline(props: TimelineProps) {
  const {
    tracks,
    clips,
    selectedId,
    currentTime,
    totalDuration,
    pixelsPerSecond: pps,
    snap,
    onSeek,
    onSelect,
    onMove,
    onTrim,
    onSplit,
    onDuplicate,
    onDelete,
    onToggleLock,
    onToggleHide,
    onGroup,
    onUngroup,
    onToggleTrackLock,
    onToggleTrackHide,
    onAddTrack,
    onReorderTrack,
  } = props

  const areaRef = useRef<HTMLDivElement>(null)
  const width = Math.max(totalDuration * pps + 200, 800)

  const timeFromClientX = useCallback(
    (clientX: number) => {
      const el = areaRef.current
      if (!el) return 0
      const rect = el.getBoundingClientRect()
      const x = clientX - rect.left + el.scrollLeft
      return Math.max(0, x / pps)
    },
    [pps],
  )

  const snapTime = useCallback(
    (t: number) => {
      if (!snap) return t
      const candidates = [0, currentTime]
      for (const c of clips) {
        candidates.push(c.start, c.start + clipDuration(c))
      }
      let best = t
      let bestDist = 0.3
      for (const cand of candidates) {
        const d = Math.abs(cand - t)
        if (d < bestDist) {
          bestDist = d
          best = cand
        }
      }
      return best
    },
    [snap, currentTime, clips, pps],
  )

  const handleScrub = useCallback(
    (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).dataset.handle) return
      onSeek(timeFromClientX(e.clientX))
      const move = (ev: PointerEvent) => onSeek(timeFromClientX(ev.clientX))
      const up = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
    },
    [onSeek, timeFromClientX],
  )

  const startTrim = useCallback(
    (e: React.PointerEvent, clip: Clip, edge: 'in' | 'out') => {
      e.stopPropagation()
      const startX = e.clientX
      const startIn = clip.in
      const startOut = clip.out
      const move = (ev: PointerEvent) => {
        const deltaSec = (ev.clientX - startX) / pps
        onTrim(clip.id, startIn + (edge === 'in' ? deltaSec : 0), startOut + (edge === 'out' ? deltaSec : 0))
      }
      const up = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
    },
    [pps, onTrim],
  )

  const startDrag = useCallback(
    (e: React.PointerEvent, clip: Clip) => {
      if (clip.locked) return
      e.stopPropagation()
      onSelect(clip.id)
      const startX = e.clientX
      const origStart = clip.start
      const move = (ev: PointerEvent) => {
        const deltaSec = (ev.clientX - startX) / pps
        let newStart = Math.max(0, origStart + deltaSec)
        newStart = snapTime(newStart)
        const trackEl = (ev.target as HTMLElement).closest('[data-track]')
        const trackId = (trackEl?.getAttribute('data-track') as string) || clip.trackId
        onMove(clip.id, newStart, trackId)
      }
      const up = () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
    },
    [pps, snapTime, onMove, onSelect],
  )

  const tickCount = Math.ceil(totalDuration) + 1
  const labelEvery = pps < 32 ? 5 : 1

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-3 py-1.5 text-xs text-muted-foreground">
        <span className="font-medium">Timeline</span>
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono">{formatTimecode(currentTime)}</span>
        <div className="ml-auto flex gap-1">
          <button
            onClick={() => onAddTrack('video')}
            className="rounded bg-muted px-2 py-0.5 hover:bg-accent"
          >
            + Video
          </button>
          <button
            onClick={() => onAddTrack('audio')}
            className="rounded bg-muted px-2 py-0.5 hover:bg-accent"
          >
            + Audio
          </button>
          <button
            onClick={() => onAddTrack('elements')}
            className="rounded bg-muted px-2 py-0.5 hover:bg-accent"
          >
            + Overlay
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Track headers */}
        <div className="w-40 shrink-0 overflow-y-auto border-r border-border bg-sidebar">
          <div className="h-7 border-b border-border" />
          {tracks.map((track) => (
            <div
              key={track.id}
              style={{ height: TRACK_H }}
              className={cn(
                'flex items-center gap-1 border-b border-border px-2',
                track.hidden && 'opacity-40',
              )}
            >
              <button
                onClick={() => onReorderTrack(track.id, -1)}
                className="text-muted-foreground hover:text-foreground"
              >
                ▲
              </button>
              <button
                onClick={() => onReorderTrack(track.id, 1)}
                className="text-muted-foreground hover:text-foreground"
              >
                ▼
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{track.name}</p>
                <p className="text-[10px] text-muted-foreground">{track.type}</p>
              </div>
              <button
                onClick={() => onToggleTrackLock(track.id)}
                className={cn('hover:text-foreground', track.locked ? 'text-primary' : 'text-muted-foreground')}
              >
                {track.locked ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
              </button>
              <button
                onClick={() => onToggleTrackHide(track.id)}
                className={cn('hover:text-foreground', track.hidden ? 'text-primary' : 'text-muted-foreground')}
              >
                {track.hidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              </button>
            </div>
          ))}
        </div>

        {/* Scrollable timeline area */}
        <div ref={areaRef} className="relative flex-1 overflow-auto custom-scrollbar">
          <div style={{ width }} className="relative select-none">
            {/* Ruler */}
            <div className="sticky top-0 z-20 h-7 border-b border-border bg-card">
              {Array.from({ length: tickCount }).map((_, s) => (
                <div key={s} className="absolute top-0 h-full" style={{ left: s * pps }}>
                  <div className="h-2 w-px bg-border" />
                  {s % labelEvery === 0 && (
                    <span className="absolute left-1 top-1 font-mono text-[10px] text-muted-foreground">
                      {formatTimecode(s)}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Playhead */}
            {totalDuration > 0 && (
              <div
                className="pointer-events-none absolute top-0 z-30 h-full"
                style={{ left: currentTime * pps }}
              >
                <div className="h-full w-px bg-primary" />
                <div className="absolute -left-1.5 top-0 size-3 rounded-b-sm bg-primary" />
              </div>
            )}

            {/* Tracks */}
            {tracks.map((track) => {
              const trackClips = clips.filter((c) => c.trackId === track.id)
              return (
                <div
                  key={track.id}
                  data-track={track.id}
                  onPointerDown={handleScrub}
                  style={{ height: TRACK_H }}
                  className={cn(
                    'relative border-b border-border',
                    track.locked ? 'bg-muted/10' : 'bg-muted/30',
                    track.hidden && 'opacity-30',
                  )}
                >
                  <AnimatePresence mode="popLayout">
                    {trackClips.map((clip) => {
                      const w = clipDuration(clip) * pps
                      const selected = clip.id === selectedId
                      const isMedia = clip.url
                      return (
                        <motion.div
                          key={clip.id}
                          layout
                          initial={{ opacity: 0, scaleX: 0.6 }}
                          animate={{ opacity: 1, scaleX: 1 }}
                          exit={{ opacity: 0, scaleX: 0.6 }}
                          onPointerDown={(e) => {
                            if ((e.target as HTMLElement).dataset.handle) return
                            if (track.locked) return
                            startDrag(e, clip)
                          }}
                          className={cn(
                            'group absolute top-1.5 flex h-[56px] cursor-grab items-center overflow-hidden rounded-md ring-1 ring-inset active:cursor-grabbing',
                            selected ? 'ring-2 ring-primary' : 'ring-border',
                            clip.locked && 'ring-amber-400/60',
                            clip.hidden && 'opacity-40',
                          )}
                          style={{
                            left: clip.start * pps,
                            width: w,
                            background: clipColor(track.type, clip.kind),
                          }}
                          whileHover={{ y: -1 }}
                        >
                          <div className="min-w-0 flex-1 px-2">
                            <p className="truncate text-[11px] font-medium text-white/90">
                              {clip.name}
                            </p>
                            <p className="font-mono text-[9px] text-white/60">
                              {formatTimecode(clipDuration(clip))}
                            </p>
                          </div>

                          {/* Clip toolbar */}
                          <div className="absolute right-1 top-1 flex gap-0.5 opacity-0 group-hover:opacity-100">
                            <ClipBtn title="Split" onClick={(e) => { e.stopPropagation(); onSplit(clip.id) }}>
                              <Scissors className="size-3" />
                            </ClipBtn>
                            <ClipBtn title="Duplicate" onClick={(e) => { e.stopPropagation(); onDuplicate(clip.id) }}>
                              <Copy className="size-3" />
                            </ClipBtn>
                            {clip.groupId ? (
                              <ClipBtn title="Ungroup" onClick={(e) => { e.stopPropagation(); onUngroup(clip.id) }}>
                                <Ungroup className="size-3" />
                              </ClipBtn>
                            ) : (
                              <ClipBtn title="Group" onClick={(e) => { e.stopPropagation(); onGroup(clip.id) }}>
                                <Group className="size-3" />
                              </ClipBtn>
                            )}
                            <ClipBtn title={clip.locked ? 'Unlock' : 'Lock'} onClick={(e) => { e.stopPropagation(); onToggleLock(clip.id) }}>
                              {clip.locked ? <Lock className="size-3" /> : <Unlock className="size-3" />}
                            </ClipBtn>
                            <ClipBtn title="Delete" onClick={(e) => { e.stopPropagation(); onDelete(clip.id) }}>
                              <Trash2 className="size-3" />
                            </ClipBtn>
                          </div>

                          {/* Trim handles for media clips */}
                          {isMedia && (
                            <>
                              <span
                                data-handle="in"
                                onPointerDown={(e) => startTrim(e, clip, 'in')}
                                className="absolute left-0 top-0 h-full w-2 cursor-ew-resize bg-primary/0 hover:bg-primary/70"
                                style={{ touchAction: 'none' }}
                              />
                              <span
                                data-handle="out"
                                onPointerDown={(e) => startTrim(e, clip, 'out')}
                                className="absolute right-0 top-0 h-full w-2 cursor-ew-resize bg-primary/0 hover:bg-primary/70"
                                style={{ touchAction: 'none' }}
                              />
                            </>
                          )}
                        </motion.div>
                      )
                    })}
                  </AnimatePresence>
                </div>
              )
            })}

            {clips.length === 0 && (
              <div className="flex h-40 items-center justify-center text-xs text-muted-foreground">
                Import media or add text to start building your timeline.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function ClipBtn({
  children,
  onClick,
  title,
}: {
  children: React.ReactNode
  onClick: (e: React.MouseEvent) => void
  title: string
}) {
  return (
    <button
      title={title}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onClick}
      className="flex size-5 items-center justify-center rounded bg-black/50 text-white/90 hover:bg-black/70"
    >
      {children}
    </button>
  )
}

function clipColor(trackType: string, kind: string) {
  if (kind === 'audio') return 'linear-gradient(135deg, oklch(0.6 0.12 200), oklch(0.5 0.1 200))'
  if (trackType === 'text') return 'linear-gradient(135deg, oklch(0.7 0.15 300), oklch(0.6 0.15 280))'
  if (trackType === 'elements') return 'linear-gradient(135deg, oklch(0.7 0.15 145), oklch(0.6 0.15 165))'
  if (kind === 'image' || kind === 'gif' || kind === 'svg')
    return 'linear-gradient(135deg, oklch(0.68 0.17 145), oklch(0.6 0.15 160))'
  return 'linear-gradient(135deg, oklch(0.79 0.15 66), oklch(0.7 0.14 50))'
}
