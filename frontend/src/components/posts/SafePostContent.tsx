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

type QuizImage = { src: string; alt: string } | null
type QuizQuestion = { text: string; image: QuizImage; answers: Array<{ text: string; consequence: string; resultId: string }> }
type QuizResult = { id: string; title: string; description: string; slogan: string; image: QuizImage }

function quizImageMarkup(image: QuizImage): string {
  return image ? `<img class="post-quiz-image" src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt)}">` : ''
}

function createQuizMarkup(title: string, intro: { text: string; image: QuizImage } | null, questions: QuizQuestion[], results: QuizResult[]): string {
  const questionMarkup = questions.map((question, questionIndex) => {
    const answers = question.answers.map((answer) => (
      `<button class="post-quiz-answer" type="button" data-consequence="${escapeHtml(answer.consequence)}" data-result-id="${escapeHtml(answer.resultId)}">${escapeHtml(answer.text)}</button>`
    )).join('')

    return `<section class="post-quiz-question"${questionIndex === 0 && !intro ? '' : ' hidden'}><span class="post-quiz-counter">Pytanie ${questionIndex + 1} z ${questions.length}</span>${quizImageMarkup(question.image)}<p class="post-quiz-question-text">${escapeHtml(question.text)}</p><div class="post-quiz-answers">${answers}</div><p class="post-quiz-consequence" role="status" hidden></p><button class="post-quiz-next" type="button" hidden>${questionIndex === questions.length - 1 ? 'Zobacz zakończenie' : 'Następne pytanie'}</button></section>`
  }).join('')

  const introduction = intro ? `<div class="post-quiz-intro">${quizImageMarkup(intro.image)}<p>${escapeHtml(intro.text)}</p><button class="post-quiz-start" type="button">Zacznij</button></div>` : ''
  const resultMarkup = results.map((result) => (
    `<article class="post-quiz-result" data-result-id="${escapeHtml(result.id)}" hidden>${quizImageMarkup(result.image)}<h3>${escapeHtml(result.title)}</h3><p>${escapeHtml(result.description)}</p>${result.slogan ? `<p class="post-quiz-slogan">${escapeHtml(result.slogan)}</p>` : ''}</article>`
  )).join('')

  return `<section class="post-quiz" aria-label="${escapeHtml(title)}"><h2>${escapeHtml(title)}</h2>${introduction}${questionMarkup}<div class="post-quiz-complete" role="status" hidden>${results.length ? `${resultMarkup}<p class="post-quiz-result-error" hidden>Nie udało się obliczyć wyniku ankiety.</p>` : 'Koniec gry — to Twoja historia!'}</div><button class="post-quiz-restart" type="button" hidden>Zagraj ponownie</button></section>`
}

function getQuizImage(element: Element): QuizImage {
  const image = Array.from(element.children).find((child) => child.tagName === 'IMG')
  const src = image?.getAttribute('src')
  return src ? { src, alt: image?.getAttribute('alt') ?? '' } : null
}

