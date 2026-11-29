import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockResponse } from '../../../test/helpers'
import { hormoneMoods } from './hormoneMoods'
import HormoneTeaser from './HormoneTeaser'

const fetchMock = vi.fn()
const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')

function openHormoneOverlay() {
  const onToggle = vi.fn()
  render(<HormoneTeaser isVisible isDismissed={false} onToggle={onToggle} />)
  fireEvent.click(screen.getByRole('button', { name: 'Sprawdź swoje hormony' }))
  return { onToggle }
}

describe('HormoneTeaser', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    fetchMock.mockResolvedValue(mockResponse({ moods: [] }))
    vi.stubGlobal('fetch', fetchMock)
    window.history.replaceState({}, '', '/')
  })

  afterEach(() => {
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard)
    } else {
      Reflect.deleteProperty(navigator, 'clipboard')
    }
  })

  it('opens the hormone overlay with every mood available', () => {
    openHormoneOverlay()

    expect(screen.getByRole('dialog', { name: 'Jaki hormon jest dziś z Tobą?' })).toBeInTheDocument()
    expect(screen.getByText('Kim jesteś dzisiaj?')).toBeInTheDocument()

    for (const mood of hormoneMoods) {
      const choice = screen.getByRole('button', { name: new RegExp(mood.name) })
      expect(choice).toHaveTextContent(mood.shortDescription)
      expect(screen.getByRole('img', { name: mood.name })).toBeInTheDocument()
    }
  })

  it.each(hormoneMoods)('shows the description for $name', (mood) => {
    openHormoneOverlay()
    fireEvent.click(screen.getByRole('button', { name: new RegExp(mood.name) }))

    expect(screen.getByRole('heading', { name: mood.name })).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Wybierz swój nastrój' })).not.toBeInTheDocument()
    expect(screen.queryByText('Kim jesteś dzisiaj?')).not.toBeInTheDocument()
    expect(screen.getByText(mood.sections[0].paragraphs[1])).toBeInTheDocument()
  })

  it('shows only the selected mood and closes the overlay with Escape', () => {
    openHormoneOverlay()
    fireEvent.click(screen.getByRole('button', { name: /ZŁOŚNICA/ }))

    expect(screen.getByRole('heading', { name: 'ZŁOŚNICA' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /KOCIAK/ })).not.toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('copies a shareable link to the selected mood and confirms it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    window.history.replaceState({}, '', '/o-mnie?ref=home#post-12')
    openHormoneOverlay()
    fireEvent.click(screen.getByRole('button', { name: /ZŁOŚNICA/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Wyślij znajomemu' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Skopiowano link')
    const shareUrl = new URL(writeText.mock.calls[0][0])
    expect(shareUrl.pathname).toBe('/o-mnie')
    expect(shareUrl.searchParams.get('ref')).toBe('home')
    expect(shareUrl.searchParams.get('hormon')).toBe('zlosnica')
    expect(shareUrl.hash).toBe('')
  })

  it('opens the shared mood directly from a hormone link', async () => {
    window.history.replaceState({}, '', '/?hormon=lokietka')
    render(<HormoneTeaser isVisible={false} isDismissed={false} onToggle={vi.fn()} />)

    expect(await screen.findByRole('heading', { name: 'ŁOKIEĆKA' })).toBeInTheDocument()
    expect(screen.getByText('Najchętniej przytuliłabyś się do własnego łokcia i nie rozmawiała z nikim.')).toBeInTheDocument()
  })

  it('shows author-updated content in the public overlay', async () => {
    fetchMock.mockResolvedValueOnce(mockResponse({
      moods: [{
        id: 'zlosnica',
        name: 'NOWA ZŁOŚNICA',
        shortDescription: 'Nowy krótki opis.',
        sections: [{ paragraphs: ['Nowy pełny opis.'] }],
      }],
    }))

    openHormoneOverlay()

    const updatedMood = await screen.findByRole('button', { name: /NOWA ZŁOŚNICA/ })
    expect(updatedMood).toHaveTextContent('Nowy krótki opis.')
    fireEvent.click(updatedMood)
    expect(await screen.findByText('Nowy pełny opis.')).toBeInTheDocument()
  })
})
