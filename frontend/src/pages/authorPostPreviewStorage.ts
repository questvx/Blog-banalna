import type { Post } from '../data/posts'

export type AuthorPostPreviewData = {
  post: Post
  posts: Post[]
}

const storageKeyPrefix = 'author-post-preview:'

export function createAuthorPostPreviewId(): string {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export function authorPostPreviewStorageKey(id: string): string {
  return `${storageKeyPrefix}${id}`
}

function isPost(value: unknown): value is Post {
  if (typeof value !== 'object' || value === null) return false
  const post = value as Record<string, unknown>
  return typeof post.id === 'number'
    && typeof post.title === 'string'
    && typeof post.excerpt === 'string'
    && Array.isArray(post.content)
    && post.content.every((paragraph) => typeof paragraph === 'string')
    && typeof post.date === 'string'
    && typeof post.category === 'string'
    && typeof post.image === 'string'
}

function isPreviewData(value: unknown): value is AuthorPostPreviewData {
  if (typeof value !== 'object' || value === null) return false
  const preview = value as Record<string, unknown>
  return isPost(preview.post)
    && Array.isArray(preview.posts)
    && preview.posts.every(isPost)
}

export function saveAuthorPostPreview(id: string, preview: AuthorPostPreviewData): void {
  try {
    window.localStorage.setItem(authorPostPreviewStorageKey(id), JSON.stringify(preview))
  } catch {
    throw new Error('Nie udało się zapisać podglądu w pamięci przeglądarki.')
  }
}

export function loadAuthorPostPreview(id: string): AuthorPostPreviewData | null {
  let serialized: string | null
  try {
    serialized = window.localStorage.getItem(authorPostPreviewStorageKey(id))
  } catch {
    throw new Error('Nie udało się odczytać podglądu z pamięci przeglądarki.')
  }

  if (!serialized) return null

  let preview: unknown
  try {
    preview = JSON.parse(serialized)
  } catch {
    throw new Error('Dane podglądu są nieprawidłowe. Otwórz podgląd ponownie z edytora.')
  }

  if (!isPreviewData(preview)) {
    throw new Error('Dane podglądu są nieprawidłowe. Otwórz podgląd ponownie z edytora.')
  }

  return preview
}

export function removeAuthorPostPreview(id: string): void {
  try {
    window.localStorage.removeItem(authorPostPreviewStorageKey(id))
  } catch {
    throw new Error('Nie udało się usunąć niedostępnego podglądu z pamięci przeglądarki.')
  }
}
