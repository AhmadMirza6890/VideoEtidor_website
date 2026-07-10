'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Type,
  Shapes,
  Smile,
  Wand2,
  Music2,
  Captions,
  SlidersHorizontal,
  Sparkles,
  Feather,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  Crop,
  Gauge,
  Timer,
  Image as ImageIcon,
  Palette,
  Video,
} from 'lucide-react'
import type { EditorState } from '@/lib/types'
import { defaultText } from '@/lib/types'
import {
  ANIM_PRESETS,
  EFFECTS,
  FILTER_PRESETS,
  GOOGLE_FONTS,
  SHAPES,
  STICKERS,
  TRANSITION_TYPES,
  SOCIAL_PRESETS,
  ASPECT_PRESETS,
} from '@/lib/editor-constants'
import { cn } from '@/lib/utils'

type Editor = ReturnType<typeof import('@/lib/use-video-editor').useVideoEditor>

export function Inspector({ editor }: { editor: Editor }) {
  const clip = editor.selectedClip
  const [tab, setTab] = useState<'clip' | 'canvas'>('clip')

  return (
    <motion.aside
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="flex h-full w-72 shrink-0 flex-col border-l border-border bg-sidebar"
    >
      <div className="flex gap-1 border-b border-border px-3 py-2">
        <TabButton active={tab === 'clip'} onClick={() => setTab('clip')}>
          Clip
        </TabButton>
        <TabButton active={tab === 'canvas'} onClick={() => setTab('canvas')}>
          Canvas
        </TabButton>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-3 py-3">
        {tab === 'canvas' ? (
          <CanvasPanel editor={editor} />
        ) : clip ? (
          <ClipPanel editor={editor} />
        ) : (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-xs text-muted-foreground">
            <Feather className="size-6" />
            <p>Select a clip on the timeline to edit its properties.</p>
          </div>
        )}
      </div>
    </motion.aside>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
        active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent',
      )}
    >
      {children}
    </button>
  )
}

