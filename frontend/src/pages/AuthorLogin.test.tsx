import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AuthorLogin from './AuthorLogin'
import { getAuthorSession, loginAuthor, logoutAuthor } from '../api/auth'
import type { Post } from '../data/posts'
import { authorPostPreviewStorageKey } from './authorPostPreviewStorage'

vi.mock('../api/auth', () => ({
  getAuthorSession: vi.fn(),
  loginAuthor: vi.fn(),
  logoutAuthor: vi.fn(),
}))

vi.mock('../components/author', () => ({
  AuthorDashboard: ({
    session,
    onLogout,
    onPreviewPost,
  }: {
    session: { username: string }
    onLogout: () => void
    onPreviewPost: (post: Post, posts: Post[]) => void
  }) => (
    <>
      <button type="button" onClick={onLogout}>Panel {session.username} — wyloguj</button>
      <button
        type="button"
        onClick={() => onPreviewPost({
          id: -1,
          title: 'Prywatny wpis',
          excerpt: 'Opis podglądu.',
          content: ['Treść podglądu.'],
          date: '2026-12-12',
          category: 'inne',
          image: '/uploads/preview.jpg',
        }, [])}
      >
        Otwórz podgląd
      </button>
    </>
  ),
}))

const mockedGetSession = vi.mocked(getAuthorSession)
const mockedLogin = vi.mocked(loginAuthor)
const mockedLogout = vi.mocked(logoutAuthor)

describe('AuthorLogin', () => {
  beforeEach(() => {
    mockedGetSession.mockReset()
    mockedLogin.mockReset()
    mockedLogout.mockReset()
    mockedGetSession.mockResolvedValue(null)
    window.localStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    window.localStorage.clear()
  })

  it('checks for an existing session before showing the login form', async () => {
    render(<AuthorLogin />)

    expect(screen.getByRole('status')).toHaveTextContent('Sprawdzam sesję...')
    expect(await screen.findByRole('heading', { name: 'Panel autorki' })).toBeInTheDocument()
    expect(screen.getByLabelText('Login')).toBeInTheDocument()
  })

  it('shows the author dashboard after a successful login', async () => {
    mockedLogin.mockResolvedValue({ username: 'autorka' })
    render(<AuthorLogin />)

    fireEvent.change(await screen.findByLabelText('Login'), { target: { value: 'autorka' } })
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'hasło' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }))

    expect(await screen.findByRole('button', { name: 'Panel autorka — wyloguj' })).toBeInTheDocument()
    expect(mockedLogin).toHaveBeenCalledWith('autorka', 'hasło')
  })

  it('displays login failures to the author', async () => {
    mockedLogin.mockRejectedValue(new Error('Nieprawidłowy login lub hasło.'))
    render(<AuthorLogin />)

    fireEvent.change(await screen.findByLabelText('Login'), { target: { value: 'autorka' } })
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'błędne' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Nieprawidłowy login lub hasło.')
  })

  it('returns to the login form after a successful logout', async () => {
    mockedGetSession.mockResolvedValue({ username: 'autorka' })
    mockedLogout.mockResolvedValue()
    render(<AuthorLogin />)

    fireEvent.click(await screen.findByRole('button', { name: 'Panel autorka — wyloguj' }))

    expect(await screen.findByRole('heading', { name: 'Panel autorki' })).toBeInTheDocument()
    expect(mockedLogout).toHaveBeenCalledOnce()
  })

  it('opens the current unsaved post in a new private preview tab', async () => {
    mockedGetSession.mockResolvedValue({ username: 'autorka' })
    const openPreview = vi.spyOn(window, 'open').mockReturnValue(window)
    render(<AuthorLogin />)

    fireEvent.click(await screen.findByRole('button', { name: 'Otwórz podgląd' }))

    expect(openPreview).toHaveBeenCalledOnce()
    expect(openPreview.mock.calls[0][1]).toBe('_blank')
    const previewUrl = new URL(String(openPreview.mock.calls[0][0]), window.location.origin)
    expect(previewUrl.pathname).toBe('/autorka/podglad')
    expect(screen.getByRole('button', { name: 'Panel autorka — wyloguj' })).toBeInTheDocument()

    const previewId = previewUrl.searchParams.get('id')
    expect(previewId).toBeTruthy()
    expect(window.localStorage.getItem(authorPostPreviewStorageKey(previewId!))).toContain('Prywatny wpis')
  })

  it('loads the latest saved preview after the preview tab is reloaded', async () => {
    const previewId = 'preview-refresh-test'
    const storageKey = authorPostPreviewStorageKey(previewId)
    const post: Post = {
      id: -1,
      title: 'Pierwsza wersja',
      excerpt: 'Opis.',
      content: ['Treść.'],
      date: '2026-12-12',
      category: 'inne',
      image: '/uploads/preview.jpg',
    }
    window.localStorage.setItem(storageKey, JSON.stringify({ post, posts: [post] }))
    window.history.replaceState({}, '', `/autorka/podglad?id=${previewId}`)
    mockedGetSession.mockResolvedValue({ username: 'autorka' })

    const firstRender = render(<AuthorLogin />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Pierwsza wersja' })).toBeInTheDocument()

    const updatedPost = { ...post, title: 'Wersja po zmianach' }
    window.localStorage.setItem(storageKey, JSON.stringify({ post: updatedPost, posts: [updatedPost] }))
    firstRender.unmount()
    render(<AuthorLogin />)

    expect(await screen.findByRole('heading', { level: 1, name: 'Wersja po zmianach' })).toBeInTheDocument()
  })

  it('keeps the preview route behind the author login', async () => {
    window.history.replaceState({}, '', '/autorka/podglad')
    render(<AuthorLogin />)

    expect(await screen.findByRole('heading', { name: 'Panel autorki' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1, name: 'Prywatny wpis' })).not.toBeInTheDocument()
  })
})
