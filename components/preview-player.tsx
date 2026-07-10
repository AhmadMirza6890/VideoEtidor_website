'use client'

import { useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Film } from 'lucide-react'
import type { Clip, ProjectSettings } from '@/lib/types'
import { clipDuration } from '@/lib/types'
import { cssFilterString, resolveTransform, transformToCss } from '@/lib/clip-render'

interface PreviewPlayerProps {
  settings: ProjectSettings
  clips: Clip[]
  currentTime: number
  totalDuration: number
  playing: boolean
  onTimeChange: (t: number) => void
  onPlayingChange: (p: boolean) => void
}

export function PreviewPlayer({
  settings,
  clips,
  currentTime,
  totalDuration,
  playing,
  onTimeChange,
  onPlayingChange,
}: PreviewPlayerProps) {
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map())
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map())
  const rafRef = useRef<number | null>(null)
  const lastTs = useRef<number>(0)
  const timeRef = useRef<number>(0)

  useEffect(() => {
    timeRef.current = currentTime
  }, [currentTime])
  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      return
    }
    lastTs.current = performance.now()
    const tick = () => {
      const now = performance.now()
      const dt = (now - lastTs.current) / 1000
      lastTs.current = now
      const next = timeRef.current + dt
      if (next >= Math.max(totalDuration, 0.01)) {
        onTimeChange(Math.max(totalDuration, 0))
        onPlayingChange(false)
        return
      }
      timeRef.current = next
      onTimeChange(next)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing])

  // Drive media elements to the playhead.
  useEffect(() => {
    for (const clip of clips) {
      const local = currentTime - clip.start
      const visible = !clip.hidden && local >= 0 && local < clipDuration(clip)
      if (clip.kind === 'video' && clip.url) {
        const v = videoRefs.current.get(clip.id)
        if (!v) continue
        if (visible) {
          const sourceTime = clip.audio.reversed
            ? Math.max(clip.in, Math.min(clip.out - local, clip.out))
            : clip.in + local * clip.audio.speed
          if (Math.abs(v.currentTime - sourceTime) > 0.2)
            v.currentTime = Math.max(clip.in, Math.min(sourceTime, clip.out))
          v.volume = clip.audio.muted ? 0 : clip.audio.volume / 100
          if (v.paused && playing) void v.play().catch(() => {})
        } else if (!v.paused) {
          v.pause()
        }
      }
      if (clip.kind === 'audio' && clip.url) {
        const a = audioRefs.current.get(clip.id)
        if (!a) continue
        if (visible) {
          const sourceTime = clip.in + local
          if (Math.abs(a.currentTime - sourceTime) > 0.2)
            a.currentTime = Math.max(clip.in, Math.min(sourceTime, clip.out))
          a.volume = (clip.audio.volume / 100) * fadeGain(clip, local)
          a.muted = clip.audio.muted
          if (a.paused && playing) void a.play().catch(() => {})
        } else if (!a.paused) {
          a.pause()
        }
      }
    }
  }, [currentTime, clips, playing])

  const visibleClips = useMemo(
    () =>
      clips
        .filter(
          (c) => !c.hidden && currentTime >= c.start && currentTime < c.start + clipDuration(c) + 0.001,
        )
        .sort((a, b) => trackOrder(a) - trackOrder(b)),
    [clips, currentTime],
  )

  const bg = useMemo(() => {
    const s = settings.background
    if (s.type === 'gradient') {
      const angle = s.angle ?? 180
      return `linear-gradient(${angle}deg, ${s.value}, ${s.value2 ?? s.value})`
    }
    if (s.type === 'image' && s.value.startsWith('data:')) {
      return `url(${s.value})`
    }
    return s.value
  }, [settings.background])

  const setVideo = (id: string) => (el: HTMLVideoElement | null) => {
    if (el) videoRefs.current.set(id, el)
    else videoRefs.current.delete(id)
  }
  const setAudio = (id: string) => (el: HTMLAudioElement | null) => {
    if (el) audioRefs.current.set(id, el)
    else audioRefs.current.delete(id)
  }

  return (
    <div className="flex h-full min-h-0 w-full items-center justify-center bg-black/60 p-4">
      <motion.div
        layout
        className="relative flex h-full max-h-full w-full max-w-5xl items-center justify-center overflow-hidden rounded-lg ring-1 ring-border"
        style={{ aspectRatio: `${settings.width} / ${settings.height}` }}
      >
        <div
          className="relative h-full w-full overflow-hidden"
          style={{ background: bg + ' center / cover' }}
        >
          {settings.showGrid && (
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.15) 1px, transparent 1px)',
                backgroundSize: '10% 10%',
              }}
            />
          )}
          {settings.showSafeArea && (
            <div className="pointer-events-none absolute inset-[5%] rounded-sm border border-dashed border-white/40" />
          )}

          {visibleClips.length === 0 && (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted-foreground">
              <Film className="size-10" strokeWidth={1.5} />
              <p className="text-sm">Add a clip to start editing</p>
            </div>
          )}

          <AnimatePresence>
            {visibleClips.map((clip) => (
              <ClipLayer
                key={clip.id}
                clip={clip}
                currentTime={currentTime}
                registerVideo={setVideo(clip.id)}
                registerAudio={setAudio(clip.id)}
              />
            ))}
          </AnimatePresence>

          {settings.showGuides && (
            <>
              <div className="pointer-events-none absolute left-1/2 top-0 h-full w-px bg-white/20" />
              <div className="pointer-events-none absolute left-0 top-1/2 h-px w-full bg-white/20" />
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}

function ClipLayer({
  clip,
  currentTime,
  registerVideo,
  registerAudio,
}: {
  clip: Clip
  currentTime: number
  registerVideo: (el: HTMLVideoElement | null) => void
  registerAudio: (el: HTMLAudioElement | null) => void
}) {
  const local = currentTime - clip.start
  const rt = resolveTransform(clip, local)
  const pos = transformToCss(rt)
  const filter = cssFilterString(clip.filters) + effectFilters(clip)
  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    left: '50%',
    top: '50%',
    ...pos,
    filter,
  }

  if (clip.kind === 'video') {
    return (
      <video
        ref={registerVideo}
        src={clip.url}
        playsInline
        className="h-full w-full object-contain"
        style={baseStyle}
      />
    )
  }

  if (clip.kind === 'audio') {
    return <audio ref={registerAudio} src={clip.url} />
  }

  if (clip.kind === 'image' || clip.kind === 'gif' || clip.kind === 'svg') {
    return <img src={clip.url} alt={clip.name} className="h-full w-full object-contain" style={baseStyle} />
  }

  if (clip.kind === 'text' && clip.text) {
    const t = clip.text
    const grad = t.gradient.enabled
      ? `linear-gradient(${t.gradient.angle}deg, ${t.gradient.colors.join(', ')})`
      : undefined
    return (
      <div
        style={{
          ...baseStyle,
          width: '90%',
          textAlign: t.align,
          fontSize: t.fontSize,
          fontFamily: `'${t.fontFamily}', sans-serif`,
          fontWeight: t.fontWeight,
          fontStyle: t.italic ? 'italic' : 'normal',
          letterSpacing: t.letterSpacing,
          lineHeight: t.lineHeight,
          textTransform: t.uppercase ? 'uppercase' : 'none',
          color: t.gradient.enabled ? 'transparent' : t.color,
          backgroundImage: grad,
          WebkitBackgroundClip: grad ? 'text' : undefined,
          backgroundClip: grad ? 'text' : undefined,
          textShadow: t.shadow.enabled
            ? `${t.shadow.x}px ${t.shadow.y}px ${t.shadow.blur}px ${t.shadow.color}`
            : undefined,
          WebkitTextStroke: t.stroke.enabled ? `${t.stroke.width}px ${t.stroke.color}` : undefined,
          padding: t.background.enabled ? t.background.padding : undefined,
          borderRadius: t.background.enabled ? t.background.radius : undefined,
          backgroundColor: t.background.enabled ? t.background.color : undefined,
        }}
      >
        {clip.animIn === 'typewriter' || clip.animOut === 'typewriter'
          ? t.text.slice(0, Math.floor(t.text.length * typewriterProgress(clip, local)))
          : t.text}
      </div>
    )
  }

  if (clip.kind === 'shape' && clip.shape) {
    return (
      <div style={{ ...baseStyle, width: `${clip.shape.width}%`, height: `${clip.shape.height}%` }}>
        <ShapeSvg shape={clip.shape} />
      </div>
    )
  }

  if (clip.kind === 'sticker' && clip.sticker) {
    return (
      <div style={{ ...baseStyle, fontSize: clip.sticker.size, lineHeight: 1 }}>{clip.sticker.emoji}</div>
    )
  }

  if (clip.kind === 'caption' && clip.caption) {
    const c = clip.caption
    const top = c.position === 'bottom' ? '90%' : c.position === 'top' ? '10%' : '50%'
    return (
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top,
          transform: 'translate(-50%, -50%)',
          ...pos,
          width: '90%',
          textAlign: 'center',
          fontSize: c.fontSize,
          color: c.color,
          background: c.background,
          padding: '6px 14px',
          borderRadius: 8,
          fontWeight: 700,
        }}
      >
        {c.text}
      </div>
    )
  }

  return null
}

