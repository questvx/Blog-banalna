import { useEffect, useState } from 'react'
import { fetchHormoneContent } from '../../../api/adminHormones'
import TeaserOverlay from '../shared/TeaserOverlay'
import { applyHormoneContent, hormoneMoods } from './hormoneMoods'
import './HormoneOverlay.css'

type HormoneOverlayProps = {
  onClose: () => void
  initialMoodId?: string
}

function HormoneOverlay({ onClose, initialMoodId }: HormoneOverlayProps) {
  const [selectedMoodId, setSelectedMoodId] = useState<string | null>(initialMoodId ?? null)
  const [moods, setMoods] = useState(hormoneMoods)
  const [loadError, setLoadError] = useState('')
  const [isLinkCopied, setIsLinkCopied] = useState(false)
  const [shareError, setShareError] = useState('')
  const selectedMood = moods.find((mood) => mood.id === selectedMoodId) ?? null

  useEffect(() => {
    let isActive = true

    fetchHormoneContent()
      .then(({ moods: savedMoods }) => {
        if (isActive) setMoods(applyHormoneContent(savedMoods))
      })
      .catch((error: unknown) => {
        if (isActive) {
          setLoadError(error instanceof Error ? error.message : 'Nie udało się pobrać treści hormonów.')
        }
      })

    return () => {
      isActive = false
    }
  }, [])

  const handleShareMood = async () => {
    if (!selectedMood) return

    const shareUrl = new URL(window.location.href)
    shareUrl.hash = ''
    shareUrl.searchParams.set('hormon', selectedMood.id)

    try {
      await navigator.clipboard.writeText(shareUrl.toString())
      setIsLinkCopied(true)
      setShareError('')
    } catch {
      setIsLinkCopied(false)
      setShareError('Nie udało się skopiować linku. Sprawdź uprawnienia przeglądarki do schowka.')
    }
  }

  return (
    <TeaserOverlay
      eyebrow="SPRAWDŹ SWOJE HORMONY"
      title="Jaki hormon jest dziś z Tobą?"
      theme="hormone"
      onClose={onClose}
    >
      {loadError && (
        <p className="hormone-content-error" role="alert">
          Nie udało się pobrać zapisanych treści. Wyświetlam wersję domyślną.
        </p>
      )}
      {selectedMood ? (
        <section className="hormone-mood-detail" aria-live="polite" aria-labelledby="hormone-mood-title">
          {selectedMood.image && (
            <img
              className="hormone-mood-image"
              src={selectedMood.image}
              alt={`Ilustracja nastroju: ${selectedMood.name.toLocaleLowerCase('pl-PL')}`}
              decoding="async"
            />
          )}
          <div>
            <h3 id="hormone-mood-title">{selectedMood.name}</h3>
            {selectedMood.sections.map((section, sectionIndex) => (
              <div className="hormone-mood-section" key={`${selectedMood.id}-${sectionIndex}`}>
                {section.heading && <h4>{section.heading}</h4>}
                {section.paragraphs.map((paragraph, paragraphIndex) => (
                  <p key={`${selectedMood.id}-${sectionIndex}-${paragraphIndex}`}>{paragraph}</p>
                ))}
              </div>
            ))}
            <div className="hormone-share-actions">
              <button className="hormone-share-button" type="button" onClick={handleShareMood}>
                Wyślij znajomemu
              </button>
              {isLinkCopied && <p className="hormone-share-success" role="status">Skopiowano link</p>}
              {shareError && <p className="hormone-share-error" role="alert">{shareError}</p>}
            </div>
          </div>
        </section>
      ) : (
        <>
          <p className="hormone-overlay-prompt">Kim jesteś dzisiaj?</p>
          <div className="hormone-mood-grid" role="group" aria-label="Wybierz swój nastrój">
            {moods.map((mood) => (
              <button
                key={mood.id}
                className="hormone-mood-choice"
                type="button"
                onClick={() => {
                  setSelectedMoodId(mood.id)
                  setIsLinkCopied(false)
                  setShareError('')
                }}
              >
                <img className="hormone-mood-choice-image" src={mood.image} alt={mood.name} loading="lazy" decoding="async" />
                <span>{mood.shortDescription}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </TeaserOverlay>
  )
}

export default HormoneOverlay
