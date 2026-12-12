import { describe, expect, it } from 'vitest'
import { getOptimizedImageUrl } from './optimizedImages'

describe('getOptimizedImageUrl', () => {
  it('creates a relative URL for the requested uploaded-image variant', () => {
    expect(getOptimizedImageUrl('/uploads/00000000-0000-0000-0000-000000000001.jpg', 'card'))
      .toBe('/uploads/optimized/00000000-0000-0000-0000-000000000001.jpg?variant=card')
  })

  it('leaves external, unsupported, and non-managed image URLs unchanged', () => {
    expect(getOptimizedImageUrl('https://images.example.com/photo.jpg', 'content'))
      .toBe('https://images.example.com/photo.jpg')
    expect(getOptimizedImageUrl('/uploads/zdjecie.png', 'content'))
      .toBe('/uploads/zdjecie.png')
    expect(getOptimizedImageUrl('/uploads/00000000-0000-0000-0000-000000000001.gif', 'card'))
      .toBe('/uploads/00000000-0000-0000-0000-000000000001.gif')
  })
})
