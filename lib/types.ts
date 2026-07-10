// ─────────────────────────────────────────────────────────────────────────────
// Clipline editor data model
// A project is a collection of tracks. Each track holds clips. Clips can be
// video, audio, image, gif, text, shape, sticker or caption overlays.
// ─────────────────────────────────────────────────────────────────────────────

export type TrackType = 'video' | 'audio' | 'text' | 'elements'

export type ClipKind =
  | 'video'
  | 'audio'
  | 'image'
  | 'gif'
  | 'svg'
  | 'text'
  | 'shape'
  | 'sticker'
  | 'caption'

export type AspectPreset =
  | '16:9'
  | '9:16'
  | '1:1'
  | '4:3'
  | '21:9'
  | '9:18'
  | '4:5'

export interface Transform {
  /** Position offset as a percentage of the canvas from the centre. */
  x: number
  y: number
  scale: number
  rotation: number
  opacity: number
  flipX: boolean
  flipY: boolean
  /** Corner radius for image/shape/video frames. */
  radius: number
}

export interface TextStyle {
  text: string
  fontSize: number
  fontFamily: string
  color: string
  fontWeight: number
  italic: boolean
  align: 'left' | 'center' | 'right'
  lineHeight: number
  letterSpacing: number
  uppercase: boolean
  gradient: { enabled: boolean; colors: string[]; angle: number }
  shadow: { enabled: boolean; color: string; blur: number; x: number; y: number }
  stroke: { enabled: boolean; color: string; width: number }
  background: { enabled: boolean; color: string; padding: number; radius: number }
}

export interface ShapeStyle {
  shape: 'rect' | 'ellipse' | 'triangle' | 'line' | 'star' | 'arrow' | 'heart' | 'diamond'
  fill: string
  strokeColor: string
  strokeWidth: number
  width: number
  height: number
}

export interface StickerStyle {
  emoji: string
  size: number
}

export interface AudioProps {
  volume: number
  fadeIn: number
  fadeOut: number
  muted: boolean
  /** Playback rate multiplier (0.25–4). */
  speed: number
  /** Reverse playback. */
  reversed: boolean
  /** Seconds of audio to loop the source across the clip. */
  loop: boolean
  equalizer: 'none' | 'bass' | 'treble' | 'vocal' | 'flat'
  bassBoost: number
}

export interface FilterState {
  brightness: number // 100 = neutral
  contrast: number
  saturation: number
  blur: number
  grayscale: number
  sepia: number
  hue: number // deg
  invert: number
  temperature: number // -100..100
  tint: number // -100..100
  exposure: number // -100..100
  vibrance: number
  highlights: number // -100..100
  shadows: number // -100..100
}

export type EffectId =
  | 'glow'
  | 'shadow'
  | 'vintage'
  | 'vhs'
  | 'rgbSplit'
  | 'filmGrain'
  | 'pixelate'
  | 'mosaic'
  | 'motionBlur'
  | 'sharpen'
  | 'cartoon'
  | 'sketch'
  | 'neon'
  | 'glitch'
  | 'colorSplash'
  | 'vignette'

export interface EffectInstance {
  id: EffectId
  enabled: boolean
  /** 0..100 intensity. */
  intensity: number
  /** Optional effect-specific param. */
  param?: number
  /** Color argument for color-splash / neon. */
  color?: string
}

export type AnimPreset =
  | 'none'
  | 'fadeIn'
  | 'fadeOut'
  | 'zoomIn'
  | 'zoomOut'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'slideDown'
  | 'pop'
  | 'rotate'
  | 'flip'
  | 'scale'
  | 'pulse'
  | 'wiggle'
  | 'blurIn'
  | 'typewriter'
  | 'bounce'

export interface Keyframe {
  id: string
  /** Seconds relative to the clip start. */
  time: number
  x?: number
  y?: number
  scale?: number
  rotation?: number
  opacity?: number
}

export interface Transition {
  type:
    | 'none'
    | 'fade'
    | 'dissolve'
    | 'zoom'
    | 'slide'
    | 'wipe'
    | 'push'
    | 'spin'
    | 'circle'
    | 'flip'
    | 'blur'
    | 'flash'
    | 'glitch'
    | 'ripple'
    | 'morph'
  /** Duration of the transition in seconds. */
  duration: number
}

