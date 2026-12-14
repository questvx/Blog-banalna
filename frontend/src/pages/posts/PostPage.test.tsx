import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createPost } from '../../test/fixtures'
import PostPage from './PostPage'

function renderPostPage(content = ['Akapit <strong>formatowany</strong>.']) {
  const post = createPost({ title: 'Post do przeczytania', content })

  return render(
    <PostPage
      post={post}
      posts={[post]}
      categories={[]}
      selectedCategories={[]}
      onCategoryChange={vi.fn()}
      onRandomPost={vi.fn()}
      onShowRecommended={vi.fn()}
      showFeaturedOnly={false}
    />,
  )
}

describe('PostPage', () => {
  it('scrolls to the top when a post is opened', () => {
    renderPostPage()

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' })
  })

  it('renders the article and safely formatted body content', () => {
    const { container } = renderPostPage(['Akapit <strong>formatowany</strong>.', '<script>alert(1)</script><p>Bezpieczna treść.</p>'])

    expect(screen.getByRole('heading', { level: 1, name: 'Post do przeczytania' })).toBeInTheDocument()
    expect(screen.getByText('Akapit', { exact: false }).querySelector('strong')).toHaveTextContent('formatowany')
    expect(screen.getByText('Bezpieczna treść.')).toBeInTheDocument()
    expect(container.querySelector('.post-body script')).not.toBeInTheDocument()
  })

  it.each([
    { showFeaturedOnly: false, isPreview: false, label: '← Wróć do wpisów', href: '#najnowsze' },
    { showFeaturedOnly: true, isPreview: false, label: '← Wróć do wpisów', href: '#polecane' },
    { showFeaturedOnly: false, isPreview: true, label: '← Wróć do panelu autorki', href: '/autorka' },
  ])('links back above and below the article to $href', ({ showFeaturedOnly, isPreview, label, href }) => {
    const post = createPost()
    render(
      <PostPage
        post={post}
        posts={[post]}
        categories={[]}
        selectedCategories={[]}
        onCategoryChange={vi.fn()}
        onRandomPost={vi.fn()}
        onShowRecommended={vi.fn()}
        showFeaturedOnly={showFeaturedOnly}
        isPreview={isPreview}
      />,
    )

    const links = screen.getAllByRole('link', { name: label })
    expect(links).toHaveLength(2)
    links.forEach((link) => expect(link).toHaveAttribute('href', href))
    expect(links[1]).toHaveClass('back-link-bottom')
    expect(screen.getByText('Treść wpisu.').compareDocumentPosition(links[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
