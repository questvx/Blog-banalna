import { useEffect, useState, type FormEvent } from 'react'
import {
  fetchAdminHormoneContent,
  saveAdminHormoneContent,
} from '../../../api/adminHormones'
import {
  applyHormoneContent,
  toHormoneContent,
  type HormoneMood,
} from '../../teasers/hormone/hormoneMoods'
import './AuthorHormoneEditor.css'

function AuthorHormoneEditor() {
  const [moods, setMoods] = useState<HormoneMood[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let isActive = true

    fetchAdminHormoneContent()
      .then(({ moods: savedMoods }) => {
        if (isActive) setMoods(applyHormoneContent(savedMoods))
      })
      .catch((loadError: unknown) => {
        if (isActive) {
          setError(loadError instanceof Error ? loadError.message : 'Nie udało się pobrać treści hormonów.')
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
      const savedContent = await saveAdminHormoneContent(toHormoneContent(moods))
      setMoods(applyHormoneContent(savedContent.moods))
      setNotice('Treści hormonów zostały zapisane.')
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : 'Nie udało się zapisać treści hormonów.')
    } finally {
      setIsSaving(false)
    }
  }

  const updateMood = (moodId: string, update: (mood: HormoneMood) => HormoneMood) => {
    setMoods((current) => current.map((mood) => mood.id === moodId ? update(mood) : mood))
    setNotice('')
  }

  return (
    <section className="author-hormone-editor" aria-labelledby="author-hormone-editor-title">
      <h2 id="author-hormone-editor-title">Treści hormonów</h2>
      <p className="author-hormone-intro">
        Edytuj krótkie opisy widoczne przy nastrojach oraz pełne teksty po wybraniu hormonu.
      </p>

      {error && <p className="author-dashboard-message is-error" role="alert">{error}</p>}
      {notice && <p className="author-dashboard-message is-notice" role="status">{notice}</p>}

      {isLoading ? (
        <p className="author-dashboard-empty" role="status">Pobieram treści hormonów...</p>
      ) : (
        <form className="author-hormone-form" onSubmit={handleSubmit}>
          <div className="author-hormone-list">
            {moods.map((mood, moodIndex) => (
              <details className="author-hormone-mood" key={mood.id} open={moodIndex === 0}>
                <summary>{mood.name}</summary>
                <div className="author-hormone-fields">
                  <label htmlFor={`author-hormone-name-${mood.id}`}>Nazwa</label>
                  <input
                    id={`author-hormone-name-${mood.id}`}
                    required
                    maxLength={100}
                    value={mood.name}
                    onChange={(event) => updateMood(mood.id, (current) => ({
                      ...current,
                      name: event.target.value,
                    }))}
                    disabled={isSaving}
                  />

                  <label htmlFor={`author-hormone-short-${mood.id}`}>Krótki opis</label>
                  <textarea
                    id={`author-hormone-short-${mood.id}`}
                    required
                    maxLength={1000}
                    rows={3}
                    value={mood.shortDescription}
                    onChange={(event) => updateMood(mood.id, (current) => ({
                      ...current,
                      shortDescription: event.target.value,
                    }))}
                    disabled={isSaving}
                  />

                  {mood.sections.map((section, sectionIndex) => (
                    <fieldset className="author-hormone-section" key={`${mood.id}-${sectionIndex}`}>
                      <legend>Treść {sectionIndex + 1}</legend>
                      <label htmlFor={`author-hormone-heading-${mood.id}-${sectionIndex}`}>
                        Nagłówek (opcjonalnie)
                      </label>
                      <input
                        id={`author-hormone-heading-${mood.id}-${sectionIndex}`}
                        maxLength={200}
                        value={section.heading ?? ''}
                        onChange={(event) => updateMood(mood.id, (current) => ({
                          ...current,
                          sections: current.sections.map((currentSection, index) => (
                            index === sectionIndex
                              ? { ...currentSection, heading: event.target.value }
                              : currentSection
                          )),
                        }))}
                        disabled={isSaving}
                      />
                      <label htmlFor={`author-hormone-content-${mood.id}-${sectionIndex}`}>
                        Pełny tekst (Enter oddziela akapity)
                      </label>
                      <textarea
                        id={`author-hormone-content-${mood.id}-${sectionIndex}`}
                        required
                        maxLength={50000}
                        rows={10}
                        value={section.paragraphs.join('\n')}
                        onChange={(event) => updateMood(mood.id, (current) => ({
                          ...current,
                          sections: current.sections.map((currentSection, index) => (
                            index === sectionIndex
                              ? {
                                ...currentSection,
                                paragraphs: event.target.value
                                  .split(/\r?\n/)
                                  .map((paragraph) => paragraph.trim())
                                  .filter(Boolean),
                              }
                              : currentSection
                          )),
                        }))}
                        disabled={isSaving}
                      />
                    </fieldset>
                  ))}
                </div>
              </details>
            ))}
          </div>
          <div className="author-hormone-form-footer">
            <button className="author-dashboard-primary" type="submit" disabled={isSaving || !moods.length}>
              {isSaving ? 'Zapisuję...' : 'Zapisz treści hormonów'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

export default AuthorHormoneEditor
