export type OptimizedImageVariant = 'thumbnail' | 'card' | 'content'

const UPLOADED_IMAGE_PATH = /^\/uploads\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|gif|webp)$/i

export function getOptimizedImageUrl(imageUrl: string, variant: OptimizedImageVariant): string {
  try {
    const url = new URL(imageUrl, window.location.origin)
    if (url.origin !== window.location.origin) return imageUrl

    const match = UPLOADED_IMAGE_PATH.exec(url.pathname)
    if (!match || match[2].toLowerCase() === 'gif') return imageUrl

    const optimizedUrl = new URL(
      `/uploads/optimized/${match[1].toLowerCase()}.${match[2].toLowerCase()}`,
      window.location.origin,
    )
    optimizedUrl.searchParams.set('variant', variant)
    const scaledVersion = url.searchParams.get('scaled')
    if (scaledVersion) optimizedUrl.searchParams.set('scaled', scaledVersion)
    return `${optimizedUrl.pathname}${optimizedUrl.search}`
  } catch {
    return imageUrl
  }
}
