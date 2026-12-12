import { useEffect, useState, type FormEvent } from 'react'
import { fetchAdminAboutContent, saveAdminAboutContent } from '../../../api/aboutContent'

const MAX_CONTENT_LENGTH = 20000

function AuthorAboutEditor() {
  const [content, setContent] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let isActive = true

    fetchAdminAboutContent()
      .then((result) => {
        if (isActive) setContent(result.content)
      })
      .catch((loadError: unknown) => {
        if (isActive) {
          setError(loadError instanceof Error ? loadError.message : 'Nie udało się pobrać treści strony O mnie.')
        }
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSaving(true)

    try {
      const savedContent = await saveAdminAboutContent(content)
      setContent(savedContent.content)
      setNotice('Treść strony O mnie została zapisana.')
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : 'Nie udało się zapisać treści strony O mnie.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="author-hero-message-editor" aria-labelledby="author-about-editor-title">
      <h2 id="author-about-editor-title">Strona O mnie</h2>
      <p className="author-hero-message-intro">
        Wpisz treść, która będzie widoczna na publicznej stronie O mnie. Enterem oddzielaj akapity.
      </p>

      {error && <p className="author-dashboard-message is-error" role="alert">{error}</p>}
      {notice && <p className="author-dashboard-message is-notice" role="status">{notice}</p>}

      {isLoading ? (
        <p className="author-dashboard-empty" role="status">Pobieram treść strony O mnie...</p>
      ) : (
        <form className="author-hero-message-form" onSubmit={handleSubmit}>
          <label htmlFor="author-about-content">Treść strony O mnie</label>
          <textarea
            id="author-about-content"
            required
            maxLength={MAX_CONTENT_LENGTH}
            rows={14}
            value={content}
            onChange={(event) => {
              setContent(event.target.value)
              setNotice('')
            }}
            disabled={isSaving}
          />
          <div className="author-hero-message-form-footer">
            <span>{content.length} / {MAX_CONTENT_LENGTH} znaków</span>
            <button className="author-dashboard-primary" type="submit" disabled={isSaving || !content.trim()}>
              {isSaving ? 'Zapisuję...' : 'Zapisz treść O mnie'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

export default AuthorAboutEditor
