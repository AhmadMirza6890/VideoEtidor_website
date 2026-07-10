import type {
  AnimPreset,
  AspectPreset,
  EffectId,
  Transition,
} from './types'

export const ASPECT_PRESETS: Record<
  AspectPreset,
  { label: string; width: number; height: number }
> = {
  '16:9': { label: 'Landscape 16:9', width: 1920, height: 1080 },
  '9:16': { label: 'Vertical 9:16', width: 1080, height: 1920 },
  '1:1': { label: 'Square 1:1', width: 1080, height: 1080 },
  '4:3': { label: 'Classic 4:3', width: 1440, height: 1080 },
  '21:9': { label: 'Cinema 21:9', width: 2560, height: 1080 },
  '9:18': { label: 'Tall 9:18', width: 1080, height: 2160 },
  '4:5': { label: 'Portrait 4:5', width: 1080, height: 1350 },
}

export const RESOLUTIONS = {
  '720p': { w: 1280, h: 720, label: '720p HD' },
  '1080p': { w: 1920, h: 1080, label: '1080p Full HD' },
  '2K': { w: 2560, h: 1440, label: '2K QHD' },
  '4K': { w: 3840, h: 2160, label: '4K UHD' },
} as const

export const SOCIAL_PRESETS: {
  platform: string
  label: string
  width: number
  height: number
  fps: number
}[] = [
  { platform: 'youtube', label: 'YouTube', width: 1920, height: 1080, fps: 30 },
  { platform: 'tiktok', label: 'TikTok', width: 1080, height: 1920, fps: 30 },
  { platform: 'instagram-reel', label: 'Instagram Reel', width: 1080, height: 1920, fps: 30 },
  { platform: 'instagram-story', label: 'Instagram Story', width: 1080, height: 1920, fps: 30 },
  { platform: 'facebook-video', label: 'Facebook Video', width: 1280, height: 720, fps: 30 },
  { platform: 'facebook-story', label: 'Facebook Story', width: 1080, height: 1920, fps: 30 },
  { platform: 'snapchat', label: 'Snapchat', width: 1080, height: 1920, fps: 30 },
  { platform: 'linkedin', label: 'LinkedIn', width: 1920, height: 1080, fps: 30 },
  { platform: 'pinterest', label: 'Pinterest', width: 1000, height: 1500, fps: 30 },
  { platform: 'x', label: 'X (Twitter)', width: 1280, height: 720, fps: 30 },
]

export const GOOGLE_FONTS = [
  'Inter',
  'Roboto',
  'Open Sans',
  'Montserrat',
  'Poppins',
  'Lato',
  'Oswald',
  'Raleway',
  'Playfair Display',
  'Bebas Neue',
  'Anton',
  'Pacifico',
  'Lobster',
  'Bangers',
  'Caveat',
  'Abril Fatface',
  'Merriweather',
  'Ubuntu',
  'Nunito',
  'Fjalla One',
]

export const ANIM_PRESETS: { id: AnimPreset; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'fadeIn', label: 'Fade In' },
  { id: 'fadeOut', label: 'Fade Out' },
  { id: 'zoomIn', label: 'Zoom In' },
  { id: 'zoomOut', label: 'Zoom Out' },
  { id: 'slideLeft', label: 'Slide Left' },
  { id: 'slideRight', label: 'Slide Right' },
  { id: 'slideUp', label: 'Slide Up' },
  { id: 'slideDown', label: 'Slide Down' },
  { id: 'pop', label: 'Pop' },
  { id: 'rotate', label: 'Rotate' },
  { id: 'flip', label: 'Flip' },
  { id: 'scale', label: 'Scale' },
  { id: 'pulse', label: 'Pulse' },
  { id: 'wiggle', label: 'Wiggle' },
  { id: 'blurIn', label: 'Blur' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'bounce', label: 'Bounce' },
]

export const TRANSITION_TYPES: { id: Transition['type']; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade' },
  { id: 'dissolve', label: 'Dissolve' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'slide', label: 'Slide' },
  { id: 'wipe', label: 'Wipe' },
  { id: 'push', label: 'Push' },
  { id: 'spin', label: 'Spin' },
  { id: 'circle', label: 'Circle' },
  { id: 'flip', label: 'Flip' },
  { id: 'blur', label: 'Blur' },
  { id: 'flash', label: 'Flash' },
  { id: 'glitch', label: 'Glitch' },
  { id: 'ripple', label: 'Ripple' },
  { id: 'morph', label: 'Morph' },
]

