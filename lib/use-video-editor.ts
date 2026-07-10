'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  type AudioProps,
  type CaptionStyle,
  type Clip,
  type EditorState,
  type EffectInstance,
  type FilterState,
  type ProjectSettings,
  type ShapeStyle,
  type StickerStyle,
  type TextStyle,
  type Track,
  type TrackType,
  type Transition,
  type Transform,
  type AnimPreset,
  defaultAudio,
  defaultCaption,
  defaultFilters,
  defaultShape,
  defaultSticker,
  defaultText,
  defaultTransform,
} from './types'
import { ASPECT_PRESETS } from './editor-constants'

let counter = 0
const uid = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${(counter++).toString(36)}`

const MIN_CLIP = 0.2

export function probeMedia(
  file: File,
): Promise<{ width: number; height: number; duration: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    if (file.type.startsWith('video/')) {
      const v = document.createElement('video')
      v.preload = 'metadata'
      v.src = url
      v.onloadedmetadata = () => {
        resolve({ width: v.videoWidth, height: v.videoHeight, duration: v.duration || 0 })
        setTimeout(() => URL.revokeObjectURL(url), 2000)
      }
      v.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Could not read video'))
      }
    } else if (file.type.startsWith('audio/')) {
      const a = document.createElement('audio')
      a.preload = 'metadata'
      a.src = url
      a.onloadedmetadata = () => {
        resolve({ width: 0, height: 0, duration: a.duration || 0 })
        setTimeout(() => URL.revokeObjectURL(url), 2000)
      }
      a.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Could not read audio'))
      }
    } else {
      const img = new Image()
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight, duration: 0 })
        setTimeout(() => URL.revokeObjectURL(url), 2000)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Could not read image'))
      }
      img.src = url
    }
  })
}

function makeClip(partial: Partial<Clip> & Pick<Clip, 'kind' | 'trackId'>): Clip {
  return {
    id: uid('clip'),
    name: 'Clip',
    url: undefined,
    sourceWidth: 0,
    sourceHeight: 0,
    in: 0,
    out: 0,
    start: 0,
    duration: 0,
    transform: defaultTransform(),
    filters: defaultFilters(),
    effects: [],
    audio: defaultAudio(),
    animIn: 'none',
    animOut: 'none',
    animDuration: 0.5,
    keyframes: [],
    transitionIn: { type: 'none', duration: 0 },
    transitionOut: { type: 'none', duration: 0 },
    locked: false,
    hidden: false,
    ...partial,
  }
}

export function useVideoEditor(projectId?: string, initial?: EditorState | null) {
  const [state, setState] = useState<EditorState>(() => initial ?? defaultEditorState())
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [currentTime, setCurrentTimeState] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [history, setHistory] = useState<EditorState[]>([])
  const [future, setFuture] = useState<EditorState[]>([])
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSaved = useRef<number>(0)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])



  // ── Mutation helper with undo history ─────────────────────────────────────
  const scheduleSave = useCallback(
    (draft: EditorState) => {
      if (!projectId) return
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        const payload = {
          data: JSON.stringify({ version: 2, ...draft }),
          width: draft.settings.width,
          height: draft.settings.height,
          fps: draft.settings.fps,
          duration: totalDurationOf(draft),
        }
        fetch(`/api/projects/${projectId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => {})
      }, 1200)
    },
    [projectId],
  )

  const commit = useCallback((next: EditorState, record = true) => {
    if (record) {
      setHistory((h) => [...h.slice(-49), stateRef.current])
      setFuture([])
    }
    setState(next)
  }, [])

  const patch = useCallback(
    (mutator: (draft: EditorState) => void, record = true, autoSave = true) => {
      const prev = stateRef.current
      const draft: EditorState = structuredClone(prev)
      mutator(draft)
      if (record) {
        setHistory((h) => [...h.slice(-49), prev])
        setFuture([])
      }
      if (autoSave) scheduleSave(draft)
      setState(draft)
    },
    [scheduleSave],
  )

  // ── Track helpers ─────────────────────────────────────────────────────────
  const ensureTrack = useCallback(
    (type: TrackType): string => {
      let id = stateRef.current.tracks.find((t) => t.type === type)?.id
      if (!id) {
        const track: Track = {
          id: uid('track'),
          type,
          name: trackName(type),
          locked: false,
          hidden: false,
          height: 1,
        }
        const next = { ...stateRef.current, tracks: [...stateRef.current.tracks, track] }
        scheduleSave(next)
        setState(next)
        id = track.id
      }
      return id
    },
    [scheduleSave],
  )

  const trackEnd = useCallback(
    (tracks: Track[], clips: Clip[], trackId: string) =>
      clips.filter((c) => c.trackId === trackId).reduce((m, c) => Math.max(m, c.start + c.duration), 0),
    [],
  )

  // ── Adding media ──────────────────────────────────────────────────────────
  const addFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files)
      const created: Clip[] = []
      for (const file of list) {
        try {
          const meta = await probeMedia(file)
          const url = URL.createObjectURL(file)
          if (file.type.startsWith('video/')) {
            const trackId = ensureTrack('video')
            created.push(
              makeClip({
                kind: 'video',
                trackId,
                name: file.name.replace(/\.[^.]+$/, ''),
                url,
                sourceWidth: meta.width,
                sourceHeight: meta.height,
                in: 0,
                out: meta.duration,
                duration: meta.duration,
                start: trackEnd(state.tracks, state.clips, trackId),
              }),
            )
          } else if (file.type.startsWith('audio/')) {
            const trackId = ensureTrack('audio')
            created.push(
              makeClip({
                kind: 'audio',
                trackId,
                name: file.name.replace(/\.[^.]+$/, ''),
                url,
                in: 0,
                out: meta.duration,
                duration: meta.duration,
                start: trackEnd(state.tracks, state.clips, trackId),
              }),
            )
          } else if (file.type.startsWith('image/')) {
            const isGif = file.type === 'image/gif'
            const isSvg = file.type === 'image/svg+xml'
            const trackId = ensureTrack('video')
            created.push(
              makeClip({
                kind: isSvg ? 'svg' : isGif ? 'gif' : 'image',
                trackId,
                name: file.name.replace(/\.[^.]+$/, ''),
                url,
                sourceWidth: meta.width,
                sourceHeight: meta.height,
                duration: 5,
                start: trackEnd(state.tracks, state.clips, trackId),
              }),
            )
          }
        } catch {
          /* skip unreadable files */
        }
      }
      if (created.length) {
        patch((d) => {
          d.clips.push(...created)
        })
        setSelectedId(created[created.length - 1].id)
      }
    },
    [ensureTrack, patch, state.tracks, state.clips, trackEnd],
  )

  // ── Adding generated clips ─────────────────────────────────────────────────
  const addText = useCallback(() => {
    const trackId = ensureTrack('text')
    const clip = makeClip({
      kind: 'text',
      trackId,
      name: 'Text',
      text: defaultText(),
      duration: 4,
      start: trackEnd(state.tracks, state.clips, trackId),
      animIn: 'fadeIn',
    })
    patch((d) => d.clips.push(clip))
    setSelectedId(clip.id)
  }, [ensureTrack, patch, state.tracks, state.clips, trackEnd])

  const addCaption = useCallback(() => {
    const trackId = ensureTrack('text')
    const clip = makeClip({
      kind: 'caption',
      trackId,
      name: 'Caption',
      caption: { ...defaultCaption(), text: 'Type a caption…' },
      duration: 3,
      start: trackEnd(state.tracks, state.clips, trackId),
      animIn: 'fadeIn',
    })
    patch((d) => d.clips.push(clip))
    setSelectedId(clip.id)
  }, [ensureTrack, patch, state.tracks, state.clips, trackEnd])

  const addShape = useCallback(() => {
    const trackId = ensureTrack('elements')
    const clip = makeClip({
      kind: 'shape',
      trackId,
      name: 'Shape',
      shape: defaultShape(),
      duration: 4,
      start: trackEnd(state.tracks, state.clips, trackId),
      animIn: 'pop',
    })
    patch((d) => d.clips.push(clip))
    setSelectedId(clip.id)
  }, [ensureTrack, patch, state.tracks, state.clips, trackEnd])

  const addSticker = useCallback(() => {
    const trackId = ensureTrack('elements')
    const clip = makeClip({
      kind: 'sticker',
      trackId,
      name: 'Sticker',
      sticker: defaultSticker(),
      duration: 4,
      start: trackEnd(state.tracks, state.clips, trackId),
      animIn: 'pop',
    })
    patch((d) => d.clips.push(clip))
    setSelectedId(clip.id)
  }, [ensureTrack, patch, state.tracks, state.clips, trackEnd])

  const addUrlClip = useCallback(
    (url: string, kind: 'image' | 'gif' | 'svg' | 'video', name: string) => {
      const trackId = ensureTrack(kind === 'video' ? 'video' : 'video')
      const clip = makeClip({
        kind,
        trackId,
        name,
        url,
        duration: kind === 'video' ? 5 : 5,
        start: trackEnd(state.tracks, state.clips, trackId),
      })
      patch((d) => d.clips.push(clip))
      setSelectedId(clip.id)
    },
    [ensureTrack, patch, state.tracks, state.clips, trackEnd],
  )

  // ── Clip-level updates ──────────────────────────────────────────────────────
  const updateClip = useCallback(
    (id: string, patchFn: (c: Clip) => void, record = true) => {
      patch((d) => {
        const c = d.clips.find((x) => x.id === id)
        if (c && !c.locked) patchFn(c)
      }, record)
    },
    [patch],
  )

  const updateSelected = useCallback(
    (patchFn: (c: Clip) => void, record = true) => {
      if (selectedId) updateClip(selectedId, patchFn, record)
    },
    [selectedId, updateClip],
  )

  const setTransform = useCallback(
    (t: Partial<Transform>) => updateSelected((c) => Object.assign(c.transform, t)),
    [updateSelected],
  )
  const setFilters = useCallback(
    (f: Partial<FilterState>) => updateSelected((c) => Object.assign(c.filters, f)),
    [updateSelected],
  )
  const setAudio = useCallback(
    (a: Partial<AudioProps>) => updateSelected((c) => Object.assign(c.audio, a)),
    [updateSelected],
  )
  const setText = useCallback(
    (t: Partial<TextStyle>) => updateSelected((c) => Object.assign(c.text!, t)),
    [updateSelected],
  )
  const setShape = useCallback(
    (s: Partial<ShapeStyle>) => updateSelected((c) => Object.assign(c.shape!, s)),
    [updateSelected],
  )
  const setSticker = useCallback(
    (s: Partial<StickerStyle>) => updateSelected((c) => Object.assign(c.sticker!, s)),
    [updateSelected],
  )
  const setCaption = useCallback(
    (s: Partial<CaptionStyle>) => updateSelected((c) => Object.assign(c.caption!, s)),
    [updateSelected],
  )
  const setAnim = useCallback(
    (inP: AnimPreset, outP: AnimPreset, dur: number) =>
      updateSelected((c) => {
        c.animIn = inP
        c.animOut = outP
        c.animDuration = dur
      }),
    [updateSelected],
  )
  const setTransition = useCallback(
    (which: 'in' | 'out', t: Transition) =>
      updateSelected((c) => {
        if (which === 'in') c.transitionIn = t
        else c.transitionOut = t
      }),
    [updateSelected],
  )

  // ── Effects ───────────────────────────────────────────────────────────────
  const toggleEffect = useCallback(
    (id: EffectInstance['id']) => {
      updateSelected((c) => {
        const existing = c.effects.find((e) => e.id === id)
        if (existing) existing.enabled = !existing.enabled
        else c.effects.push({ id, enabled: true, intensity: 50 })
      })
    },
    [updateSelected],
  )
  const setEffectIntensity = useCallback(
    (id: EffectInstance['id'], intensity: number) => {
      updateSelected((c) => {
        const e = c.effects.find((x) => x.id === id)
        if (e) e.intensity = intensity
      })
    },
    [updateSelected],
  )

  // ── Trim / split / move ─────────────────────────────────────────────────────
  const updateTrim = useCallback(
    (id: string, inPoint: number, outPoint: number) => {
      updateClip(id, (c) => {
        const max = c.url ? sourceDur(c) : c.duration
        const nextIn = Math.max(0, Math.min(inPoint, max - MIN_CLIP))
        const nextOut = Math.min(max, Math.max(outPoint, nextIn + MIN_CLIP))
        const wasDur = c.duration
        c.in = nextIn
        c.out = nextOut
        c.duration = c.url ? nextOut - nextIn : c.duration
        if (c.url) {
          // keep downstream anchored: shift following clips on same track
          shiftFollowing(state, c.trackId, c.id, c.duration - wasDur)
        }
      })
    },
    [updateClip, state],
  )

  const moveClip = useCallback(
    (id: string, newStart: number, newTrackId?: string) => {
      patch((d) => {
        const c = d.clips.find((x) => x.id === id)
        if (!c) return
        const start = Math.max(0, newStart)
        if (newTrackId && newTrackId !== c.trackId) {
          const target = d.tracks.find((t) => t.id === newTrackId)
          if (target && canHold(target.type, c.kind)) c.trackId = newTrackId
        }
        const delta = start - c.start
        c.start = start
        if (d.settings.ripple && Math.abs(delta) > 0.001) {
          for (const o of d.clips) {
            if (o.trackId === c.trackId && o.id !== c.id && o.start >= c.start + c.duration) {
              o.start = Math.max(0, o.start + delta)
            }
          }
        }
      })
    },
    [patch],
  )

  const splitAtPlayhead = useCallback((t: number = currentTime) => {
    patch((d) => {
      const target = d.clips.find(
        (c) => t > c.start + 0.05 && t < c.start + c.duration - 0.05 && !c.locked && isMediaLike(c),
      )
      if (!target) return
      const local = t - target.start
      const right = makeClip({ ...structuredClone(target), id: uid('clip') })
      target.duration = local
      if (target.url) target.out = target.in + local
      right.start = t
      right.duration = (target.url ? sourceDur(target) : target.duration) - local
      if (right.url) right.in = target.in + local
      d.clips.push(right)
    })
    setSelectedId(null)
  }, [currentTime, patch])

  const duplicateClip = useCallback(
    (id: string) => {
      patch((d) => {
        const c = d.clips.find((x) => x.id === id)
        if (!c) return
        const copy = makeClip({ ...structuredClone(c), id: uid('clip') })
        copy.start = c.start + c.duration + 0.05
        copy.name = c.name + ' copy'
        d.clips.push(copy)
        // set selection after
        pendingSelect.current = copy.id
      })
    },
    [patch],
  )
  const pendingSelect = useRef<string | null>(null)

  const deleteClip = useCallback(
    (id: string) => {
      patch((d) => {
        const c = d.clips.find((x) => x.id === id)
        if (c?.url) URL.revokeObjectURL(c.url)
        d.clips = d.clips.filter((x) => x.id !== id)
      })
      setSelectedId((cur) => (cur === id ? null : cur))
    },
    [patch],
  )

  const groupSelected = useCallback(
    (ids: string[]) => {
      const gid = uid('grp')
      patch((d) => {
        for (const id of ids) {
          const c = d.clips.find((x) => x.id === id)
          if (c) c.groupId = gid
        }
      })
    },
    [patch],
  )

  const ungroup = useCallback(
    (id: string) => {
      patch((d) => {
        const c = d.clips.find((x) => x.id === id)
        const gid = c?.groupId
        if (gid) for (const x of d.clips) if (x.groupId === gid) x.groupId = undefined
      })
    },
    [patch],
  )

  const toggleLock = useCallback(
    (id: string) => {
      patch((d) => {
        const c = d.clips.find((x) => x.id === id)
        if (c) c.locked = !c.locked
      })
    },
    [patch],
  )

  const toggleHide = useCallback(
    (id: string) => {
      patch((d) => {
        const c = d.clips.find((x) => x.id === id)
        if (c) c.hidden = !c.hidden
      })
    },
    [patch],
  )

  // ── Track ops ───────────────────────────────────────────────────────────────
  const addTrack = useCallback(
    (type: TrackType) => {
      const track: Track = { id: uid('track'), type, name: trackName(type), locked: false, hidden: false, height: 1 }
      setState((prev) => ({ ...prev, tracks: [...prev.tracks, track] }))
    },
    [],
  )
  const removeTrack = useCallback(
    (id: string) => {
      commit({
        ...state,
        tracks: state.tracks.filter((t) => t.id !== id),
        clips: state.clips.filter((c) => c.trackId !== id),
      })
    },
    [state, commit],
  )
  const toggleTrackLock = useCallback(
    (id: string) => patch((d) => {
      const t = d.tracks.find((x) => x.id === id)
      if (t) t.locked = !t.locked
    }),
    [patch],
  )
  const toggleTrackHide = useCallback(
    (id: string) => patch((d) => {
      const t = d.tracks.find((x) => x.id === id)
      if (t) t.hidden = !t.hidden
    }),
    [patch],
  )
  const reorderTrack = useCallback(
    (id: string, dir: -1 | 1) => {
      setState((prev) => {
        const idx = prev.tracks.findIndex((t) => t.id === id)
        const target = idx + dir
        if (idx < 0 || target < 0 || target >= prev.tracks.length) return prev
        const tracks = [...prev.tracks]
        ;[tracks[idx], tracks[target]] = [tracks[target], tracks[idx]]
        return { ...prev, tracks }
      })
    },
    [],
  )

  // ── Settings ───────────────────────────────────────────────────────────────
  const updateSettings = useCallback(
    (patchFn: (s: ProjectSettings) => void) => {
      patch((d) => patchFn(d.settings))
    },
    [patch],
  )

  const setAspect = useCallback(
    (aspect: ProjectSettings['aspect']) => {
      const preset = ASPECT_PRESETS[aspect]
      patch((d) => {
        d.settings.aspect = aspect
        d.settings.width = preset.width
        d.settings.height = preset.height
      })
    },
    [patch],
  )

  // ── Undo / redo ─────────────────────────────────────────────────────────────
  const undo = useCallback(() => {
    setState((prev) => {
      if (history.length === 0) return prev
      const last = history[history.length - 1]
      setHistory((h) => h.slice(0, -1))
      setFuture((f) => [prev, ...f])
      return last
    })
  }, [history])

  const redo = useCallback(() => {
    setState((prev) => {
      if (future.length === 0) return prev
      const next = future[0]
      setFuture((f) => f.slice(1))
      setHistory((h) => [...h, prev])
      return next
    })
  }, [future])

  // ── Selection-aware playback ────────────────────────────────────────────────
  const seek = useCallback(
    (t: number) => setCurrentTimeState(Math.max(0, Math.min(t, totalDurationOf(state)))),
    [state],
  )
  const setCurrentTime = useCallback((t: number) => setCurrentTimeState(t), [])

  // apply pending selection
  useEffect(() => {
    if (pendingSelect.current) {
      setSelectedId(pendingSelect.current)
      pendingSelect.current = null
    }
  })

  const selectedClip = useMemo(
    () => state.clips.find((c) => c.id === selectedId) ?? null,
    [state.clips, selectedId],
  )
  const selectedTrack = useMemo(
    () => state.tracks.find((t) => t.id === selectedClip?.trackId) ?? null,
    [state.tracks, selectedClip],
  )
  const totalDuration = useMemo(() => totalDurationOf(state), [state])

  const activeClips = useMemo(() => visibleClipsAt(state.clips, currentTime), [state.clips, currentTime])

  return {
    state,
    settings: state.settings,
    tracks: state.tracks,
    clips: state.clips,
    selectedId,
    selectedClip,
    selectedTrack,
    currentTime,
    playing,
    totalDuration,
    activeClips,
    historyDepth: history.length,
    futureDepth: future.length,
    setSelectedId,
    setPlaying,
    setCurrentTime,
    seek,
    addFiles,
    addText,
    addCaption,
    addShape,
    addSticker,
    addUrlClip,
    updateClip,
    updateSelected,
    setTransform,
    setFilters,
    setAudio,
    setText,
    setShape,
    setSticker,
    setCaption,
    setAnim,
    setTransition,
    toggleEffect,
    setEffectIntensity,
    updateTrim,
    moveClip,
    splitAtPlayhead,
    duplicateClip,
    deleteClip,
    groupSelected,
    ungroup,
    toggleLock,
    toggleHide,
    addTrack,
    removeTrack,
    toggleTrackLock,
    toggleTrackHide,
    reorderTrack,
    updateSettings,
    setAspect,
    undo,
    redo,
    loadState: (s: EditorState) => setState(s),
    serialize: () => state,
  }
}