// ── Canvas / project settings ─────────────────────────────────────────────────
function CanvasPanel({ editor }: { editor: Editor }) {
  const s = editor.settings
  return (
    <div className="space-y-4">
      <Section icon={<ImageIcon className="size-3.5" />} title="Canvas Size">
        <div className="grid grid-cols-4 gap-1">
          {Object.entries(ASPECT_PRESETS).map(([key, p]) => (
            <button
              key={key}
              onClick={() => editor.setAspect(key as keyof typeof ASPECT_PRESETS)}
              className={cn(
                'rounded border px-1 py-1.5 text-[10px] transition-colors',
                s.aspect === key ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent',
              )}
            >
              {key}
            </button>
          ))}
        </div>
        <Row label="Width"><Num value={s.width} onChange={(v) => editor.updateSettings((st) => (st.width = v))} /></Row>
        <Row label="Height"><Num value={s.height} onChange={(v) => editor.updateSettings((st) => (st.height = v))} /></Row>
        <Row label="FPS">
          <select
            value={s.fps}
            onChange={(e) => editor.updateSettings((st) => (st.fps = Number(e.target.value)))}
            className="rounded border border-border bg-background px-2 py-1 text-xs"
          >
            {[24, 25, 30, 50, 60].map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </Row>
      </Section>

      <Section icon={<Sparkles className="size-3.5" />} title="Social Presets">
        <div className="grid max-h-40 grid-cols-2 gap-1 overflow-y-auto">
          {SOCIAL_PRESETS.map((p) => (
            <button
              key={p.platform}
              onClick={() =>
                editor.updateSettings((st) => {
                  st.width = p.width
                  st.height = p.height
                  st.fps = p.fps
                  st.aspect = '16:9'
                })
              }
              className="rounded border border-border px-2 py-1.5 text-[10px] hover:bg-accent"
            >
              {p.label}
            </button>
          ))}
        </div>
      </Section>

      <Section icon={<Palette className="size-3.5" />} title="Background">
        <Segmented
          value={s.background.type}
          options={[
            { value: 'color', label: 'Color' },
            { value: 'gradient', label: 'Gradient' },
          ]}
          onChange={(v) =>
            editor.updateSettings((st) => {
              st.background.type = v as 'color' | 'gradient'
              if (v === 'gradient' && !st.background.value2) st.background.value2 = '#000000'
            })
          }
        />
        {s.background.type === 'gradient' && (
          <>
            <Row label="From"><Color value={s.background.value} onChange={(v) => editor.updateSettings((st) => (st.background.value = v))} /></Row>
            <Row label="To"><Color value={s.background.value2 ?? '#000'} onChange={(v) => editor.updateSettings((st) => (st.background.value2 = v))} /></Row>
            <Slider label="Angle" value={s.background.angle ?? 180} min={0} max={360} onChange={(v) => editor.updateSettings((st) => (st.background.angle = v))} />
          </>
        )}
        {s.background.type === 'color' && (
          <Row label="Color"><Color value={s.background.value} onChange={(v) => editor.updateSettings((st) => (st.background.value = v))} /></Row>
        )}
      </Section>

      <Section icon={<SlidersHorizontal className="size-3.5" />} title="Guides & Tools">
        <Toggle label="Snap to timeline" checked={s.snap} onChange={(v) => editor.updateSettings((st) => (st.snap = v))} />
        <Toggle label="Ripple editing" checked={s.ripple} onChange={(v) => editor.updateSettings((st) => (st.ripple = v))} />
        <Toggle label="Show grid" checked={s.showGrid} onChange={(v) => editor.updateSettings((st) => (st.showGrid = v))} />
        <Toggle label="Show guides" checked={s.showGuides} onChange={(v) => editor.updateSettings((st) => (st.showGuides = v))} />
        <Toggle label="Safe area" checked={s.showSafeArea} onChange={(v) => editor.updateSettings((st) => (st.showSafeArea = v))} />
      </Section>
    </div>
  )
}

// ── Clip properties ────────────────────────────────────────────────────────────
function ClipPanel({ editor }: { editor: Editor }) {
  const clip = editor.selectedClip!
  const kind = clip.kind

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-md bg-muted/40 px-2 py-1.5 text-xs">
        <ClipIcon kind={kind} />
        <span className="font-medium">{clip.name}</span>
        <span className="ml-auto text-muted-foreground">{kind}</span>
      </div>

      {/* Transform */}
      <Section icon={<Move className="size-3.5" />} title="Transform">
        <Slider label="X" value={clip.transform.x} min={-100} max={100} unit="%" onChange={(v) => editor.setTransform({ x: v })} />
        <Slider label="Y" value={clip.transform.y} min={-100} max={100} unit="%" onChange={(v) => editor.setTransform({ y: v })} />
        <Slider label="Scale" value={clip.transform.scale} min={0.1} max={4} step={0.01} onChange={(v) => editor.setTransform({ scale: v })} />
        <Slider label="Rotation" value={clip.transform.rotation} min={-180} max={180} unit="°" onChange={(v) => editor.setTransform({ rotation: v })} />
        <Slider label="Opacity" value={clip.transform.opacity} min={0} max={100} unit="%" onChange={(v) => editor.setTransform({ opacity: v })} />
        <Slider label="Radius" value={clip.transform.radius} min={0} max={200} unit="px" onChange={(v) => editor.setTransform({ radius: v })} />
        <div className="flex gap-2">
          <IconBtn label="Flip H" active={clip.transform.flipX} onClick={() => editor.setTransform({ flipX: !clip.transform.flipX })}>
            <FlipHorizontal2 className="size-4" />
          </IconBtn>
          <IconBtn label="Flip V" active={clip.transform.flipY} onClick={() => editor.setTransform({ flipY: !clip.transform.flipY })}>
            <FlipVertical2 className="size-4" />
          </IconBtn>
          <IconBtn label="Rotate 90" onClick={() => editor.setTransform({ rotation: clip.transform.rotation + 90 })}>
            <RotateCw className="size-4" />
          </IconBtn>
        </div>
      </Section>

      {/* Video-specific */}
      {(kind === 'video' || kind === 'image' || kind === 'gif' || kind === 'svg') && (
        <Section icon={<Gauge className="size-3.5" />} title="Video">
          <Slider label="Speed" value={clip.audio.speed} min={0.25} max={4} step={0.05} suffix="x" onChange={(v) => editor.setAudio({ speed: v })} />
          <Toggle label="Reverse" checked={clip.audio.reversed} onChange={(v) => editor.setAudio({ reversed: v })} />
          <Toggle label="Loop" checked={clip.audio.loop} onChange={(v) => editor.setAudio({ loop: v })} />
          <Row label="Equalizer">
            <select
              value={clip.audio.equalizer}
              onChange={(e) => editor.setAudio({ equalizer: e.target.value as any })}
              className="rounded border border-border bg-background px-2 py-1 text-xs"
            >
              {['none', 'bass', 'treble', 'vocal', 'flat'].map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </Row>
          {clip.freezeAt !== undefined && (
            <button onClick={() => editor.updateSelected((c) => (c.freezeAt = undefined))} className="w-full rounded border border-border py-1 text-xs hover:bg-accent">
              Remove Freeze Frame
            </button>
          )}
        </Section>
      )}

      {/* Audio-specific */}
      {kind === 'audio' && (
        <Section icon={<Music2 className="size-3.5" />} title="Audio">
          <Slider label="Volume" value={clip.audio.volume} min={0} max={100} unit="%" onChange={(v) => editor.setAudio({ volume: v })} />
          <Slider label="Fade In" value={clip.audio.fadeIn} min={0} max={10} unit="s" onChange={(v) => editor.setAudio({ fadeIn: v })} />
          <Slider label="Fade Out" value={clip.audio.fadeOut} min={0} max={10} unit="s" onChange={(v) => editor.setAudio({ fadeOut: v })} />
          <Slider label="Bass Boost" value={clip.audio.bassBoost} min={0} max={100} onChange={(v) => editor.setAudio({ bassBoost: v })} />
          <Toggle label="Muted" checked={clip.audio.muted} onChange={(v) => editor.setAudio({ muted: v })} />
          <Toggle label="Normalize" checked={false} onChange={() => {}} />
        </Section>
      )}

      {/* Text-specific */}
      {kind === 'text' && clip.text && (
        <Section icon={<Type className="size-3.5" />} title="Text">
          <textarea
            value={clip.text.text}
            onChange={(e) => editor.setText({ text: e.target.value })}
            className="w-full rounded border border-border bg-background px-2 py-1 text-xs outline-none focus:border-primary"
            rows={2}
          />
          <Row label="Font">
            <select
              value={clip.text.fontFamily}
              onChange={(e) => editor.setText({ fontFamily: e.target.value })}
              className="rounded border border-border bg-background px-2 py-1 text-xs"
            >
              {GOOGLE_FONTS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </Row>
          <Slider label="Size" value={clip.text.fontSize} min={8} max={300} unit="px" onChange={(v) => editor.setText({ fontSize: v })} />
          <Row label="Color"><Color value={clip.text.color} onChange={(v) => editor.setText({ color: v })} /></Row>
          <Slider label="Weight" value={clip.text.fontWeight} min={100} max={900} step={100} onChange={(v) => editor.setText({ fontWeight: v })} />
          <Toggle label="Italic" checked={clip.text.italic} onChange={(v) => editor.setText({ italic: v })} />
          <Toggle label="Uppercase" checked={clip.text.uppercase} onChange={(v) => editor.setText({ uppercase: v })} />
          <Slider label="Letter spacing" value={clip.text.letterSpacing} min={-10} max={40} unit="px" onChange={(v) => editor.setText({ letterSpacing: v })} />
          <Slider label="Line height" value={clip.text.lineHeight} min={0.8} max={3} step={0.05} onChange={(v) => editor.setText({ lineHeight: v })} />
          <Segmented
            value={clip.text.align}
            options={[
              { value: 'left', label: 'L' },
              { value: 'center', label: 'C' },
              { value: 'right', label: 'R' },
            ]}
            onChange={(v) => editor.setText({ align: v as any })}
          />
          <Toggle label="Gradient text" checked={clip.text.gradient.enabled} onChange={(v) => editor.setText({ gradient: { ...clip.text!.gradient, enabled: v } })} />
          {clip.text.gradient.enabled && (
            <>
              <Row label="C1"><Color value={clip.text.gradient.colors[0]} onChange={(v) => editor.setText({ gradient: { ...clip.text!.gradient, colors: [v, clip.text!.gradient.colors[1]] } })} /></Row>
              <Row label="C2"><Color value={clip.text.gradient.colors[1]} onChange={(v) => editor.setText({ gradient: { ...clip.text!.gradient, colors: [clip.text!.gradient.colors[0], v] } })} /></Row>
            </>
          )}
          <Toggle label="Outline" checked={clip.text.stroke.enabled} onChange={(v) => editor.setText({ stroke: { ...clip.text!.stroke, enabled: v } })} />
          {clip.text.stroke.enabled && <Row label="Stroke"><Color value={clip.text.stroke.color} onChange={(v) => editor.setText({ stroke: { ...clip.text!.stroke, color: v } })} /></Row>}
          <Toggle label="Shadow" checked={clip.text.shadow.enabled} onChange={(v) => editor.setText({ shadow: { ...clip.text!.shadow, enabled: v } })} />
          <Toggle label="Background" checked={clip.text.background.enabled} onChange={(v) => editor.setText({ background: { ...clip.text!.background, enabled: v } })} />
        </Section>
      )}

      {/* Shape-specific */}
      {kind === 'shape' && clip.shape && (
        <Section icon={<Shapes className="size-3.5" />} title="Shape">
          <div className="grid grid-cols-4 gap-1">
            {SHAPES.map((sh) => (
              <button
                key={sh}
                onClick={() => editor.setShape({ shape: sh })}
                className={cn('rounded border capitalize px-1 py-1 text-[10px]', clip.shape!.shape === sh ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent')}
              >
                {sh}
              </button>
            ))}
          </div>
          <Row label="Fill"><Color value={clip.shape.fill} onChange={(v) => editor.setShape({ fill: v })} /></Row>
          <Row label="Stroke"><Color value={clip.shape.strokeColor} onChange={(v) => editor.setShape({ strokeColor: v })} /></Row>
          <Slider label="Stroke W" value={clip.shape.strokeWidth} min={0} max={20} unit="px" onChange={(v) => editor.setShape({ strokeWidth: v })} />
          <Slider label="Width" value={clip.shape.width} min={5} max={100} unit="%" onChange={(v) => editor.setShape({ width: v })} />
          <Slider label="Height" value={clip.shape.height} min={5} max={100} unit="%" onChange={(v) => editor.setShape({ height: v })} />
        </Section>
      )}

      {/* Sticker-specific */}
      {kind === 'sticker' && clip.sticker && (
        <Section icon={<Smile className="size-3.5" />} title="Sticker">
          <div className="grid max-h-40 grid-cols-6 gap-1 overflow-y-auto">
            {STICKERS.map((e) => (
              <button key={e} onClick={() => editor.setSticker({ emoji: e })} className="rounded border border-border py-1 text-lg hover:bg-accent">
                {e}
              </button>
            ))}
          </div>
          <Slider label="Size" value={clip.sticker.size} min={20} max={400} unit="px" onChange={(v) => editor.setSticker({ size: v })} />
        </Section>
      )}

      {/* Caption-specific */}
      {kind === 'caption' && clip.caption && (
        <Section icon={<Captions className="size-3.5" />} title="Caption">
          <textarea
            value={clip.caption.text}
            onChange={(e) => editor.setCaption({ text: e.target.value })}
            className="w-full rounded border border-border bg-background px-2 py-1 text-xs outline-none focus:border-primary"
            rows={2}
          />
          <Slider label="Size" value={clip.caption.fontSize} min={12} max={120} unit="px" onChange={(v) => editor.setCaption({ fontSize: v })} />
          <Row label="Text"><Color value={clip.caption.color} onChange={(v) => editor.setCaption({ color: v })} /></Row>
          <Row label="BG"><Color value={clip.caption.background} onChange={(v) => editor.setCaption({ background: v })} /></Row>
          <Segmented
            value={clip.caption.position}
            options={[
              { value: 'top', label: 'Top' },
              { value: 'middle', label: 'Mid' },
              { value: 'bottom', label: 'Bot' },
            ]}
            onChange={(v) => editor.setCaption({ position: v as any })}
          />
          <Toggle label="Karaoke" checked={clip.caption.karaoke} onChange={(v) => editor.setCaption({ karaoke: v })} />
        </Section>
      )}

      {/* Animation */}
      <Section icon={<Wand2 className="size-3.5" />} title="Animation">
        <Row label="In">
          <select value={clip.animIn} onChange={(e) => editor.setAnim(e.target.value as any, clip.animOut, clip.animDuration)} className="rounded border border-border bg-background px-1 py-1 text-xs">
            {ANIM_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </Row>
        <Row label="Out">
          <select value={clip.animOut} onChange={(e) => editor.setAnim(clip.animIn, e.target.value as any, clip.animDuration)} className="rounded border border-border bg-background px-1 py-1 text-xs">
            {ANIM_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </Row>
        <Slider label="Duration" value={clip.animDuration} min={0.1} max={3} step={0.1} unit="s" onChange={(v) => editor.setAnim(clip.animIn, clip.animOut, v)} />
        <button onClick={() => addKeyframe(editor)} className="w-full rounded border border-border py-1 text-xs hover:bg-accent">
          + Keyframe at playhead
        </button>
        {clip.keyframes.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {clip.keyframes.map((k) => (
              <span key={k.id} className="rounded bg-muted px-1.5 py-0.5 text-[10px]">{k.time.toFixed(1)}s</span>
            ))}
          </div>
        )}
      </Section>

      {/* Transitions */}
      <Section icon={<Timer className="size-3.5" />} title="Transitions">
        <Row label="In">
          <select value={clip.transitionIn.type} onChange={(e) => editor.setTransition('in', { type: e.target.value as any, duration: clip.transitionIn.duration || 0.5 })} className="rounded border border-border bg-background px-1 py-1 text-xs">
            {TRANSITION_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </Row>
        {clip.transitionIn.type !== 'none' && (
          <Slider label="In dur" value={clip.transitionIn.duration} min={0.2} max={2} step={0.1} unit="s" onChange={(v) => editor.setTransition('in', { type: clip.transitionIn.type, duration: v })} />
        )}
        <Row label="Out">
          <select value={clip.transitionOut.type} onChange={(e) => editor.setTransition('out', { type: e.target.value as any, duration: clip.transitionOut.duration || 0.5 })} className="rounded border border-border bg-background px-1 py-1 text-xs">
            {TRANSITION_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </Row>
      </Section>

      {/* Filters */}
      <Section icon={<SlidersHorizontal className="size-3.5" />} title="Filters">
        <div className="mb-2 flex flex-wrap gap-1">
          {FILTER_PRESETS.map((f) => (
            <button key={f.id} onClick={() => editor.setFilters(f.apply as any)} className="rounded bg-muted px-2 py-0.5 text-[10px] hover:bg-accent">
              {f.label}
            </button>
          ))}
        </div>
        <Slider label="Brightness" value={clip.filters.brightness} min={0} max={200} unit="%" onChange={(v) => editor.setFilters({ brightness: v })} />
        <Slider label="Contrast" value={clip.filters.contrast} min={0} max={200} unit="%" onChange={(v) => editor.setFilters({ contrast: v })} />
        <Slider label="Saturation" value={clip.filters.saturation} min={0} max={200} unit="%" onChange={(v) => editor.setFilters({ saturation: v })} />
        <Slider label="Temperature" value={clip.filters.temperature} min={-100} max={100} onChange={(v) => editor.setFilters({ temperature: v })} />
        <Slider label="Tint" value={clip.filters.tint} min={-100} max={100} onChange={(v) => editor.setFilters({ tint: v })} />
        <Slider label="Exposure" value={clip.filters.exposure} min={-100} max={100} onChange={(v) => editor.setFilters({ exposure: v })} />
        <Slider label="Hue" value={clip.filters.hue} min={0} max={360} unit="°" onChange={(v) => editor.setFilters({ hue: v })} />
        <Slider label="Blur" value={clip.filters.blur} min={0} max={20} unit="px" onChange={(v) => editor.setFilters({ blur: v })} />
        <Slider label="Grayscale" value={clip.filters.grayscale} min={0} max={100} unit="%" onChange={(v) => editor.setFilters({ grayscale: v })} />
        <Slider label="Sepia" value={clip.filters.sepia} min={0} max={100} unit="%" onChange={(v) => editor.setFilters({ sepia: v })} />
      </Section>

      {/* Effects */}
      <Section icon={<Sparkles className="size-3.5" />} title="Effects">
        <div className="grid grid-cols-2 gap-1">
          {EFFECTS.map((e) => {
            const active = clip.effects.find((x) => x.id === e.id)?.enabled
            return (
              <button
                key={e.id}
                onClick={() => editor.toggleEffect(e.id)}
                className={cn('rounded border px-2 py-1 text-[11px] capitalize transition-colors', active ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent')}
              >
                {e.label}
              </button>
            )
          })}
        </div>
        {clip.effects.filter((e) => e.enabled).map((e) => (
          <Slider
            key={e.id}
            label={EFFECTS.find((x) => x.id === e.id)?.label ?? e.id}
            value={e.intensity}
            min={0}
            max={100}
            onChange={(v) => editor.setEffectIntensity(e.id, v)}
          />
        ))}
      </Section>
    </div>
  )
}

function addKeyframe(editor: Editor) {
  const clip = editor.selectedClip
  if (!clip) return
  const local = Math.max(0, editor.currentTime - clip.start)
  editor.updateSelected((c) => {
    c.keyframes.push({
      id: `kf_${Date.now()}`,
      time: local,
      x: c.transform.x,
      y: c.transform.y,
      scale: c.transform.scale,
      rotation: c.transform.rotation,
      opacity: c.transform.opacity,
    })
  })
}

// ── Small UI primitives ────────────────────────────────────────────────────────
function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card/40 p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
        {icon}
        {title}
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1">{children}</div>
    </div>
  )
}

function Slider({ label, value, min, max, step = 1, unit = '', suffix = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; suffix?: string; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono text-foreground">{value.toFixed(step < 1 ? 2 : 0)}{unit}{suffix}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
    </div>
  )
}

function Color({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="color"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-6 w-10 cursor-pointer rounded border border-border bg-background"
    />
  )
}

function Num({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-20 rounded border border-border bg-background px-2 py-1 text-right text-xs"
    />
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <button
        onClick={() => onChange(!checked)}
        className={cn('relative h-5 w-9 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-muted')}
      >
        <span className={cn('absolute top-0.5 size-4 rounded-full bg-white transition-transform', checked ? 'translate-x-4' : 'translate-x-0.5')} />
      </button>
    </label>
  )
}

function Segmented({ value, options, onChange }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn('flex-1 rounded border px-2 py-1 text-[11px] transition-colors', value === o.value ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:bg-accent')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function IconBtn({ children, onClick, active, label }: { children: React.ReactNode; onClick: () => void; active?: boolean; label: string }) {
  return (
    <button title={label} onClick={onClick} className={cn('flex size-9 items-center justify-center rounded-md border transition-colors', active ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-accent')}>
      {children}
    </button>
  )
}

function ClipIcon({ kind }: { kind: string }) {
  const map: Record<string, React.ReactNode> = {
    video: <Video className="size-4" />,
    audio: <Music2 className="size-4" />,
    image: <ImageIcon className="size-4" />,
    gif: <ImageIcon className="size-4" />,
    svg: <ImageIcon className="size-4" />,
    text: <Type className="size-4" />,
    shape: <Shapes className="size-4" />,
    sticker: <Smile className="size-4" />,
    caption: <Captions className="size-4" />,
  }
  return map[kind] ?? <Feather className="size-4" />
}

function Move({ className }: { className?: string }) {
  return <SlidersHorizontal className={className} />
}
