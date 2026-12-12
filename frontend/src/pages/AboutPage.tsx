import { useEffect, useState } from 'react'
import { fetchAboutContent } from '../api/aboutContent'
import './InfoPages.css'

function AboutPage() {
  const [content, setContent] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isActive = true

    fetchAboutContent()
      .then((result) => {
        if (isActive) setContent(result.content)
      })
      .catch((loadError: unknown) => {
        if (isActive) {
          setError(loadError instanceof Error ? loadError.message : 'Nie udało się pobrać treści strony.')
        }
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  return (
    <main className="info-page">
      <article className="info-page-content">
        <p className="info-page-eyebrow">banalna... i tyle</p>
        <h1>O mnie</h1>
        {isLoading ? (
          <p className="info-page-message" role="status">Ładuję treść...</p>
        ) : error ? (
          <p className="info-page-message is-error" role="alert">{error}</p>
        ) : content.trim() ? (
          <div className="info-page-copy">{content}</div>
        ) : (
          <p className="info-page-message">Treść tej strony nie została jeszcze dodana.</p>
        )}
      </article>
    </main>
  )
}

export default AboutPage