function SafePostContent({ content, posts }: SafePostContentProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const contentWithRecommendations = content.replace(
    /<polecajka\b[^>]*\bid\s*=\s*(?:"(\d+)"|'(\d+)'|(\d+))[^>]*>(?:\s*<\/polecajka\s*>)?/gi,
    (_match, doubleQuotedId: string | undefined, singleQuotedId: string | undefined, unquotedId: string | undefined) =>
      createRecommendationMarkup(Number(doubleQuotedId ?? singleQuotedId ?? unquotedId), posts),
  )
  const sourceDocument = new DOMParser().parseFromString(contentWithRecommendations, 'text/html')
  sourceDocument.querySelectorAll('ankieta').forEach((quiz) => {
    const introElement = Array.from(quiz.children).find((element) => element.tagName === 'WSTEP')
    const intro = introElement ? {
      text: introElement.querySelector('tekst')?.textContent?.trim() ?? '',
      image: getQuizImage(introElement),
    } : null
    const questions = Array.from(quiz.children)
      .filter((element) => element.tagName === 'PYTANIE')
      .map((question) => ({
        text: question.getAttribute('tresc')?.trim() ?? '',
        image: getQuizImage(question),
        answers: Array.from(question.children)
          .filter((element) => element.tagName === 'ODPOWIEDZ')
          .map((answer) => ({
            text: answer.textContent?.trim() ?? '',
            consequence: answer.getAttribute('konsekwencja')?.trim() ?? '',
            resultId: answer.getAttribute('wynik')?.trim() ?? '',
          })),
      }))
      .filter((question) => question.text && question.answers.length > 0)

    if (questions.length === 0) return

    const results = Array.from(quiz.children)
      .filter((element) => element.tagName === 'WYNIK')
      .map((result) => ({
        id: result.getAttribute('id')?.trim() ?? '',
        title: result.getAttribute('tytul')?.trim() ?? '',
        description: result.querySelector('opis')?.textContent?.trim() ?? '',
        slogan: result.querySelector('haslo')?.textContent?.trim() ?? '',
        image: getQuizImage(result),
      }))
      .filter((result) => result.id && result.title)

    quiz.outerHTML = createQuizMarkup(quiz.getAttribute('tytul')?.trim() || 'Ankieta', intro, questions, results)
  })
  const sanitizedHtml = DOMPurify.sanitize(sourceDocument.body.innerHTML, {
    ADD_TAGS: ['ciekawostka', 'serif'],
    ADD_ATTR: ['target', 'rel', 'data-consequence', 'data-result-id'],
    USE_PROFILES: { html: true },
  })
  const sanitizedDocument = new DOMParser().parseFromString(sanitizedHtml, 'text/html')
  sanitizedDocument.querySelectorAll('img[src]').forEach((image) => {
    const originalImage = image.getAttribute('src')
    if (!originalImage) return

    const isQuizImage = image.classList.contains('post-quiz-image')
    if (isQuizImage) image.setAttribute('loading', 'eager')

    const optimizedImage = getOptimizedImageUrl(originalImage, 'content')
    if (optimizedImage === originalImage) return

    image.setAttribute('data-original-src', originalImage)
    image.setAttribute('src', optimizedImage)
    if (!isQuizImage) image.setAttribute('loading', 'lazy')
  })
  const optimizedHtml = sanitizedDocument.body.innerHTML

  useEffect(() => {
    const contentElement = contentRef.current
    if (!contentElement) return

    const handleQuizClick = (event: Event) => {
      const target = event.target
      if (!(target instanceof HTMLElement)) return

      const startButton = target.closest<HTMLButtonElement>('.post-quiz-start')
      if (startButton) {
        const intro = startButton.closest<HTMLElement>('.post-quiz-intro')
        const firstQuestion = startButton.closest<HTMLElement>('.post-quiz')?.querySelector<HTMLElement>('.post-quiz-question')
        if (intro && firstQuestion) {
          intro.hidden = true
          firstQuestion.hidden = false
        }
        return
      }

      const answerButton = target.closest<HTMLButtonElement>('.post-quiz-answer')
      if (answerButton) {
        const question = answerButton.closest<HTMLElement>('.post-quiz-question')
        const consequence = question?.querySelector<HTMLElement>('.post-quiz-consequence')
        const nextButton = question?.querySelector<HTMLButtonElement>('.post-quiz-next')
        const answers = question?.querySelectorAll<HTMLButtonElement>('.post-quiz-answer')
        if (!question || !consequence || !nextButton || !answers || answerButton.disabled) return

        consequence.textContent = answerButton.dataset.consequence ?? ''
        consequence.hidden = !consequence.textContent
        answers.forEach((answer) => {
          answer.disabled = true
          answer.classList.toggle('is-selected', answer === answerButton)
        })
        nextButton.hidden = false
        return
      }

      const nextButton = target.closest<HTMLButtonElement>('.post-quiz-next')
      if (nextButton) {
        const question = nextButton.closest<HTMLElement>('.post-quiz-question')
        const quiz = nextButton.closest<HTMLElement>('.post-quiz')
        if (!question || !quiz) return

        const questions = Array.from(quiz.querySelectorAll<HTMLElement>('.post-quiz-question'))
        const nextQuestion = questions[questions.indexOf(question) + 1]
        question.hidden = true
        if (nextQuestion) {
          nextQuestion.hidden = false
        } else {
          const complete = quiz.querySelector<HTMLElement>('.post-quiz-complete')
          const restart = quiz.querySelector<HTMLButtonElement>('.post-quiz-restart')
          const results = Array.from(quiz.querySelectorAll<HTMLElement>('.post-quiz-result'))
          if (results.length) {
            const resultIds = new Set(results.map((result) => result.dataset.resultId))
            const selections = Array.from(quiz.querySelectorAll<HTMLButtonElement>('.post-quiz-answer.is-selected'))
              .map((answer) => answer.dataset.resultId)
              .filter((id): id is string => !!id && resultIds.has(id))
            const scores = new Map<string, number>()
            selections.forEach((id) => scores.set(id, (scores.get(id) ?? 0) + 1))
            const max = Math.max(0, ...scores.values())
            const winningId = selections.reverse().find((id) => scores.get(id) === max)
            results.forEach((result) => { result.hidden = result.dataset.resultId !== winningId })
            const resultError = quiz.querySelector<HTMLElement>('.post-quiz-result-error')
            if (resultError) resultError.hidden = !!winningId
          }
          if (complete) complete.hidden = false
          if (restart) restart.hidden = false
        }
        return
      }

      const restartButton = target.closest<HTMLButtonElement>('.post-quiz-restart')
      if (restartButton) {
        const quiz = restartButton.closest<HTMLElement>('.post-quiz')
        if (!quiz) return

        const intro = quiz.querySelector<HTMLElement>('.post-quiz-intro')
        if (intro) intro.hidden = false
        quiz.querySelectorAll<HTMLElement>('.post-quiz-question').forEach((question, index) => {
          question.hidden = index !== 0 || !!intro
          const consequence = question.querySelector<HTMLElement>('.post-quiz-consequence')
          if (consequence) {
            consequence.textContent = ''
            consequence.hidden = true
          }
          question.querySelectorAll<HTMLButtonElement>('.post-quiz-answer').forEach((answer) => {
            answer.disabled = false
            answer.classList.remove('is-selected')
          })
          const nextButton = question.querySelector<HTMLButtonElement>('.post-quiz-next')
          if (nextButton) nextButton.hidden = true
        })
        const complete = quiz.querySelector<HTMLElement>('.post-quiz-complete')
        if (complete) complete.hidden = true
        quiz.querySelectorAll<HTMLElement>('.post-quiz-result').forEach((result) => { result.hidden = true })
        restartButton.hidden = true
      }
    }

    const handleImageError = (event: Event) => {
      const image = event.target
      if (!(image instanceof HTMLImageElement)) return

      const originalImage = image.dataset.originalSrc
      if (!originalImage) return

      delete image.dataset.originalSrc
      image.src = originalImage
    }

    contentElement.addEventListener('error', handleImageError, true)
    contentElement.addEventListener('click', handleQuizClick)
    return () => {
      contentElement.removeEventListener('error', handleImageError, true)
      contentElement.removeEventListener('click', handleQuizClick)
    }
  }, [])

  return <div ref={contentRef} dangerouslySetInnerHTML={{ __html: optimizedHtml }} />
}

export default SafePostContent