function ShapeSvg({ shape }: { shape: NonNullable<Clip['shape']> }) {
  const common = { fill: shape.fill, stroke: shape.strokeWidth ? shape.strokeColor : 'none', strokeWidth: shape.strokeWidth } as const
  switch (shape.shape) {
    case 'ellipse':
      return <svg viewBox="0 0 100 100" className="h-full w-full"><ellipse cx="50" cy="50" rx="48" ry="48" {...common} /></svg>
    case 'triangle':
      return <svg viewBox="0 0 100 100" className="h-full w-full"><polygon points="50,4 96,96 4,96" {...common} /></svg>
    case 'line':
      return <svg viewBox="0 0 100 100" className="h-full w-full"><line x1="4" y1="50" x2="96" y2="50" stroke={shape.fill} strokeWidth="8" /></svg>
    case 'star':
      return <svg viewBox="0 0 100 100" className="h-full w-full"><polygon points={starPoints(50, 50, 46, 20, 5)} {...common} /></svg>
    case 'heart':
      return <svg viewBox="0 0 100 100" className="h-full w-full"><path d="M50 88 C 10 55, 4 30, 26 20 C 40 13, 50 26, 50 32 C 50 26, 60 13, 74 20 C 96 30, 90 55, 50 88 Z" {...common} /></svg>
    case 'diamond':
      return <svg viewBox="0 0 100 100" className="h-full w-full"><polygon points="50,4 96,50 50,96 4,50" {...common} /></svg>
    case 'arrow':
      return <svg viewBox="0 0 100 100" className="h-full w-full"><polygon points="10,42 60,42 60,24 96,50 60,76 60,58 10,58" {...common} /></svg>
    default:
      return <svg viewBox="0 0 100 100" className="h-full w-full"><rect x="4" y="4" width="92" height="92" rx="6" {...common} /></svg>
  }
}

