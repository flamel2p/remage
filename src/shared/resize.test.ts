import { describe, expect, it } from 'vitest'
import { dimensionsOrientation, matchPreset, planResize, presetDimensions, resizePresets } from './resize'

describe('planResize', () => {
  it('uses orientation-aware source dimensions and keeps aspect ratio by default', () => {
    expect(planResize({ width: 4000, height: 2000 }, { enabled: true, width: 1000, height: null, lockAspectRatio: true, allowEnlargement: false })).toMatchObject({ width: 1000, height: 500, isTransformation: true })
  })

  it('does not enlarge when no-enlargement is selected', () => {
    expect(planResize({ width: 400, height: 200 }, { enabled: true, width: 1200, height: null, lockAspectRatio: true, allowEnlargement: false })).toMatchObject({ width: 400, height: 200, isTransformation: false })
  })

  it('uses exact dimensions when aspect lock is disabled', () => {
    expect(planResize({ width: 400, height: 400 }, { enabled: true, width: 300, height: 300, lockAspectRatio: false, allowEnlargement: false })).toMatchObject({ width: 300, height: 300 })
  })
})

describe('resize presets', () => {
  it('defines 4:3 boxes whose long edge follows the orientation', () => {
    expect(resizePresets.map((preset) => [preset.label, presetDimensions(preset, 'landscape'), presetDimensions(preset, 'portrait')])).toEqual([
      ['1K', { width: 1024, height: 768 }, { width: 768, height: 1024 }],
      ['1.5K', { width: 1536, height: 1152 }, { width: 1152, height: 1536 }],
      ['2K', { width: 2048, height: 1536 }, { width: 1536, height: 2048 }],
      ['4K', { width: 4096, height: 3072 }, { width: 3072, height: 4096 }]
    ])
  })

  it('matches entered dimensions to a preset in either orientation and derives orientation', () => {
    expect(matchPreset(1536, 2048)?.label).toBe('2K')
    expect(matchPreset(2048, 1536)?.label).toBe('2K')
    expect(matchPreset(2048, null)).toBeUndefined()
    expect(matchPreset(2000, 1500)).toBeUndefined()
    expect(dimensionsOrientation(1536, 2048)).toBe('portrait')
    expect(dimensionsOrientation(2048, 1536)).toBe('landscape')
    expect(dimensionsOrientation(1000, 1000)).toBeNull()
    expect(dimensionsOrientation(1000, null)).toBeNull()
  })

  it('fits a 3:4 photo inside portrait and landscape boxes without enlargement or cropping', () => {
    const photo = { width: 3072, height: 4096 }, settings = { enabled: true, lockAspectRatio: true, allowEnlargement: false }
    const twoK = resizePresets[2]
    expect(planResize(photo, { ...settings, ...presetDimensions(twoK, 'portrait') })).toMatchObject({ width: 1536, height: 2048 })
    expect(planResize(photo, { ...settings, ...presetDimensions(twoK, 'landscape') })).toMatchObject({ width: 1152, height: 1536 })
    expect(planResize(photo, { ...settings, ...presetDimensions(resizePresets[3], 'portrait') })).toMatchObject({ width: 3072, height: 4096, isTransformation: false })
  })
})
