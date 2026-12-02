import type { ResizeSettings } from './contracts'

export type Dimensions = { width: number; height: number }

export type ResizePlan = Dimensions & {
  isTransformation: boolean
  isEnlargement: boolean
}

export function planResize(source: Dimensions, settings: ResizeSettings): ResizePlan {
  if (!settings.enabled) {
    return { ...source, isTransformation: false, isEnlargement: false }
  }

  const { allowEnlargement, height, lockAspectRatio, width } = settings
  if (!width && !height) {
    throw new Error('Enter a width, height, or both.')
  }

  let targetWidth: number
  let targetHeight: number

  if (!lockAspectRatio) {
    if (!width || !height) {
      throw new Error('Exact dimensions require both width and height.')
    }
    targetWidth = width
    targetHeight = height
  } else if (width && height) {
    const scale = Math.min(width / source.width, height / source.height)
    const cappedScale = allowEnlargement ? scale : Math.min(scale, 1)
    targetWidth = Math.max(1, Math.floor(source.width * cappedScale))
    targetHeight = Math.max(1, Math.floor(source.height * cappedScale))
  } else if (width) {
    const cappedWidth = allowEnlargement ? width : Math.min(width, source.width)
    targetWidth = cappedWidth
    targetHeight = Math.max(1, Math.floor((source.height * cappedWidth) / source.width))
  } else {
    const cappedHeight = allowEnlargement ? height! : Math.min(height!, source.height)
    targetHeight = cappedHeight
    targetWidth = Math.max(1, Math.floor((source.width * cappedHeight) / source.height))
  }

  const isEnlargement = targetWidth > source.width || targetHeight > source.height
  if (isEnlargement && !allowEnlargement) {
    throw new Error('Enlargement is disabled.')
  }

  return {
    width: targetWidth,
    height: targetHeight,
    isTransformation: targetWidth !== source.width || targetHeight !== source.height,
    isEnlargement
  }
}

export type ResizeOrientation = 'landscape' | 'portrait'
export type ResizePreset = { label: string; longEdge: number }

/** Bounding-box presets with a 4:3 aspect. The long edge follows the selected orientation. */
export const resizePresets: readonly ResizePreset[] = [
  { label: '1K', longEdge: 1024 },
  { label: '1.5K', longEdge: 1536 },
  { label: '2K', longEdge: 2048 },
  { label: '4K', longEdge: 4096 }
]

export function presetDimensions(preset: ResizePreset, orientation: ResizeOrientation): Dimensions {
  const shortEdge = Math.round((preset.longEdge * 3) / 4)
  return orientation === 'landscape' ? { width: preset.longEdge, height: shortEdge } : { width: shortEdge, height: preset.longEdge }
}

/** The preset whose box matches the entered dimensions in either orientation, if any. */
export function matchPreset(width: number | null, height: number | null): ResizePreset | undefined {
  if (!width || !height) return undefined
  return resizePresets.find((preset) => (['landscape', 'portrait'] as const).some((orientation) => {
    const box = presetDimensions(preset, orientation)
    return box.width === width && box.height === height
  }))
}

/** Orientation implied by two unequal entered dimensions; otherwise null. */
export function dimensionsOrientation(width: number | null, height: number | null): ResizeOrientation | null {
  if (!width || !height || width === height) return null
  return width > height ? 'landscape' : 'portrait'
}
