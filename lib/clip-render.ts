import type { Clip, FilterState, Transform } from './types'

export function cssFilterString(f: FilterState): string {
  const parts: string[] = []
  parts.push(`brightness(${f.brightness}%)`)
  parts.push(`contrast(${f.contrast}%)`)
  parts.push(`saturate(${f.saturation}%)`)
  if (f.grayscale) parts.push(`grayscale(${f.grayscale}%)`)
  if (f.sepia) parts.push(`sepia(${f.sepia}%)`)
  if (f.hue) parts.push(`hue-rotate(${f.hue}deg)`)
  if (f.invert) parts.push(`invert(${f.invert}%)`)
  if (f.blur) parts.push(`blur(${f.blur}px)`)
  // Temperature / tint approximated with additional sepia+hue.
  if (f.temperature !== 0) {
    const warm = f.temperature > 0
    parts.push(`sepia(${Math.abs(f.temperature) * 0.4}%)`)
    if (warm) parts.push(`hue-rotate(-${Math.abs(f.temperature) * 0.3}deg)`)
    else parts.push(`hue-rotate(${Math.abs(f.temperature) * 0.3}deg)`)
  }
  return parts.join(' ')
}

export interface ResolvedTransform extends Transform {
  scaleX: number
  scaleY: number
}

/** Compute the effective transform for a clip at a given local time (seconds). */
export function resolveTransform(clip: Clip, localTime: number): ResolvedTransform {
  const t = clip.transform
  let scale = t.scale
  let x = t.x
  let y = t.y
  let rotation = t.rotation
  let opacity = t.opacity / 100

  // Keyframes interpolation.
  if (clip.keyframes.length > 1) {
    const sorted = [...clip.keyframes].sort((a, b) => a.time - b.time)
    const dur = clip.duration
    let k0 = sorted[0]
    let k1 = sorted[sorted.length - 1]
    for (let i = 0; i < sorted.length - 1; i++) {
      if (localTime >= sorted[i].time && localTime <= sorted[i + 1].time) {
        k0 = sorted[i]
        k1 = sorted[i + 1]
        break
      }
    }
    const span = k1.time - k0.time || 1
    const p = Math.max(0, Math.min(1, (localTime - k0.time) / span))
    const lerp = (a?: number, b?: number, def = 0) => (a ?? def) + ((b ?? def) - (a ?? def)) * p
    x = lerp(k0.x, k1.x, x)
    y = lerp(k0.y, k1.y, y)
    scale = lerp(k0.scale, k1.scale, scale)
    rotation = lerp(k0.rotation, k1.rotation, rotation)
    opacity = lerp(k0.opacity, k1.opacity, opacity)
  }

  // Entrance / exit animation presets.
  const dur = clip.animDuration || 0.5
  if (clip.animIn !== 'none' && localTime < dur) {
    applyAnim(clip.animIn, localTime / dur, (m) => {
      scale *= m.scale
      x += m.x
      y += m.y
      rotation += m.rotation
      opacity *= m.opacity
    })
  }
  const outStart = clip.duration - dur
  if (clip.animOut !== 'none' && localTime > outStart && dur > 0) {
    applyAnim(clip.animOut, 1 - (localTime - outStart) / dur, (m) => {
      scale *= m.scale
      x += m.x
      y += m.y
      rotation += m.rotation
      opacity *= m.opacity
    })
  }

  return {
    ...t,
    x,
    y,
    scale,
    rotation,
    opacity: Math.max(0, Math.min(1, opacity)) * 100,
    scaleX: t.flipX ? -1 : 1,
    scaleY: t.flipY ? -1 : 1,
  }
}

type AnimMod = (m: { scale: number; x: number; y: number; rotation: number; opacity: number }) => void

function applyAnim(
  preset: string,
  p: number,
  mod: AnimMod,
) {
  // clamp p to 0..1, ease
  const e = easeOut(p)
  switch (preset) {
    case 'fadeIn':
      mod({ scale: 1, x: 0, y: 0, rotation: 0, opacity: e })
      break
    case 'fadeOut':
      mod({ scale: 1, x: 0, y: 0, rotation: 0, opacity: 1 - p })
      break
    case 'zoomIn':
      mod({ scale: 0.4 + 0.6 * e, x: 0, y: 0, rotation: 0, opacity: Math.min(1, e * 2) })
      break
    case 'zoomOut':
      mod({ scale: 1 - 0.6 * p, x: 0, y: 0, rotation: 0, opacity: 1 - p })
      break
    case 'slideLeft':
      mod({ scale: 1, x: (1 - e) * 50, y: 0, rotation: 0, opacity: 1 })
      break
    case 'slideRight':
      mod({ scale: 1, x: -(1 - e) * 50, y: 0, rotation: 0, opacity: 1 })
      break
    case 'slideUp':
      mod({ scale: 1, x: 0, y: (1 - e) * 50, rotation: 0, opacity: 1 })
      break
    case 'slideDown':
      mod({ scale: 1, x: 0, y: -(1 - e) * 50, rotation: 0, opacity: 1 })
      break
    case 'pop':
      mod({ scale: 0.6 + 0.4 * e, x: 0, y: 0, rotation: 0, opacity: Math.min(1, e * 2) })
      break
    case 'rotate':
      mod({ scale: 1, x: 0, y: 0, rotation: (1 - e) * 90, opacity: Math.min(1, e * 2) })
      break
    case 'flip':
      mod({ scale: p < 0.5 ? 1 - p : p, x: 0, y: 0, rotation: 0, opacity: 1 })
      break
    case 'scale':
      mod({ scale: 0.8 + 0.2 * Math.sin(p * Math.PI), x: 0, y: 0, rotation: 0, opacity: 1 })
      break
    case 'pulse':
      mod({ scale: 1 + 0.15 * Math.sin(p * Math.PI * 2), x: 0, y: 0, rotation: 0, opacity: 1 })
      break
    case 'wiggle':
      mod({ scale: 1, x: 0, y: 0, rotation: Math.sin(p * Math.PI * 6) * 8, opacity: 1 })
      break
    case 'blurIn':
      mod({ scale: 1, x: 0, y: 0, rotation: 0, opacity: Math.min(1, e * 2) })
      break
    case 'bounce':
      mod({ scale: 1, x: 0, y: -(1 - e) * 30 * Math.sin(e * Math.PI), rotation: 0, opacity: Math.min(1, e * 2) })
      break
    default:
      mod({ scale: 1, x: 0, y: 0, rotation: 0, opacity: 1 })
  }
}

function easeOut(p: number) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3)
}

export function transformToCss(t: ResolvedTransform): React.CSSProperties {
  return {
    transform: `translate(-50%, -50%) translate(${t.x}%, ${t.y}%) rotate(${t.rotation}deg) scale(${t.scale * t.scaleX}, ${t.scale * t.scaleY})`,
    opacity: t.opacity / 100,
  }
}

export function clipFilterList(clip: Clip): { id: string; intensity: number }[] {
  return clip.effects.filter((e) => e.enabled).map((e) => ({ id: e.id, intensity: e.intensity }))
}
