import { type Clip, type EditorState, clipDuration } from './types'
import { cssFilterString, resolveTransform } from './clip-render'
import { RESOLUTIONS } from './editor-constants'

export interface ExportOptions {
  format?: 'mp4' | 'webm' | 'mov' | 'gif'
  resolution?: '720p' | '1080p' | '2K' | '4K'
  fps?: number
  bitrate?: number
  watermark?: string | null
  onProgress?: (ratio: number) => void
  signal?: AbortSignal
}

function pickMimeType(format: string): { mime: string; ext: string } {
  const can = (t: string) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)
  if (format === 'mp4') {
    if (can('video/mp4')) return { mime: 'video/mp4', ext: 'mp4' }
    if (can('video/webm;codecs=vp9,opus')) return { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' }
    return { mime: 'video/webm', ext: 'webm' }
  }
  if (format === 'mov') {
    if (can('video/quicktime')) return { mime: 'video/quicktime', ext: 'mov' }
    return { mime: 'video/webm', ext: 'webm' }
  }
  if (can('video/webm;codecs=vp9,opus')) return { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' }
  if (can('video/webm;codecs=vp8,opus')) return { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' }
  return { mime: 'video/webm', ext: 'webm' }
}

export async function exportTimeline(
  state: EditorState,
  opts: ExportOptions = {},
): Promise<{ blob: Blob; ext: string }> {
  const format = opts.format ?? 'webm'
  const resolution = opts.resolution ?? '1080p'
  const fps = opts.fps ?? state.settings.fps ?? 30
  const bitrate = opts.bitrate ?? 8_000_000
  const watermark = opts.watermark ?? null
  const signal = opts.signal

  const total = state.clips.reduce((m, c) => Math.max(m, c.start + c.duration), 0)
  if (total <= 0) throw new Error('Timeline is empty')

  const { w: width, h: height } = RESOLUTIONS[resolution] ?? { w: state.settings.width, h: state.settings.height }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not supported')

  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
  const audioDest = audioCtx.createMediaStreamDestination()

  const canvasStream = canvas.captureStream(fps)
  const stream = new MediaStream([...canvasStream.getVideoTracks(), ...audioDest.stream.getAudioTracks()])

  const { mime, ext } = pickMimeType(format)
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate })
  const chunks: BlobPart[] = []
  recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data)
  const stopped = new Promise<void>((res) => (recorder.onstop = () => res()))

  // Element pools for each clip.
  const videoEls = new Map<string, HTMLVideoElement>()
  const audioEls = new Map<string, HTMLAudioElement>()
  const started = new Set<string>()

  const getVideo = (clip: Clip) => {
    let v = videoEls.get(clip.id)
    if (!v && clip.url) {
      v = document.createElement('video')
      v.src = clip.url
      v.crossOrigin = 'anonymous'
      v.muted = false
      v.playsInline = true
      v.preload = 'auto'
      v.addEventListener('loadeddata', () => {
        try {
          const src = audioCtx.createMediaElementSource(v!)
          src.connect(audioDest)
        } catch {
          /* already connected */
        }
      })
      videoEls.set(clip.id, v)
    }
    return v
  }
  const getAudio = (clip: Clip) => {
    let a = audioEls.get(clip.id)
    if (!a && clip.url) {
      a = document.createElement('audio')
      a.src = clip.url
      a.addEventListener('loadeddata', () => {
        try {
          const src = audioCtx.createMediaElementSource(a!)
          src.connect(audioDest)
        } catch {
          /* already connected */
        }
      })
      audioEls.set(clip.id, a)
    }
    return a
  }

  const bg = state.settings.background

  const drawBackground = () => {
    if (bg.type === 'color') {
      ctx!.fillStyle = bg.value
      ctx!.fillRect(0, 0, width, height)
    } else if (bg.type === 'gradient') {
      const g = ctx!.createLinearGradient(0, 0, width, height)
      g.addColorStop(0, bg.value)
      g.addColorStop(1, bg.value2 ?? bg.value)
      ctx!.fillStyle = g
      ctx!.fillRect(0, 0, width, height)
    } else {
      ctx!.fillStyle = '#000'
      ctx!.fillRect(0, 0, width, height)
    }
  }

  const drawClip = (clip: Clip, t: number) => {
    const local = t - clip.start
    const rt = resolveTransform(clip, local)
    const s = width / state.settings.width
    const cx = width / 2 + (rt.x / 100) * width
    const cy = height / 2 + (rt.y / 100) * height
    ctx!.save()
    ctx!.globalAlpha = rt.opacity / 100
    ctx!.translate(cx, cy)
    ctx!.rotate((rt.rotation * Math.PI) / 180)
    ctx!.scale(rt.scale * (rt.flipX ? -1 : 1), rt.scale * (rt.flipY ? -1 : 1))
    ctx!.filter = cssFilterString(clip.filters)

    if (clip.kind === 'video') {
      const v = getVideo(clip)
      if (v && v.readyState >= 2) {
        const dw = v.videoWidth * s
        const dh = v.videoHeight * s
        ctx!.drawImage(v, -dw / 2, -dh / 2, dw, dh)
      }
    } else if (clip.kind === 'image' || clip.kind === 'gif' || clip.kind === 'svg') {
      const img = new Image()
      img.src = clip.url!
      if (img.complete) {
        const dw = (img.naturalWidth || width) * s
        const dh = (img.naturalHeight || height) * s
        ctx!.drawImage(img, -dw / 2, -dh / 2, dw, dh)
      }
    } else if (clip.kind === 'text' && clip.text) {
      const tstyle = clip.text
      ctx!.font = `${tstyle.italic ? 'italic ' : ''}${tstyle.fontWeight} ${tstyle.fontSize * s}px '${tstyle.fontFamily}', sans-serif`
      ctx!.textAlign = tstyle.align
      ctx!.textBaseline = 'middle'
      ctx!.fillStyle = tstyle.color
      if (tstyle.shadow.enabled) {
        ctx!.shadowColor = tstyle.shadow.color
        ctx!.shadowBlur = tstyle.shadow.blur
        ctx!.shadowOffsetX = tstyle.shadow.x
        ctx!.shadowOffsetY = tstyle.shadow.y
      }
      const lines = tstyle.text.split('\n')
      lines.forEach((line, i) => {
        ctx!.fillText(line, 0, (i - (lines.length - 1) / 2) * tstyle.fontSize * s * tstyle.lineHeight)
      })
    } else if (clip.kind === 'shape' && clip.shape) {
      const sh = clip.shape
      ctx!.fillStyle = sh.fill
      const w = (sh.width / 100) * width
      const h = (sh.height / 100) * height
      ctx!.beginPath()
      if (sh.shape === 'ellipse') ctx!.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2)
      else if (sh.shape === 'rect') ctx!.rect(-w / 2, -h / 2, w, h)
      else if (sh.shape === 'triangle') ctx!.moveTo(0, -h / 2), ctx!.lineTo(w / 2, h / 2), ctx!.lineTo(-w / 2, h / 2), ctx!.closePath()
      else ctx!.rect(-w / 2, -h / 2, w, h)
      ctx!.fill()
    } else if (clip.kind === 'sticker' && clip.sticker) {
      ctx!.font = `${clip.sticker.size * s}px serif`
      ctx!.textAlign = 'center'
      ctx!.textBaseline = 'middle'
      ctx!.fillText(clip.sticker.emoji, 0, 0)
    } else if (clip.kind === 'caption' && clip.caption) {
      const c = clip.caption
      ctx!.font = `700 ${c.fontSize * s}px sans-serif`
      ctx!.fillStyle = c.color
      ctx!.textAlign = 'center'
      ctx!.textBaseline = 'middle'
      ctx!.fillText(c.text, 0, 0)
    }
    ctx!.restore()
  }

  // Keep elements in sync with virtual time.
  const syncElements = (t: number) => {
    for (const clip of state.clips) {
      const local = t - clip.start
      const visible = local >= 0 && local < clipDuration(clip)
      if (clip.kind === 'video' && clip.url) {
        const v = getVideo(clip)
        if (!v) continue
        if (visible) {
          if (!started.has(clip.id)) {
            started.add(clip.id)
            v.currentTime = clip.audio.reversed ? clip.out : clip.in
          }
          if (v.paused) void v.play().catch(() => {})
          v.volume = clip.audio.muted ? 0 : clip.audio.volume / 100
        } else if (!v.paused) {
          v.pause()
        }
      }
      if (clip.kind === 'audio' && clip.url) {
        const a = getAudio(clip)
        if (!a) continue
        if (visible) {
          if (!started.has(clip.id)) {
            started.add(clip.id)
            a.currentTime = clip.in
          }
          if (a.paused) void a.play().catch(() => {})
          a.volume = clip.audio.muted ? 0 : clip.audio.volume / 100
        } else if (!a.paused) {
          a.pause()
        }
      }
    }
  }

  recorder.start()
  await new Promise<void>((resolve) => {
    const frame = () => {
      if (signal?.aborted) return resolve()
      const t = Math.min(total, (performance.now() - startTime) / 1000 * 1)
      drawBackground()
      const visible = state.clips
        .filter((c) => !c.hidden && t >= c.start && t < c.start + clipDuration(c))
        .sort((a, b) => trackZ(a) - trackZ(b))
      for (const clip of visible) drawClip(clip, t)
      if (watermark) {
        ctx!.save()
        ctx!.globalAlpha = 0.7
        ctx!.font = `600 ${Math.round(height * 0.03)}px sans-serif`
        ctx!.fillStyle = '#ffffff'
        ctx!.textAlign = 'right'
        ctx!.fillText(watermark, width - 24, height - 24)
        ctx!.restore()
      }
      syncElements(t)
      opts.onProgress?.(Math.min(1, t / total))
      if (t >= total) return resolve()
      requestAnimationFrame(frame)
    }
    const startTime = performance.now()
    requestAnimationFrame(frame)
  })

  recorder.stop()
  await stopped
  audioCtx.close()
  for (const v of videoEls.values()) v.pause()
  for (const a of audioEls.values()) a.pause()

  if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError')
  opts.onProgress?.(1)
  return { blob: new Blob(chunks, { type: mime }), ext }
}

function trackZ(clip: Clip) {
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
