import { fireEvent, render, screen } from '@testing-library/react'
import type { FormEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AuthorPost } from '../../../api/adminPosts'
import type { AuthorPostForm } from './authorPostForm'
import { createEmptyAuthorPostForm } from './authorPostForm'
import AuthorPostEditor from './AuthorPostEditor'
import SafePostContent from '../../posts/SafePostContent'

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')

function renderEditor(
  form: AuthorPostForm = createEmptyAuthorPostForm(),
  posts: AuthorPost[] = [],
  editingId: number | null = null,
) {
  const onChange = vi.fn()
  const onClose = vi.fn()
  const onPreview = vi.fn().mockReturnValue('preview-id')
  const onPreviewUpdate = vi.fn()
  const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault())

  render(
    <AuthorPostEditor
      form={form}
      editingId={editingId}
      posts={posts}
      isSaving={false}
      onChange={onChange}
      onClose={onClose}
      onPreview={onPreview}
      onPreviewUpdate={onPreviewUpdate}
      onSubmit={onSubmit}
    />,
  )

  return { onChange, onClose, onPreview, onPreviewUpdate, onSubmit }
}

afterEach(() => {
  if (originalClipboard) {
    Object.defineProperty(navigator, 'clipboard', originalClipboard)
  } else {
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})

describe('AuthorPostEditor', () => {
  it('copies a safe HTML link that opens in a new tab', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    renderEditor()

    fireEvent.change(screen.getByLabelText('Tekst linku'), { target: { value: 'Polecana <strona>' } })
    fireEvent.change(screen.getByLabelText('Adres strony'), { target: { value: 'https://example.com/polecana?a=1&b=2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kopiuj znacznik linku' }))

    expect(await screen.findByRole('button', { name: 'Skopiowano znacznik' })).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(
      '<a href="https://example.com/polecana?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">Polecana &lt;strona&gt;</a>',
    )
  })

  it('rejects non-HTTP links before writing to the clipboard', async () => {
    const writeText = vi.fn()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    renderEditor()

    fireEvent.change(screen.getByLabelText('Tekst linku'), { target: { value: 'Strona' } })
    fireEvent.change(screen.getByLabelText('Adres strony'), { target: { value: 'javascript:alert(1)' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kopiuj znacznik linku' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Link może prowadzić tylko do strony HTTP lub HTTPS.')
    expect(writeText).not.toHaveBeenCalled()
  })

  it('copies a host-independent recommendation marker for another published post', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const posts: AuthorPost[] = [
      {
        id: 11,
        title: 'Polecany wpis',
        excerpt: 'Nagłówek',
        content: [],
        date: '2026-10-01',
        category: 'inne',
        image: '/uploads/post.jpg',
        status: 'PUBLISHED',
      },
      {
        id: 12,
        title: 'Edytowany wpis',
        excerpt: 'Nagłówek',
        content: [],
        date: '2026-10-01',
        category: 'inne',
        image: '/uploads/post.jpg',
        status: 'PUBLISHED',
      },
      {
        id: 13,
        title: 'Szkic',
        excerpt: 'Nagłówek',
        content: [],
        date: '2026-10-01',
        category: 'inne',
        image: '/uploads/draft.jpg',
        status: 'DRAFT',
      },
    ]
    renderEditor(createEmptyAuthorPostForm(), posts, 12)

    const selector = screen.getByLabelText('Wpis do polecenia')
    expect(selector).toHaveTextContent('Polecany wpis')
    expect(selector).not.toHaveTextContent('Edytowany wpis')
    expect(selector).not.toHaveTextContent('Szkic')
    fireEvent.change(selector, { target: { value: '11' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kopiuj polecajkę' }))

    expect(await screen.findByRole('button', { name: 'Skopiowano polecajkę' })).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith('<polecajka id="11"></polecajka>')
  })

  it('opens the quiz panel and preserves its fields after closing it', () => {
    renderEditor()

    expect(screen.queryByLabelText('Tytuł ankiety')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stwórz ankietę' }))
    expect(screen.getByRole('dialog', { name: 'Kreator ankiety' })).toBeVisible()
    fireEvent.change(screen.getByLabelText('Tytuł ankiety'), { target: { value: 'Moja gra' } })
    fireEvent.click(screen.getByRole('button', { name: 'Wróć do wpisu' }))
    expect(screen.queryByLabelText('Tytuł ankiety')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stwórz ankietę' }))
    expect(screen.getByLabelText('Tytuł ankiety')).toHaveValue('Moja gra')
  })

  it('builds a quiz marker with multiple questions, answers, and escaped text', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    renderEditor()

    fireEvent.click(screen.getByRole('button', { name: 'Stwórz ankietę' }))
    fireEvent.change(screen.getByLabelText('Tytuł ankiety'), { target: { value: 'Wybór <ważny> & trudny' } })
    fireEvent.change(screen.getByLabelText('Treść pytania'), { target: { value: 'Co wybierasz?' } })
    fireEvent.change(screen.getByLabelText('Odpowiedź 1'), { target: { value: 'Opcja pierwsza' } })
    fireEvent.change(screen.getAllByLabelText('Reakcja po odpowiedzi (opcjonalna)')[0], { target: { value: 'Spotykasz <smoka>.' } })
    fireEvent.change(screen.getByLabelText('Odpowiedź 2'), { target: { value: 'Opcja druga' } })
    fireEvent.change(screen.getAllByLabelText('Reakcja po odpowiedzi (opcjonalna)')[1], { target: { value: 'Znajdujesz skarb.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj pytanie' }))
    fireEvent.change(screen.getAllByLabelText('Treść pytania')[1], { target: { value: 'Co dalej?' } })
    fireEvent.change(screen.getAllByLabelText('Odpowiedź 1')[1], { target: { value: 'Wracam' } })
    fireEvent.change(screen.getAllByLabelText('Reakcja po odpowiedzi (opcjonalna)')[2], { target: { value: 'Przygoda kończy się.' } })
    fireEvent.change(screen.getAllByLabelText('Odpowiedź 2')[1], { target: { value: 'Idę dalej' } })
    fireEvent.change(screen.getAllByLabelText('Reakcja po odpowiedzi (opcjonalna)')[3], { target: { value: 'Zaczyna się nowy rozdział.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kopiuj znacznik ankiety' }))

    expect(await screen.findByRole('button', { name: 'Skopiowano znacznik ankiety' })).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(
      '<ankieta tytul="Wybór &lt;ważny&gt; &amp; trudny"><pytanie tresc="Co wybierasz?"><odpowiedz konsekwencja="Spotykasz &lt;smoka&gt;.">Opcja pierwsza</odpowiedz><odpowiedz konsekwencja="Znajdujesz skarb.">Opcja druga</odpowiedz></pytanie><pytanie tresc="Co dalej?"><odpowiedz konsekwencja="Przygoda kończy się.">Wracam</odpowiedz><odpowiedz konsekwencja="Zaczyna się nowy rozdział.">Idę dalej</odpowiedz></pytanie></ankieta>',
    )
  })

  it('creates an optional introduction, images and scored results, and checks answer assignments', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    renderEditor()
    fireEvent.click(screen.getByRole('button', { name: 'Stwórz ankietę' }))
    fireEvent.change(screen.getByLabelText('Tytuł ankiety'), { target: { value: 'Gra' } })
    fireEvent.change(screen.getByLabelText('Wstęp (opcjonalny)'), { target: { value: 'Pierwszy wiersz\n\nDrugi wiersz' } })
    fireEvent.change(screen.getByLabelText('Adres zdjęcia we wstępie (opcjonalny)'), { target: { value: `${window.location.origin}/uploads/intro.jpg` } })
    fireEvent.change(screen.getByLabelText('Treść pytania'), { target: { value: 'Pytanie?' } })
    fireEvent.change(screen.getByLabelText('Adres zdjęcia pytania (opcjonalny)'), { target: { value: '/uploads/question.jpg' } })
    fireEvent.change(screen.getByLabelText('Odpowiedź 1'), { target: { value: 'Tak' } })
    fireEvent.change(screen.getByLabelText('Odpowiedź 2'), { target: { value: 'Nie' } })
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj wynik' }))
    fireEvent.change(screen.getByLabelText('Tytuł wyniku'), { target: { value: 'Wynik A' } })
    fireEvent.change(screen.getByLabelText('Opis wyniku'), { target: { value: 'Opis A' } })
    fireEvent.change(screen.getByLabelText('Adres zdjęcia wyniku (opcjonalny)'), { target: { value: '/uploads/result.jpg' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kopiuj znacznik ankiety' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Przypisz każdą odpowiedź')
    expect(writeText).not.toHaveBeenCalled()

    fireEvent.change(screen.getAllByLabelText('Punkt dla wyniku')[0], { target: { value: '1' } })
    fireEvent.change(screen.getAllByLabelText('Punkt dla wyniku')[1], { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kopiuj znacznik ankiety' }))
    expect(await screen.findByRole('button', { name: 'Skopiowano znacznik ankiety' })).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(
      '<ankieta tytul="Gra"><wstep><img src="/uploads/intro.jpg" alt=""><tekst>Pierwszy wiersz&#10;&#10;Drugi wiersz</tekst></wstep><pytanie tresc="Pytanie?"><img src="/uploads/question.jpg" alt=""><odpowiedz konsekwencja="" wynik="1">Tak</odpowiedz><odpowiedz konsekwencja="" wynik="1">Nie</odpowiedz></pytanie><wynik id="1" tytul="Wynik A"><img src="/uploads/result.jpg" alt=""><opis>Opis A</opis><haslo></haslo></wynik></ankieta>',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Wróć do wpisu' }))
    const marker: string = writeText.mock.calls[0][0]
    render(<SafePostContent content={marker} posts={[]} />)
    fireEvent.click(screen.getByRole('button', { name: 'Zacznij' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tak' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zobacz zakończenie' }))
    expect(screen.getByText('Wynik A')).toBeVisible()
  })

  it('notifies the parent when the editor is cancelled', () => {
    const { onClose } = renderEditor()

    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('passes the current unsaved form to the private preview', () => {
    const form: AuthorPostForm = {
      ...createEmptyAuthorPostForm(),
      title: 'Wpis w podglądzie',
      excerpt: 'Krótki opis.',
      content: 'Pierwszy akapit.\n\nDrugi akapit.',
      date: '2026-12-12',
      category: 'kuchnia',
      image: 'https://example.com/obraz.jpg',
      featured: true,
    }
    const publishedPost: AuthorPost = {
      id: 21,
      title: 'Opublikowany wpis',
      excerpt: 'Opis.',
      content: ['Treść.'],
      date: '2026-10-01',
      category: 'inne',
      image: '/uploads/published.jpg',
      status: 'PUBLISHED',
    }
    const { onPreview } = renderEditor(form, [publishedPost], null)

    fireEvent.click(screen.getByRole('button', { name: /Zobacz podgląd wpisu/ }))

    expect(onPreview).toHaveBeenCalledWith(
      expect.objectContaining({
        id: -1,
        title: 'Wpis w podglądzie',
        content: ['Pierwszy akapit.', 'Drugi akapit.'],
        date: '2026-12-12',
      }),
      expect.arrayContaining([
        expect.objectContaining({ title: 'Wpis w podglądzie' }),
        expect.objectContaining({ id: 21, title: 'Opublikowany wpis' }),
      ]),
    )
    expect(screen.getByRole('button', { name: /Zobacz podgląd wpisu/ }).closest('.author-editor-actions')).toBeInTheDocument()
  })

  it('updates an already opened preview when the form changes', () => {
    const { onPreview, onPreviewUpdate } = renderEditor()

    fireEvent.click(screen.getByRole('button', { name: /Zobacz podgląd wpisu/ }))
    fireEvent.change(screen.getByLabelText('Tytuł'), { target: { value: 'Nowszy tytuł' } })

    expect(onPreviewUpdate).toHaveBeenCalledWith(
      'preview-id',
      expect.objectContaining({ title: 'Nowszy tytuł' }),
      expect.any(Array),
    )
    expect(onPreview).toHaveBeenCalledOnce()
  })
})
