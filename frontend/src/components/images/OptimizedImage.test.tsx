import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import OptimizedImage from './OptimizedImage'

describe('OptimizedImage', () => {
  it('uses the WebP variant and falls back to the original when it is unavailable', () => {
    render(
      <OptimizedImage
        src="/uploads/00000000-0000-0000-0000-000000000001.jpg"
        variant="card"
        alt="Zdjęcie"
      />,
    )
    const image = screen.getByAltText('Zdjęcie')

    expect(image).toHaveAttribute(
      'src',
      '/uploads/optimized/00000000-0000-0000-0000-000000000001.jpg?variant=card',
    )

    fireEvent.error(image)

    expect(image).toHaveAttribute('src', '/uploads/00000000-0000-0000-0000-000000000001.jpg')
  })

  it('passes errors from the original image to the caller', () => {
    const onError = vi.fn()
    render(
      <OptimizedImage
        src="/uploads/00000000-0000-0000-0000-000000000001.gif"
        variant="card"
        alt="Animacja"
        onError={onError}
      />,
    )
    fireEvent.error(screen.getByAltText('Animacja'))

    expect(onError).toHaveBeenCalledOnce()
  })
})
