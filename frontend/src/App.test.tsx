import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPost } from './test/fixtures'
import { mockResponse } from './test/helpers'
import App from './App'

vi.mock('./components/teasers/TeaserManager', () => ({ default: () => null }))
vi.mock('./components/layout/Hero', () => ({ default: () => null }))

const fetchMock = vi.fn()
const posts = [
  createPost({ id: 1, title: 'Wpis kulinarny', category: 'kuchnia' }),
  createPost({ id: 2, title: 'Recenzja filmu', category: 'filmy' }),
]
const curiosities = [{
  id: 1,
  title: 'Ciekawostka',
  content: 'Pełna treść ciekawostki.',
  createdAt: '2026-09-11T12:00:00',
}]

describe('blog application', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    window.history.replaceState({}, '', '/')
    fetchMock
      .mockResolvedValueOnce(mockResponse(posts))
      .mockResolvedValueOnce(mockResponse(curiosities))
  })

  it('shows the page and post placeholders until posts and curiosities have both loaded', async () => {
    let resolvePosts!: (response: Response) => void
    let resolveCuriosities!: (response: Response) => void
    fetchMock.mockReset()
    fetchMock
      .mockReturnValueOnce(new Promise<Response>((resolve) => { resolvePosts = resolve }))
      .mockReturnValueOnce(new Promise<Response>((resolve) => { resolveCuriosities = resolve }))

    const { container } = render(<App />)
    expect(screen.getByRole('status')).toHaveTextContent('Ładowanie wpisów...')
    expect(screen.getByRole('link', { name: 'Banalna i tyle - strona główna' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Szukaj' })).toBeInTheDocument()
    expect(container.querySelectorAll('.post-placeholder')).toHaveLength(4)
    expect(screen.queryByText('Nie znalazłam niczego pod tą frazą. Spróbuj inaczej.')).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Szukaj' }), { target: { value: 'filmu' } })

    await act(async () => { resolvePosts(mockResponse(posts)) })
    expect(screen.getByRole('status')).toBeInTheDocument()
    await act(async () => { resolveCuriosities(mockResponse(curiosities)) })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recenzja filmu' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Wpis kulinarny' })).not.toBeInTheDocument()
  })

  it('lets the reader select only one category at a time and clear it by selecting again', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Wpis kulinarny' })

    fireEvent.click(screen.getByRole('button', { name: 'kuchnia' }))
    expect(screen.getByRole('button', { name: 'kuchnia' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'filmy' }))
    expect(screen.getByRole('button', { name: 'kuchnia' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'filmy' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'Recenzja filmu' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Wpis kulinarny' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'filmy' }))
    expect(screen.getByRole('button', { name: 'filmy' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('heading', { name: 'Wpis kulinarny' })).toBeInTheDocument()
  })

  it('shows curiosities in their own category without opening them as posts', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Ciekawostka' })

    fireEvent.click(screen.getByRole('button', { name: 'ciekawostka' }))

    expect(screen.getByRole('heading', { name: 'Ciekawostka' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Wpis kulinarny' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /ciekawostka/i })).not.toBeInTheDocument()
  })

  it('opens a post at the top of the page', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('link', { name: 'Przeczytaj: Wpis kulinarny' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Wpis kulinarny' })).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' })
  })

  it('opens the mobile sidebar and closes it with Escape or after choosing a category', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Wpis kulinarny' })

    const menu = screen.getByRole('button', { name: 'Otwórz menu' })
    expect(menu).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(menu)
    expect(menu).toHaveAttribute('aria-expanded', 'true')
    expect(document.getElementById('mobile-sidebar')).toHaveClass('is-open')
    expect(screen.getByRole('textbox', { name: 'Szukaj' })).toBeInTheDocument()
    expect(screen.getByText('Polecane wpisy')).toBeInTheDocument()
    expect(screen.getByText('Wybierz kategorie')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(menu).toHaveAttribute('aria-expanded', 'false')
    expect(menu).toHaveFocus()

    fireEvent.click(menu)
    fireEvent.click(screen.getByRole('button', { name: 'filmy' }))
    expect(menu).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('heading', { name: 'Recenzja filmu' })).toBeInTheDocument()
  })

  it('searches the feed from an open post without losing the query', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('link', { name: 'Przeczytaj: Wpis kulinarny' }))
    await screen.findByRole('heading', { level: 1, name: 'Wpis kulinarny' })
    fireEvent.click(screen.getByRole('button', { name: 'Otwórz menu' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Szukaj' }), { target: { value: 'filmu' } })

    expect(screen.getByRole('textbox', { name: 'Szukaj' })).toHaveValue('filmu')
    expect(screen.getByRole('heading', { name: 'Recenzja filmu' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Wpis kulinarny' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zamknij menu', expanded: true })).toBeInTheDocument()
  })

  it('shows a readable error when the post list cannot be loaded', async () => {
    fetchMock.mockReset()
    fetchMock
      .mockResolvedValueOnce(mockResponse({}, 503))
      .mockResolvedValueOnce(mockResponse([]))
    render(<App />)

    expect(await screen.findByText('Nie udało się pobrać wpisów (503).')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('does not navigate to a curiosity when a random post is selected', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    render(<App />)
    await screen.findByRole('heading', { name: 'Wpis kulinarny' })

    fireEvent.click(screen.getByRole('button', { name: /losowy wpis/i }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Wpis kulinarny' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Ciekawostka' })).not.toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('renders the author about page from the public content endpoint', async () => {
    window.history.replaceState({}, '', '/o-mnie')
    fetchMock.mockReset()
    fetchMock.mockResolvedValueOnce(mockResponse({ content: 'Kilka słów o mnie.' }))

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'O mnie' })).toBeInTheDocument()
    expect(await screen.findByText('Kilka słów o mnie.')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/about')
    expect(screen.getByRole('link', { name: 'O mnie' })).toHaveClass('active')
  })

  it('shows the contact email without requesting blog data', () => {
    window.history.replaceState({}, '', '/kontakt')
    fetchMock.mockReset()

    render(<App />)

    expect(screen.getByRole('heading', { name: 'Kontakt' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'banalnaityle@gmail.com' }))
      .toHaveAttribute('href', 'mailto:banalnaityle@gmail.com')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Kontakt' })).toHaveClass('active')
    expect(screen.getByRole('link', { name: 'Otwórz menu' })).toHaveAttribute('href', '/#menu')
  })
})
