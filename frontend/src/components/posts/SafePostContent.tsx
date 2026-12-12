import DOMPurify from 'dompurify'
import { useEffect, useRef } from 'react'
import type { Post } from '../../data/posts'
import { getOptimizedImageUrl } from '../../data/optimizedImages'

type SafePostContentProps = {
  content: string
  posts: Post[]
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character)
}

function createRecommendationMarkup(postId: number, posts: Post[]): string {
  const post = posts.find((candidate) => candidate.id === postId)
  if (!post) {
    return '<div class="post-recommendation post-recommendation-unavailable"><span class="post-recommendation-label">Rzuć okiem też na:</span><span>Ten wpis nie jest już dostępny.</span></div>'
  }

  const optimizedImage = getOptimizedImageUrl(post.image, 'card')
  const originalImageAttribute = optimizedImage === post.image ? '' : ` data-original-src="${escapeHtml(post.image)}"`
  return `<div class="post-recommendation"><span class="post-recommendation-label">Polecam przeczytać:</span><a class="post-recommendation-link" href="#post-${post.id}"><img class="post-recommendation-image" src="${escapeHtml(optimizedImage)}"${originalImageAttribute} alt=""><span class="post-recommendation-title">${escapeHtml(post.title)}</span></a></div>`
}

function SafePostContent({ content, posts }: SafePostContentProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const contentWithRecommendations = content.replace(
    /<polecajka\b[^>]*\bid\s*=\s*(?:"(\d+)"|'(\d+)'|(\d+))[^>]*>(?:\s*<\/polecajka\s*>)?/gi,
    (_match, doubleQuotedId: string | undefined, singleQuotedId: string | undefined, unquotedId: string | undefined) =>
      createRecommendationMarkup(Number(doubleQuotedId ?? singleQuotedId ?? unquotedId), posts),
  )
  const sanitizedHtml = DOMPurify.sanitize(contentWithRecommendations, {
    ADD_TAGS: ['ciekawostka', 'serif'],
    ADD_ATTR: ['target', 'rel'],
    USE_PROFILES: { html: true },
  })
  const sanitizedDocument = new DOMParser().parseFromString(sanitizedHtml, 'text/html')
  sanitizedDocument.querySelectorAll('img[src]').forEach((image) => {
    const originalImage = image.getAttribute('src')
    if (!originalImage) return

    const optimizedImage = getOptimizedImageUrl(originalImage, 'content')
    if (optimizedImage === originalImage) return

    image.setAttribute('data-original-src', originalImage)
    image.setAttribute('src', optimizedImage)
    image.setAttribute('loading', 'lazy')
  })
  const optimizedHtml = sanitizedDocument.body.innerHTML

  useEffect(() => {
    const contentElement = contentRef.current
    if (!contentElement) return

    const handleImageError = (event: Event) => {
      const image = event.target
      if (!(image instanceof HTMLImageElement)) return

      const originalImage = image.dataset.originalSrc
      if (!originalImage) return

      delete image.dataset.originalSrc
      image.src = originalImage
    }

    contentElement.addEventListener('error', handleImageError, true)
    return () => contentElement.removeEventListener('error', handleImageError, true)
  }, [])

  return <div ref={contentRef} dangerouslySetInnerHTML={{ __html: optimizedHtml }} />
}

export default SafePostContent
