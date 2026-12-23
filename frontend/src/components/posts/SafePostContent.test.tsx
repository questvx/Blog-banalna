import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Post } from '../../data/posts'
import SafePostContent from './SafePostContent'

const recommendedPost: Post = {
  id: 42,
  title: 'Post do polecenia',
  excerpt: 'Nagłówek',
  content: [],
  date: '2026-10-01',
  category: 'inne',
  image: '/uploads/post.jpg',
}

describe('SafePostContent', () => {
  it('renders safe formatting and supported custom tags', () => {
    const { container } = render(
      <SafePostContent content="<p><strong>Ważne</strong> <serif>zdanie</serif></p><ciekawostka>Fakt</ciekawostka>" posts={[]} />,
    )

    expect(screen.getByText('Ważne')).toBeInTheDocument()
    expect(container.querySelector('serif')).toHaveTextContent('zdanie')
    expect(container.querySelector('ciekawostka')).toHaveTextContent('Fakt')
  })

  it('removes scripts and inline event handlers', () => {
    const { container } = render(
      <SafePostContent content='<img src="x" onerror="alert(1)"><script>alert(2)</script><p>Treść</p>' posts={[]} />,
    )

    expect(container.querySelector('script')).not.toBeInTheDocument()
    expect(container.querySelector('img')).not.toHaveAttribute('onerror')
    expect(screen.getByText('Treść')).toBeInTheDocument()
  })

  it('rejects javascript links but keeps a safe new-tab link', () => {
    const { container } = render(
      <SafePostContent content='<a href="javascript:alert(1)">niebezpieczny</a><a href="https://example.com" target="_blank" rel="noopener">bezpieczny</a>' posts={[]} />,
    )
    const links = container.querySelectorAll('a')

    expect(links[0]).not.toHaveAttribute('href')
    expect(links[1]).toHaveAttribute('href', 'https://example.com')
    expect(links[1]).toHaveAttribute('target', '_blank')
    expect(links[1]).toHaveAttribute('rel', 'noopener')
  })

  it('renders a recommendation marker as a relative link with the referenced post image and title', () => {
    const { container } = render(
      <SafePostContent content='<p>Wpis</p><polecajka id="42"></polecajka>' posts={[recommendedPost]} />,
    )
    const recommendationLink = container.querySelector('.post-recommendation-link')

    expect(container.querySelector('.post-recommendation-label')).toHaveTextContent('Polecam przeczytać:')
    expect(recommendationLink).toHaveAttribute('href', '#post-42')
    expect(recommendationLink?.querySelector('img')).toHaveAttribute('src', '/uploads/post.jpg')
    expect(recommendationLink).toHaveTextContent('Post do polecenia')
  })

  it('plays a multi-question quiz and shows the consequence of each selected answer', () => {
    const { container } = render(
      <SafePostContent
        content={'<ankieta tytul="Wyprawa"><pytanie tresc="Dokąd idziesz?"><odpowiedz konsekwencja="Spotykasz smoka.">Do lasu</odpowiedz><odpowiedz konsekwencja="Odpoczywasz nad wodą.">Nad jezioro</odpowiedz></pytanie><pytanie tresc="Co robisz dalej?"><odpowiedz konsekwencja="Wracasz do domu.">Zawracam</odpowiedz></pytanie></ankieta>'}
        posts={[]}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Wyprawa' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Nad jezioro' }))
    expect(screen.getByText('Odpoczywasz nad wodą.')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Następne pytanie' }))
    expect(screen.getByText('Co robisz dalej?')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Zawracam' }))
    expect(screen.getByText('Wracasz do domu.')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Zobacz zakończenie' }))
    expect(screen.getByText('Koniec gry — to Twoja historia!')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Zagraj ponownie' }))
    expect(screen.getByText('Dokąd idziesz?')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Nad jezioro' })).toBeEnabled()
    expect(container.querySelector('.post-quiz-complete')).not.toBeVisible()
  })

  it('shows images and selects the most recent tied result, resetting scores on replay', () => {
    const quiz = '<ankieta tytul="Gra"><wstep><img src="/uploads/intro.jpg" alt="Wstęp"><tekst>Zacznij przygodę</tekst></wstep><pytanie tresc="Pierwsze?"><img src="/uploads/pytanie.jpg" alt="Pytanie"><odpowiedz wynik="a" konsekwencja="Tak!">A</odpowiedz><odpowiedz wynik="b">B</odpowiedz></pytanie><pytanie tresc="Drugie?"><odpowiedz wynik="a">A2</odpowiedz><odpowiedz wynik="b">B2</odpowiedz></pytanie><wynik id="a" tytul="Profil A"><opis>Opis A</opis></wynik><wynik id="b" tytul="Profil B"><img src="/uploads/wynik.jpg" alt="Wynik"><opis>Opis B</opis><haslo>Hasło B</haslo></wynik></ankieta>'
    render(<SafePostContent content={quiz} posts={[]} />)

    expect(screen.getByAltText('Wstęp')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Zacznij' }))
    expect(screen.getByAltText('Pytanie')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'A' }))
    expect(screen.getByText('Tak!')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Następne pytanie' }))
    fireEvent.click(screen.getByRole('button', { name: 'B2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zobacz zakończenie' }))
    expect(screen.getByText('Profil B')).toBeVisible()
    expect(screen.getByText('Profil A')).not.toBeVisible()
    expect(screen.getByAltText('Wynik')).toBeVisible()
    expect(screen.getByText('Hasło B')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Zagraj ponownie' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zacznij' }))
    fireEvent.click(screen.getByRole('button', { name: 'A' }))
    fireEvent.click(screen.getByRole('button', { name: 'Następne pytanie' }))
    fireEvent.click(screen.getByRole('button', { name: 'A2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zobacz zakończenie' }))
    expect(screen.getByText('Profil A')).toBeVisible()
    expect(screen.getByText('Profil B')).not.toBeVisible()
  })

  it('loads all quiz images eagerly, including hidden questions and results', () => {
    const originalImage = '/uploads/00000000-0000-0000-0000-000000000001.jpg'
    const quiz = `<ankieta tytul="Gra"><wstep><img src="/uploads/intro.jpg" alt="Wstęp"><tekst>Start</tekst></wstep><pytanie tresc="Pytanie"><img src="${originalImage}" alt="Pytanie"><odpowiedz wynik="a">Tak</odpowiedz></pytanie><wynik id="a" tytul="Wynik"><img src="https://example.com/result.jpg" alt="Wynik"><opis>Opis</opis></wynik></ankieta>`
    const { container } = render(<SafePostContent content={quiz} posts={[]} />)

    const images = container.querySelectorAll<HTMLImageElement>('.post-quiz-image')
    expect(images).toHaveLength(3)
    images.forEach((image) => expect(image).toHaveAttribute('loading', 'eager'))
    expect(images[1]).toHaveAttribute('src', '/uploads/optimized/00000000-0000-0000-0000-000000000001.jpg?variant=content')
    expect(images[1]).not.toBeVisible()
    expect(images[2]).not.toBeVisible()
    fireEvent.error(images[1])
    expect(images[1]).toHaveAttribute('src', originalImage)
  })

  it('uses optimized variants for uploaded content images and falls back to the original', () => {
    const originalImage = '/uploads/00000000-0000-0000-0000-000000000001.jpg'
    const { container } = render(
      <SafePostContent content={`<img src="${originalImage}" alt="Zdjęcie">`} posts={[]} />,
    )
    const image = container.querySelector('img')

    expect(image).toHaveAttribute(
      'src',
      '/uploads/optimized/00000000-0000-0000-0000-000000000001.jpg?variant=content',
    )
    expect(image).toHaveAttribute('loading', 'lazy')

    fireEvent.error(image!)

    expect(image).toHaveAttribute('src', originalImage)
  })

  it('shows a fallback if a referenced post is no longer published', () => {
    render(<SafePostContent content='<polecajka id="99"></polecajka>' posts={[]} />)

    expect(screen.getByText('Ten wpis nie jest już dostępny.')).toBeInTheDocument()
  })
})