// ── Pure helpers ──────────────────────────────────────────────────────────────
function sourceDur(c: Clip) {
  return c.kind === 'audio' || c.kind === 'video' ? c.out - c.in + (c.duration - (c.out - c.in)) : c.duration
}

function isMediaLike(c: Clip) {
  return c.kind === 'video' || c.kind === 'audio' || c.kind === 'image' || c.kind === 'gif' || c.kind === 'svg'
}

function canHold(trackType: TrackType, clipKind: Clip['kind']) {
  if (trackType === 'audio') return clipKind === 'audio'
  if (trackType === 'text') return clipKind === 'text' || clipKind === 'caption'
  if (trackType === 'elements') return clipKind === 'shape' || clipKind === 'sticker'
  return clipKind === 'video' || clipKind === 'image' || clipKind === 'gif' || clipKind === 'svg'
}

function trackName(type: TrackType) {
  switch (type) {
    case 'video':
      return 'Video'
    case 'audio':
      return 'Audio'
    case 'text':
      return 'Text'
    case 'elements':
      return 'Elements'
  }
}

function shiftFollowing(state: EditorState, trackId: string, clipId: string, delta: number) {
  if (delta === 0) return
  const sorted = state.clips
    .filter((c) => c.trackId === trackId && c.id !== clipId && c.start >= 0)
    .sort((a, b) => a.start - b.start)
  for (const c of sorted) {
    if (c.start > -1) c.start = Math.max(0, c.start + delta)
  }
}

function totalDurationOf(state: EditorState) {
  return state.clips.reduce((m, c) => Math.max(m, c.start + c.duration), 0)
}

function visibleClipsAt(clips: Clip[], t: number): Clip[] {
  return clips.filter(
    (c) => !c.hidden && t >= c.start && t < c.start + c.duration + (c.transitionOut.duration || 0),
  )
}

function defaultEditorState(): EditorState {
  const videoTrack: Track = { id: 'track-video-default', type: 'video', name: 'Video', locked: false, hidden: false, height: 1 }
  const audioTrack: Track = { id: 'track-audio-default', type: 'audio', name: 'Audio', locked: false, hidden: false, height: 1 }
  return {
    settings: {
      name: 'Untitled Project',
      width: 1920,
      height: 1080,
      fps: 30,
      aspect: '16:9',
      background: { type: 'color', value: '#000000' },
      showGrid: false,
      showGuides: true,
      showSafeArea: false,
      snap: true,
      ripple: false,
    },
    tracks: [videoTrack, audioTrack],
    clips: [],
  }
}