export interface CaptionStyle {
  text: string
  fontSize: number
  color: string
  background: string
  position: 'bottom' | 'top' | 'middle'
  karaoke: boolean
  animation: 'none' | 'pop' | 'slide' | 'fade'
}

export interface Clip {
  id: string
  trackId: string
  kind: ClipKind
  name: string
  url?: string
  /** Native source dimensions for media clips. */
  sourceWidth: number
  sourceHeight: number
  /** Trim in/out within the source media (seconds). */
  in: number
  out: number
  /** Timeline placement (seconds). */
  start: number
  duration: number
  transform: Transform
  filters: FilterState
  effects: EffectInstance[]
  audio: AudioProps
  text?: TextStyle
  shape?: ShapeStyle
  sticker?: StickerStyle
  caption?: CaptionStyle
  animIn: AnimPreset
  animOut: AnimPreset
  animDuration: number
  keyframes: Keyframe[]
  transitionIn: Transition
  transitionOut: Transition
  /** Group id for grouped clips that move together. */
  groupId?: string
  /** Freeze-frame: hold a single source frame for the whole clip. */
  freezeAt?: number
  locked: boolean
  hidden: boolean
}

export interface Track {
  id: string
  type: TrackType
  name: string
  locked: boolean
  hidden: boolean
  /** Visual height multiplier for the row. */
  height: number
}

export interface ProjectSettings {
  name: string
  width: number
  height: number
  fps: number
  aspect: AspectPreset
  background: { type: 'color' | 'gradient' | 'image'; value: string; value2?: string; angle?: number }
  showGrid: boolean
  showGuides: boolean
  showSafeArea: boolean
  snap: boolean
  /** Ripple editing — shifting a clip ripples subsequent clips. */
  ripple: boolean
}

export interface ExportSettings {
  format: 'mp4' | 'webm' | 'mov' | 'gif'
  resolution: '720p' | '1080p' | '2K' | '4K'
  fps: number
  bitrate: number
  watermark: string | null
  quality: 'draft' | 'standard' | 'high'
}

export interface EditorState {
  settings: ProjectSettings
  tracks: Track[]
  clips: Clip[]
}

export const defaultFilters = (): FilterState => ({
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  grayscale: 0,
  sepia: 0,
  hue: 0,
  invert: 0,
  temperature: 0,
  tint: 0,
  exposure: 0,
  vibrance: 0,
  highlights: 0,
  shadows: 0,
})

export const defaultTransform = (): Transform => ({
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 100,
  flipX: false,
  flipY: false,
  radius: 0,
})

export const defaultAudio = (): AudioProps => ({
  volume: 100,
  fadeIn: 0,
  fadeOut: 0,
  muted: false,
  speed: 1,
  reversed: false,
  loop: false,
  equalizer: 'none',
  bassBoost: 0,
})

export const defaultText = (): TextStyle => ({
  text: 'Your text here',
  fontSize: 64,
  fontFamily: 'Inter',
  color: '#ffffff',
  fontWeight: 700,
  italic: false,
  align: 'center',
  lineHeight: 1.2,
  letterSpacing: 0,
  uppercase: false,
  gradient: { enabled: false, colors: ['#ff6b6b', '#ffd93d'], angle: 90 },
  shadow: { enabled: true, color: '#000000', blur: 8, x: 0, y: 4 },
  stroke: { enabled: false, color: '#000000', width: 2 },
  background: { enabled: false, color: '#000000', padding: 12, radius: 8 },
})

export const defaultShape = (): ShapeStyle => ({
  shape: 'rect',
  fill: '#6366f1',
  strokeColor: '#ffffff',
  strokeWidth: 0,
  width: 40,
  height: 40,
})

export const defaultSticker = (): StickerStyle => ({
  emoji: '⭐',
  size: 120,
})

export const defaultCaption = (): CaptionStyle => ({
  text: '',
  fontSize: 40,
  color: '#ffffff',
  background: '#000000',
  position: 'bottom',
  karaoke: false,
  animation: 'fade',
})

export const clipDuration = (c: Clip) => Math.max(0, c.duration)

export const isMediaClip = (c: Clip) =>
  c.kind === 'video' || c.kind === 'audio' || c.kind === 'image' || c.kind === 'gif' || c.kind === 'svg'

export const isOverlayClip = (c: Clip) =>
  c.kind === 'text' || c.kind === 'shape' || c.kind === 'sticker' || c.kind === 'caption'
