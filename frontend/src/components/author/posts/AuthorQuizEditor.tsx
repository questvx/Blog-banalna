import { useEffect, useRef, useState } from 'react'
import './AuthorQuizEditor.css'

type Answer = { text: string; consequence: string; resultId: string }
type Question = { text: string; image: string; answers: Answer[] }
type Result = { id: string; title: string; description: string; slogan: string; image: string }

const emptyAnswer = (): Answer => ({ text: '', consequence: '', resultId: '' })
const emptyQuestion = (): Question => ({ text: '', image: '', answers: [emptyAnswer(), emptyAnswer()] })

function escapeHtml(value: string): string {
  const characters: Record<string, string> = {
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    '\n': '&#10;', '\r': '&#13;',
  }
  return value.replace(/[&<>"'\n\r]/g, (character) => characters[character])
}

function imageTag(url: string): string {
  const value = url.trim()
  if (!value) return ''
  const parsed = new URL(value, window.location.origin)
  const src = parsed.origin === window.location.origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : value
  return `<img src="${escapeHtml(src)}" alt="">`
}

function validImageUrl(url: string): boolean {
  const value = url.trim()
  if (!value) return true
  if (value.startsWith('/') && !value.startsWith('//')) return true
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

type AuthorQuizEditorProps = {
  open: boolean
  onClose: () => void
}

function AuthorQuizEditor({ open, onClose }: AuthorQuizEditorProps) {
  const [title, setTitle] = useState('')
  const [intro, setIntro] = useState('')
  const [introImage, setIntroImage] = useState('')
  const [questions, setQuestions] = useState<Question[]>([emptyQuestion()])
  const [results, setResults] = useState<Result[]>([])
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const nextId = useRef(1)
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement
    titleRef.current?.focus()
    return () => {
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [open])

  const changed = () => {
    setCopied(false)
    setError('')
  }

  const updateQuestion = (index: number, patch: Partial<Question>) => {
    setQuestions((current) => current.map((question, i) => i === index ? { ...question, ...patch } : question))
    changed()
  }

  const updateAnswer = (questionIndex: number, answerIndex: number, patch: Partial<Answer>) => {
    setQuestions((current) => current.map((question, i) => i === questionIndex
      ? { ...question, answers: question.answers.map((answer, j) => j === answerIndex ? { ...answer, ...patch } : answer) }
      : question))
    changed()
  }

  const updateResult = (index: number, patch: Partial<Result>) => {
    setResults((current) => current.map((result, i) => i === index ? { ...result, ...patch } : result))
    changed()
  }

  const copyQuiz = async () => {
    if (!title.trim() || questions.some((question) => !question.text.trim() || question.answers.some((answer) => !answer.text.trim()))) {
      setError('Uzupełnij tytuł ankiety oraz treść każdego pytania i odpowiedzi.')
      return
    }
    if (results.some((result) => !result.title.trim() || !result.description.trim())) {
      setError('Uzupełnij tytuł i opis każdego wyniku.')
      return
    }
    if (results.length && questions.some((question) => question.answers.some((answer) => !results.some((result) => result.id === answer.resultId)))) {
      setError('Przypisz każdą odpowiedź do jednego z wyników.')
      return
    }
    if (![introImage, ...questions.map((question) => question.image), ...results.map((result) => result.image)].every(validImageUrl)) {
      setError('Adres zdjęcia musi zaczynać się od /, http:// lub https://.')
      return
    }

    const introduction = intro.trim() || introImage.trim()
      ? `<wstep>${imageTag(introImage)}<tekst>${escapeHtml(intro.trim())}</tekst></wstep>` : ''
    const questionMarkup = questions.map((question) => (
      `<pytanie tresc="${escapeHtml(question.text.trim())}">${imageTag(question.image)}${question.answers.map((answer) => (
        `<odpowiedz konsekwencja="${escapeHtml(answer.consequence.trim())}"${results.length ? ` wynik="${answer.resultId}"` : ''}>${escapeHtml(answer.text.trim())}</odpowiedz>`
      )).join('')}</pytanie>`
    )).join('')
    const resultMarkup = results.map((result) => (
      `<wynik id="${result.id}" tytul="${escapeHtml(result.title.trim())}">${imageTag(result.image)}<opis>${escapeHtml(result.description.trim())}</opis><haslo>${escapeHtml(result.slogan.trim())}</haslo></wynik>`
    )).join('')

    try {
      await navigator.clipboard.writeText(`<ankieta tytul="${escapeHtml(title.trim())}">${introduction}${questionMarkup}${resultMarkup}</ankieta>`)
      setCopied(true)
      setError('')
    } catch {
      setCopied(false)
      setError('Nie udało się skopiować ankiety. Sprawdź uprawnienia przeglądarki do schowka.')
    }
  }

  if (!open) return null

  return (
    <div className="author-quiz-backdrop">
      <section className="author-quiz-editor" role="dialog" aria-modal="true" aria-labelledby="author-quiz-title" onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose()
        }
      }}>
        <div className="author-editor-heading">
          <h2 id="author-quiz-title">Kreator ankiety</h2>
          <button className="author-editor-close" type="button" aria-label="Zamknij kreator ankiety" onClick={onClose}>×</button>
        </div>
        <p>Wpisz adres zdjęcia skopiowany z zakładki „Wgrane zdjęcia”. Zdjęcia i wstęp są opcjonalne.</p>
        <label htmlFor="quiz-title">Tytuł ankiety</label>
        <input id="quiz-title" ref={titleRef} value={title} onChange={(event) => { setTitle(event.target.value); changed() }} />
        <label htmlFor="quiz-intro">Wstęp (opcjonalny)</label>
        <textarea id="quiz-intro" rows={3} value={intro} onChange={(event) => { setIntro(event.target.value); changed() }} />
        <label htmlFor="quiz-intro-image">Adres zdjęcia we wstępie (opcjonalny)</label>
        <input id="quiz-intro-image" value={introImage} onChange={(event) => { setIntroImage(event.target.value); changed() }} />
        <h3>Pytania</h3>
        {questions.map((question, questionIndex) => (
          <fieldset key={questionIndex}>
            <legend>Pytanie {questionIndex + 1}</legend>
            <label htmlFor={`quiz-question-${questionIndex}`}>Treść pytania</label>
            <textarea id={`quiz-question-${questionIndex}`} rows={2} value={question.text} onChange={(event) => updateQuestion(questionIndex, { text: event.target.value })} />
            <label htmlFor={`quiz-question-image-${questionIndex}`}>Adres zdjęcia pytania (opcjonalny)</label>
            <input id={`quiz-question-image-${questionIndex}`} value={question.image} onChange={(event) => updateQuestion(questionIndex, { image: event.target.value })} />
            {question.answers.map((answer, answerIndex) => (
              <div className="author-quiz-answer" key={answerIndex}>
                <label htmlFor={`quiz-answer-${questionIndex}-${answerIndex}`}>Odpowiedź {answerIndex + 1}</label>
                <input id={`quiz-answer-${questionIndex}-${answerIndex}`} value={answer.text} onChange={(event) => updateAnswer(questionIndex, answerIndex, { text: event.target.value })} />
                <label htmlFor={`quiz-consequence-${questionIndex}-${answerIndex}`}>Reakcja po odpowiedzi (opcjonalna)</label>
                <textarea id={`quiz-consequence-${questionIndex}-${answerIndex}`} rows={2} value={answer.consequence} onChange={(event) => updateAnswer(questionIndex, answerIndex, { consequence: event.target.value })} />
                {results.length > 0 && (
                  <>
                    <label htmlFor={`quiz-answer-result-${questionIndex}-${answerIndex}`}>Punkt dla wyniku</label>
                    <select id={`quiz-answer-result-${questionIndex}-${answerIndex}`} value={answer.resultId} onChange={(event) => updateAnswer(questionIndex, answerIndex, { resultId: event.target.value })}>
                      <option value="">Wybierz wynik</option>
                      {results.map((result, index) => <option key={result.id} value={result.id}>{result.title || `Wynik ${index + 1}`}</option>)}
                    </select>
                  </>
                )}
                <button type="button" disabled={question.answers.length <= 1} onClick={() => updateQuestion(questionIndex, { answers: question.answers.filter((_, index) => index !== answerIndex) })}>Usuń odpowiedź</button>
              </div>
            ))}
            <button type="button" onClick={() => updateQuestion(questionIndex, { answers: [...question.answers, emptyAnswer()] })}>Dodaj odpowiedź</button>
            <button type="button" disabled={questions.length <= 1} onClick={() => { setQuestions((current) => current.filter((_, index) => index !== questionIndex)); changed() }}>Usuń pytanie</button>
          </fieldset>
        ))}
        <button type="button" onClick={() => { setQuestions((current) => [...current, emptyQuestion()]); changed() }}>Dodaj pytanie</button>
        <h3>Wyniki końcowe (opcjonalne)</h3>
        <p>Każda odpowiedź daje punkt jednemu wynikowi. Przy remisie wygrywa ten wskazany najpóźniej.</p>
        {results.map((result, index) => (
          <fieldset key={result.id}>
            <legend>Wynik {index + 1}</legend>
            <label htmlFor={`quiz-result-title-${result.id}`}>Tytuł wyniku</label>
            <input id={`quiz-result-title-${result.id}`} value={result.title} onChange={(event) => updateResult(index, { title: event.target.value })} />
            <label htmlFor={`quiz-result-description-${result.id}`}>Opis wyniku</label>
            <textarea id={`quiz-result-description-${result.id}`} rows={3} value={result.description} onChange={(event) => updateResult(index, { description: event.target.value })} />
            <label htmlFor={`quiz-result-slogan-${result.id}`}>Hasło wyniku (opcjonalne)</label>
            <input id={`quiz-result-slogan-${result.id}`} value={result.slogan} onChange={(event) => updateResult(index, { slogan: event.target.value })} />
            <label htmlFor={`quiz-result-image-${result.id}`}>Adres zdjęcia wyniku (opcjonalny)</label>
            <input id={`quiz-result-image-${result.id}`} value={result.image} onChange={(event) => updateResult(index, { image: event.target.value })} />
            <button type="button" onClick={() => {
              setResults((current) => current.filter((item) => item.id !== result.id))
              setQuestions((current) => current.map((question) => ({ ...question, answers: question.answers.map((answer) => answer.resultId === result.id ? { ...answer, resultId: '' } : answer) })))
              changed()
            }}>Usuń wynik</button>
          </fieldset>
        ))}
        <button type="button" onClick={() => {
          setResults((current) => [...current, { id: String(nextId.current++), title: '', description: '', slogan: '', image: '' }])
          changed()
        }}>Dodaj wynik</button>
        {error && <p className="author-quiz-error" role="alert">{error}</p>}
        <div className="author-quiz-actions">
          <button type="button" onClick={onClose}>Wróć do wpisu</button>
          <button className="author-quiz-copy" type="button" onClick={copyQuiz}>{copied ? 'Skopiowano znacznik ankiety' : 'Kopiuj znacznik ankiety'}</button>
        </div>
        <p>Wklej skopiowany znacznik w treści wpisu.</p>
      </section>
    </div>
  )
}

export default AuthorQuizEditor
