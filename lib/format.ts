/** Format seconds as mm:ss.cs (centiseconds) for editor timecodes. */
export function formatTimecode(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) seconds = 0
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  const cs = Math.floor((seconds * 100) % 100)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}

/** Short duration label like 1:04 or 0:09 */
export function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) seconds = 0
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${String(secs).padStart(2, '0')}`
}

const CLIP_COLORS = [
  'oklch(0.79 0.15 66)',
  'oklch(0.65 0.16 200)',
  'oklch(0.68 0.17 145)',
  'oklch(0.66 0.2 15)',
  'oklch(0.7 0.15 300)',
  'oklch(0.72 0.15 100)',
]

export function pickClipColor(index: number): string {
  return CLIP_COLORS[index % CLIP_COLORS.length]
}