function starPoints(cx: number, cy: number, outer: number, inner: number, points: number) {
  const pts: string[] = []
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (Math.PI / points) * i - Math.PI / 2
    pts.push(`${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`)
  }
  return pts.join(' ')
}

function fadeGain(clip: Clip, local: number) {
  const dur = clipDuration(clip)
  let g = 1
  if (clip.audio.fadeIn > 0) g *= Math.min(1, local / clip.audio.fadeIn)
  if (clip.audio.fadeOut > 0) g *= Math.min(1, (dur - local) / clip.audio.fadeOut)
  return Math.max(0, g)
}

function typewriterProgress(clip: Clip, local: number) {
  if (clip.animIn === 'typewriter' && local < clip.animDuration) return local / clip.animDuration
  if (clip.animOut === 'typewriter' && local > clip.duration - clip.animDuration)
    return 1 - (local - (clip.duration - clip.animDuration)) / clip.animDuration
  return 1
}

function effectFilters(clip: Clip): string {
  let f = ''
  for (const e of clip.effects) {
    if (!e.enabled) continue
    const k = e.intensity / 100
    switch (e.id) {
      case 'motionBlur':
        f += ` blur(${(k * 6).toFixed(1)}px)`
        break
      case 'sharpen':
        f += ' contrast(1.2) saturate(1.1)'
        break
      case 'vintage':
        f += ` sepia(${(k * 60).toFixed(0)}%) contrast(1.1) brightness(1.05)`
        break
      case 'vhs':
        f += ` hue-rotate(${(k * 20).toFixed(0)}deg) saturate(${(1 + k * 0.5).toFixed(2)}) contrast(1.1)`
        break
      case 'glitch':
        f += ` hue-rotate(${(k * 40).toFixed(0)}deg) contrast(1.2)`
        break
      case 'cartoon':
        f += ' saturate(1.6) contrast(1.3)'
        break
      case 'neon':
        f += ' saturate(1.8) contrast(1.3)'
        break
      case 'glow':
        f += ' brightness(1.1)'
        break
    }
  }
  return f
}

function trackOrder(clip: Clip) {
  switch (clip.kind) {
    case 'video':
    case 'image':
    case 'gif':
    case 'svg':
      return 0
    case 'caption':
      return 1
    case 'text':
      return 2
    case 'shape':
      return 3
    case 'sticker':
      return 4
    default:
      return 5
  }
}
