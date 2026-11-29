import { useEffect, useState } from 'react'
import { fetchHormoneContent } from '../../../api/adminHormones'
import TeaserOverlay from '../shared/TeaserOverlay'
import { applyHormoneContent, hormoneMoods, type HormoneMood } from './hormoneMoods'
import './HormoneOverlay.css'

type HormoneOverlayProps = {
  onClose: () => void
}

function HormoneOverlay({ onClose }: HormoneOverlayProps) {
  const [selectedMood, setSelectedMood] = useState<HormoneMood | null>(null)
  const [moods, setMoods] = useState(hormoneMoods)
  const [loadError, setLoadError] = useState('')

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
                onClick={() => setSelectedMood(mood)}
              >
                <img className="hormone-mood-choice-image" src={mood.image} alt={mood.name} />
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