export const EFFECTS: { id: EffectId; label: string; category: string }[] = [
  { id: 'glow', label: 'Glow', category: 'Light' },
  { id: 'shadow', label: 'Shadow', category: 'Light' },
  { id: 'vintage', label: 'Vintage', category: 'Retro' },
  { id: 'vhs', label: 'VHS', category: 'Retro' },
  { id: 'rgbSplit', label: 'RGB Split', category: 'Glitch' },
  { id: 'filmGrain', label: 'Film Grain', category: 'Retro' },
  { id: 'pixelate', label: 'Pixelate', category: 'Stylize' },
  { id: 'mosaic', label: 'Mosaic', category: 'Stylize' },
  { id: 'motionBlur', label: 'Motion Blur', category: 'Blur' },
  { id: 'sharpen', label: 'Sharpen', category: 'Detail' },
  { id: 'cartoon', label: 'Cartoon', category: 'Stylize' },
  { id: 'sketch', label: 'Sketch', category: 'Stylize' },
  { id: 'neon', label: 'Neon', category: 'Light' },
  { id: 'glitch', label: 'Glitch', category: 'Glitch' },
  { id: 'colorSplash', label: 'Color Splash', category: 'Color' },
  { id: 'vignette', label: 'Vignette', category: 'Light' },
]

export const TEXT_PRESETS: { id: string; label: string; sample: string }[] = [
  { id: 'title', label: 'Big Title', sample: 'BIG TITLE' },
  { id: 'subtitle', label: 'Subtitle', sample: 'Subtitle text' },
  { id: 'lower-third', label: 'Lower Third', sample: 'Name · Role' },
  { id: 'quote', label: 'Quote', sample: '“Inspirational quote”' },
  { id: 'caption', label: 'Caption', sample: 'Caption goes here' },
  { id: 'callout', label: 'Callout', sample: 'FREE!' },
]

export const SHAPES = ['rect', 'ellipse', 'triangle', 'line', 'star', 'arrow', 'heart', 'diamond'] as const

export const STICKERS = [
  '⭐', '🔥', '💡', '❤️', '👍', '🎉', '✨', '😎', '🚀', '💯',
  '🌟', '🎯', '💥', '🌈', '👏', '🔔', '💎', '🍀', '🦄', '🎶',
  '⚡', '🌸', '🐱', '🍕', '☕', '📌', '✅', '❌', '⏰', '🎵',
]

export const FILTER_PRESETS: { id: string; label: string; apply: Partial<Record<string, number>> }[] = [
  { id: 'none', label: 'Original', apply: {} },
  { id: 'clarendon', label: 'Clarendon', apply: { contrast: 120, saturation: 120, brightness: 105 } },
  { id: 'gingham', label: 'Gingham', apply: { brightness: 105, sepia: 10, saturation: 90 } },
  { id: 'moon', label: 'Moon', apply: { brightness: 110, contrast: 90, grayscale: 100 } },
  { id: 'lark', label: 'Lark', apply: { brightness: 108, saturation: 110, temperature: 10 } },
  { id: 'juno', label: 'Juno', apply: { saturation: 120, temperature: 15, contrast: 105 } },
  { id: 'ludwig', label: 'Ludwig', apply: { brightness: 105, sepia: 8, contrast: 100 } },
  { id: 'valencia', label: 'Valencia', apply: { sepia: 15, brightness: 105, contrast: 105 } },
  { id: 'nashville', label: 'Nashville', apply: { sepia: 20, temperature: 10, saturation: 110 } },
  { id: 'warming', label: 'Warm', apply: { temperature: 35, saturation: 105 } },
  { id: 'cool', label: 'Cool', apply: { temperature: -35, saturation: 105 } },
  { id: 'dramatic', label: 'Dramatic', apply: { contrast: 130, brightness: 90, saturate: 110 } },
]

export const ZOOM_STEPS = [8, 16, 32, 64, 128, 256, 512]

export const STOCK_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'background', label: 'Backgrounds' },
  { id: 'nature', label: 'Nature' },
  { id: 'business', label: 'Business' },
  { id: 'people', label: 'People' },
  { id: 'technology', label: 'Technology' },
  { id: 'music', label: 'Music' },
  { id: 'sfx', label: 'Sound FX' },
]
