import { useEffect, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import { deleteAdminPost, fetchAdminPosts, saveAdminPost, type AuthorPost } from '../../../api/adminPosts'
import {
  deleteAdminCuriosity,
  fetchAdminCuriosities,
  saveAdminCuriosity,
  type AdminCuriosity,
  type CuriosityInput,
} from '../../../api/adminCuriosities'
import {
  addDaysToDate,
  fetchAdminHoroscopes,
  getCurrentHoroscopeWeekStart,
  saveAdminHoroscope,
  type AdminHoroscopeWeek,
  type HoroscopeTexts,
} from '../../../api/adminHoroscopes'
import type { AuthorSession } from '../../../api/auth'
import type { Post } from '../../../data/posts'
import AuthorPostFilters, { type FeaturedFilter, type PostDateSort } from '../posts/AuthorPostFilters'
import AuthorHeroMessageEditor from '../hero-message/AuthorHeroMessageEditor'
import AuthorAboutEditor from '../about/AuthorAboutEditor'
import AuthorHormoneEditor from '../hormones/AuthorHormoneEditor'
import AuthorPostEditor from '../posts/AuthorPostEditor'
import AuthorHoroscopeEditor from '../horoscopes/AuthorHoroscopeEditor'
import AuthorHoroscopeList from '../horoscopes/AuthorHoroscopeList'
import AuthorUploadedImages from '../media/AuthorUploadedImages'
import AuthorPostList, { type AuthorListEntry } from '../posts/AuthorPostList'
import AuthorCuriosityEditor from '../curiosities/AuthorCuriosityEditor'
import {
  authorCategories,
  authorPostFormToInput,
  authorPostToForm,
  createEmptyAuthorPostForm,
  type AuthorPostForm,
} from '../posts/authorPostForm'
import './AuthorDashboard.css'

type AuthorDashboardProps = {
  session: AuthorSession
  error: string
  onLogout: () => void
  isLoggingOut: boolean
  onPreviewPost: (post: Post, posts: Post[]) => string
  onUpdatePostPreview: (id: string, post: Post, posts: Post[]) => void
}

const uploadedImagesPath = '/autorka/wgrane-zdjecia'
const dashboardTabs = ['posts', 'heroMessage', 'about', 'horoscope', 'hormones', 'images'] as const
type DashboardTab = (typeof dashboardTabs)[number]
const INITIAL_HOROSCOPE_WEEKS = 12
const curiosityCategory = 'ciekawostka'
const dashboardTabLabels: Record<DashboardTab, string> = {
  posts: 'Posty',
  horoscope: 'Horoskopy',
  hormones: 'Hormony',
  about: 'O mnie',
  heroMessage: 'Wiadomość',
  images: 'Wgrane zdjęcia',
}

function getInitialDashboardTab(): DashboardTab {
  if (window.location.pathname === uploadedImagesPath) return 'images'

  const requestedTab = new URLSearchParams(window.location.search).get('tab')
  if (requestedTab === 'horoscope' || requestedTab === 'heroMessage'
    || requestedTab === 'hormones' || requestedTab === 'about') return requestedTab
  return 'posts'
}

function AuthorDashboard({
  session,
  error: sessionError,
  onLogout,
  isLoggingOut,
  onPreviewPost,
  onUpdatePostPreview,
}: AuthorDashboardProps) {
  const isUploadedImagesPage = window.location.pathname === uploadedImagesPath
  const [activeTab, setActiveTab] = useState<DashboardTab>(getInitialDashboardTab)
  const [posts, setPosts] = useState<AuthorPost[]>([])
  const [curiosities, setCuriosities] = useState<AdminCuriosity[]>([])
  const [form, setForm] = useState<AuthorPostForm>(createEmptyAuthorPostForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isCuriosityEditorOpen, setIsCuriosityEditorOpen] = useState(false)
  const [editingCuriosity, setEditingCuriosity] = useState<AdminCuriosity | null>(null)
  const [isCuriositySaving, setIsCuriositySaving] = useState(false)
  const [curiosityError, setCuriosityError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isCuriosityLoading, setIsCuriosityLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [deletingCuriosityId, setDeletingCuriosityId] = useState<number | null>(null)
  const [horoscopes, setHoroscopes] = useState<AdminHoroscopeWeek[]>([])
  const [horoscopeLoadingError, setHoroscopeLoadingError] = useState('')
  const [horoscopeSaveError, setHoroscopeSaveError] = useState('')
  const [isHoroscopeLoading, setIsHoroscopeLoading] = useState(true)
  const [isHoroscopeSaving, setIsHoroscopeSaving] = useState(false)
  const [editingHoroscopeWeek, setEditingHoroscopeWeek] = useState<string | null>(null)
  const [horoscopeWeekCount, setHoroscopeWeekCount] = useState(INITIAL_HOROSCOPE_WEEKS)
  const [selectedCategory, setSelectedCategory] = useState('ALL')
  const [featuredFilter, setFeaturedFilter] = useState<FeaturedFilter>('ALL')
  const [dateSort, setDateSort] = useState<PostDateSort>('NEWEST')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const filteredPosts = [...posts]
    .filter((post) => selectedCategory === 'ALL' || post.category === selectedCategory)
    .filter((post) => featuredFilter === 'ALL'
      || (featuredFilter === 'FEATURED' ? post.featured : !post.featured))
    .sort((first, second) => dateSort === 'NEWEST'
      ? second.date.localeCompare(first.date)
      : first.date.localeCompare(second.date))

  const filteredCuriosities = selectedCategory === 'ALL' || selectedCategory === curiosityCategory
    ? curiosities
    : []
  const authorListEntries: AuthorListEntry[] = [
    ...(featuredFilter === 'FEATURED' ? [] : filteredCuriosities.map((curiosity) => ({
      type: 'CURIOSITY' as const,
      curiosity,
    }))),
    ...filteredPosts.map((post) => ({ type: 'POST' as const, post })),
  ].sort((first, second) => {
    const firstDate = first.type === 'POST' ? first.post.date : first.curiosity.createdAt.slice(0, 10)
    const secondDate = second.type === 'POST' ? second.post.date : second.curiosity.createdAt.slice(0, 10)
    return dateSort === 'NEWEST'
      ? secondDate.localeCompare(firstDate)
      : firstDate.localeCompare(secondDate)
  })

  useEffect(() => {
    fetchAdminPosts()
      .then(setPosts)
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Nie udało się pobrać wpisów.')
      })
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    fetchAdminCuriosities()
      .then(setCuriosities)
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Nie udało się pobrać ciekawostek.')
      })
      .finally(() => setIsCuriosityLoading(false))
  }, [])

  useEffect(() => {
    fetchAdminHoroscopes()
      .then(setHoroscopes)
      .catch((loadError: unknown) => {
        setHoroscopeLoadingError(loadError instanceof Error ? loadError.message : 'Nie udało się pobrać horoskopów.')
      })
      .finally(() => setIsHoroscopeLoading(false))
  }, [])

  const horoscopeWeeks = useMemo(() => {
    const weeks = new Set(horoscopes.map(({ weekStart }) => weekStart))
    let weekStart = getCurrentHoroscopeWeekStart()
    for (let index = 0; index < horoscopeWeekCount; index += 1) {
      weeks.add(weekStart)
      weekStart = addDaysToDate(weekStart, 7)
    }
    return [...weeks].sort()
  }, [horoscopes, horoscopeWeekCount])

  const updateForm = <K extends keyof AuthorPostForm>(key: K, value: AuthorPostForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const openNewPost = () => {
    setForm(createEmptyAuthorPostForm())
    setEditingId(null)
    setIsFormOpen(true)
    setError('')
    setNotice('')
  }

  const openNewCuriosity = () => {
    setEditingCuriosity(null)
    setIsCuriosityEditorOpen(true)
    setCuriosityError('')
    setError('')
    setNotice('')
  }

  const openEditCuriosity = (curiosity: AdminCuriosity) => {
    setEditingCuriosity(curiosity)
    setIsCuriosityEditorOpen(true)
    setCuriosityError('')
    setError('')
    setNotice('')
  }

  const closeCuriosityEditor = () => {
    setIsCuriosityEditorOpen(false)
    setEditingCuriosity(null)
  }

  const openEditPost = (post: AuthorPost) => {
    setForm(authorPostToForm(post))
    setEditingId(post.id)
    setIsFormOpen(true)
    setError('')
    setNotice('')
  }

  const closeForm = () => {
    setIsFormOpen(false)
    setEditingId(null)
  }

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSaving(true)

    try {
      const savedPost = await saveAdminPost(editingId, authorPostFormToInput(form))
      setPosts((current) => editingId === null
        ? [savedPost, ...current]
        : current.map((post) => post.id === savedPost.id ? savedPost : post))
      setNotice(editingId === null ? 'Wpis został dodany.' : 'Zmiany zostały zapisane.')
      closeForm()
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : 'Nie udało się zapisać wpisu.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveCuriosity = async (curiosity: CuriosityInput) => {
    setCuriosityError('')
    setNotice('')
    setIsCuriositySaving(true)

    try {
      const savedCuriosity = await saveAdminCuriosity(editingCuriosity?.id ?? null, curiosity)
      setCuriosities((current) => editingCuriosity === null
        ? [savedCuriosity, ...current]
        : current.map((item) => item.id === savedCuriosity.id ? savedCuriosity : item))
      setNotice(editingCuriosity === null
        ? 'Ciekawostka została dodana.'
        : 'Zmiany ciekawostki zostały zapisane.')
      closeCuriosityEditor()
    } catch (saveError: unknown) {
      setCuriosityError(saveError instanceof Error ? saveError.message : 'Nie udało się zapisać ciekawostki.')
    } finally {
      setIsCuriositySaving(false)
    }
  }

  const handleDeleteCuriosity = async (curiosity: AdminCuriosity) => {
    if (!window.confirm(`Czy na pewno usunąć ciekawostkę „${curiosity.title}”? Tej operacji nie można cofnąć.`)) return
    setError('')
    setNotice('')
    setDeletingCuriosityId(curiosity.id)

    try {
      await deleteAdminCuriosity(curiosity.id)
      setCuriosities((current) => current.filter((item) => item.id !== curiosity.id))
      if (editingCuriosity?.id === curiosity.id) closeCuriosityEditor()
      setNotice('Ciekawostka została usunięta.')
    } catch (deleteError: unknown) {
      setError(deleteError instanceof Error ? deleteError.message : 'Nie udało się usunąć ciekawostki.')
    } finally {
      setDeletingCuriosityId(null)
    }
  }

  const handleDelete = async (post: AuthorPost) => {
    if (!window.confirm(`Czy na pewno usunąć wpis „${post.title}”? Tej operacji nie można cofnąć.`)) return
    setError('')
    setNotice('')
    setDeletingId(post.id)

    try {
      await deleteAdminPost(post.id)
      setPosts((current) => current.filter((item) => item.id !== post.id))
      if (editingId === post.id) closeForm()
      setNotice('Wpis został usunięty.')
    } catch (deleteError: unknown) {
      setError(deleteError instanceof Error ? deleteError.message : 'Nie udało się usunąć wpisu.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleSaveHoroscope = async (signs: HoroscopeTexts) => {
    if (!editingHoroscopeWeek) return
    setHoroscopeSaveError('')
    setNotice('')
    setIsHoroscopeSaving(true)

    try {
      const savedHoroscope = await saveAdminHoroscope(editingHoroscopeWeek, signs)
      setHoroscopes((current) => [
        ...current.filter((week) => week.weekStart !== savedHoroscope.weekStart),
        savedHoroscope,
      ])
      setNotice('Horoskop tygodniowy został zapisany.')
      setEditingHoroscopeWeek(null)
    } catch (saveError: unknown) {
      setHoroscopeSaveError(saveError instanceof Error ? saveError.message : 'Nie udało się zapisać horoskopu.')
    } finally {
      setIsHoroscopeSaving(false)
    }
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = dashboardTabs.indexOf(activeTab)
    let nextIndex: number

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (currentIndex + 1) % dashboardTabs.length
        break
      case 'ArrowLeft':
        nextIndex = (currentIndex - 1 + dashboardTabs.length) % dashboardTabs.length
        break
      case 'Home':
        nextIndex = 0
        break
      case 'End':
        nextIndex = dashboardTabs.length - 1
        break
      default:
        return
    }

    event.preventDefault()
    const nextTab = dashboardTabs[nextIndex]
    if (isUploadedImagesPage && nextTab !== 'images') {
      window.location.href = `/autorka?tab=${nextTab}`
      return
    }
    if (nextTab === 'images' && !isUploadedImagesPage) {
      window.location.href = uploadedImagesPath
      return
    }
    setActiveTab(nextTab)
    event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[nextIndex]?.focus()
  }

  const handleTabChange = (tab: DashboardTab) => {
    if (tab === 'images') {
      if (!isUploadedImagesPage) window.location.href = uploadedImagesPath
      return
    }
    if (isUploadedImagesPage) {
      window.location.href = `/autorka?tab=${tab}`
      return
    }
    setActiveTab(tab)
  }

  return (
    <main className="author-dashboard-page">
      <header className="author-dashboard-header">
        <a className="author-dashboard-wordmark" href="/">banalna... i tyle</a>
        <div className="author-dashboard-account">
          <span>Zalogowano jako <strong>{session.username}</strong></span>
          <button type="button" className="author-dashboard-logout" onClick={onLogout} disabled={isLoggingOut}>
            {isLoggingOut ? 'Wylogowywanie...' : 'Wyloguj'}
          </button>
        </div>
      </header>

      <section className="author-dashboard-content" aria-labelledby="author-dashboard-title">
        <div className="author-dashboard-title-row">
          <div>
            <p className="author-login-eyebrow">Panel autorki</p>
            <h1 id="author-dashboard-title">{isUploadedImagesPage ? 'Wgrane zdjęcia' : dashboardTabLabels[activeTab]}</h1>
          </div>
          {!isUploadedImagesPage && activeTab === 'posts' && (
            <div className="author-dashboard-actions">
              <button className="author-dashboard-primary" type="button" onClick={openNewPost}>+ Nowy wpis</button>
              <button className="author-dashboard-secondary" type="button" onClick={openNewCuriosity}>+ Nowa ciekawostka</button>
            </div>
          )}
        </div>

        <div className="author-dashboard-tabs" role="tablist" aria-label="Sekcje panelu autorki" onKeyDown={handleTabKeyDown}>
          <button
            id="author-tab-posts"
            className="author-dashboard-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === 'posts'}
            aria-controls="author-tabpanel"
            tabIndex={activeTab === 'posts' ? 0 : -1}
            onClick={() => handleTabChange('posts')}
          >
            Posty
          </button>
          <button
            id="author-tab-heroMessage"
            className="author-dashboard-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === 'heroMessage'}
            aria-controls="author-tabpanel"
            tabIndex={activeTab === 'heroMessage' ? 0 : -1}
            onClick={() => handleTabChange('heroMessage')}
          >
            Powitanie
          </button>
          <button
            id="author-tab-about"
            className="author-dashboard-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === 'about'}
            aria-controls="author-tabpanel"
            tabIndex={activeTab === 'about' ? 0 : -1}
            onClick={() => handleTabChange('about')}
          >
            O mnie
          </button>
          <button
            id="author-tab-horoscope"
            className="author-dashboard-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === 'horoscope'}
            aria-controls="author-tabpanel"
            tabIndex={activeTab === 'horoscope' ? 0 : -1}
            onClick={() => handleTabChange('horoscope')}
          >
            Horoskopy
          </button>
          <button
            id="author-tab-hormones"
            className="author-dashboard-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === 'hormones'}
            aria-controls="author-tabpanel"
            tabIndex={activeTab === 'hormones' ? 0 : -1}
            onClick={() => handleTabChange('hormones')}
          >
            Hormony
          </button>
          <a
            id="author-tab-images"
            className="author-dashboard-tab author-dashboard-tab-link"
            href={uploadedImagesPath}
            role="tab"
            aria-selected={activeTab === 'images'}
            aria-controls="author-tabpanel"
            tabIndex={activeTab === 'images' ? 0 : -1}
          >
            Wgrane zdjęcia
          </a>
        </div>

        {!isUploadedImagesPage && (error || sessionError) && <p className="author-dashboard-message is-error" role="alert">{error || sessionError}</p>}
        {!isUploadedImagesPage && notice && <p className="author-dashboard-message is-notice" role="status">{notice}</p>}

        {!isUploadedImagesPage && activeTab === 'horoscope' && horoscopeLoadingError && (
          <p className="author-dashboard-message is-error" role="alert">{horoscopeLoadingError}</p>
        )}
        {!isUploadedImagesPage && activeTab === 'horoscope' && horoscopeSaveError && (
          <p className="author-dashboard-message is-error" role="alert">{horoscopeSaveError}</p>
        )}

        <div
          className="author-dashboard-tabpanel"
          id="author-tabpanel"
          role="tabpanel"
          aria-labelledby={`author-tab-${activeTab}`}
          tabIndex={0}
        >
          {isUploadedImagesPage ? (
            <AuthorUploadedImages />
          ) : activeTab === 'posts' ? (
            isLoading || isCuriosityLoading ? (
              <p className="author-dashboard-empty" role="status">Pobieram wpisy i ciekawostki...</p>
            ) : (
              <>
                <AuthorPostFilters
                  categories={[...authorCategories, curiosityCategory]}
                  totalCount={posts.length + curiosities.length}
                  resultCount={authorListEntries.length}
                  selectedCategory={selectedCategory}
                  featuredFilter={featuredFilter}
                  dateSort={dateSort}
                  onCategoryChange={setSelectedCategory}
                  onFeaturedFilterChange={setFeaturedFilter}
                  onDateSortChange={setDateSort}
                />
                <AuthorPostList
                  entries={authorListEntries}
                  deletingId={deletingId}
                  deletingCuriosityId={deletingCuriosityId}
                  emptyMessage={posts.length + curiosities.length
                    ? 'Nie znaleziono wpisów dla wybranych filtrów.'
                    : 'Nie ma jeszcze żadnych wpisów.'}
                  onEdit={openEditPost}
                  onDelete={handleDelete}
                  onEditCuriosity={openEditCuriosity}
                  onDeleteCuriosity={handleDeleteCuriosity}
                />
              </>
            )
          ) : activeTab === 'horoscope' && isHoroscopeLoading ? (
            <p className="author-dashboard-empty" role="status">Pobieram horoskopy...</p>
          ) : activeTab === 'horoscope' ? (
            <>
              <AuthorHoroscopeList
                weeks={horoscopeWeeks}
                horoscopes={horoscopes}
                onEdit={(weekStart) => {
                  setHoroscopeSaveError('')
                  setEditingHoroscopeWeek(weekStart)
                }}
              />
              <button
                className="author-dashboard-more-weeks"
                type="button"
                onClick={() => setHoroscopeWeekCount((count) => count + INITIAL_HOROSCOPE_WEEKS)}
              >
                Pokaż kolejne tygodnie
              </button>
            </>
          ) : activeTab === 'hormones' ? (
            <AuthorHormoneEditor />
          ) : activeTab === 'about' ? (
            <AuthorAboutEditor />
          ) : (
            <AuthorHeroMessageEditor />
          )}
        </div>
      </section>

      {isFormOpen && (
        <AuthorPostEditor
          form={form}
          editingId={editingId}
          posts={posts}
          isSaving={isSaving}
          onChange={updateForm}
          onClose={closeForm}
          onPreview={onPreviewPost}
          onPreviewUpdate={onUpdatePostPreview}
          onSubmit={handleSave}
        />
      )}
      {isCuriosityEditorOpen && (
        <AuthorCuriosityEditor
          key={editingCuriosity?.id ?? 'new'}
          curiosity={editingCuriosity}
          error={curiosityError}
          isSaving={isCuriositySaving}
          onClose={closeCuriosityEditor}
          onSubmit={handleSaveCuriosity}
        />
      )}
      {editingHoroscopeWeek && (
        <AuthorHoroscopeEditor
          key={editingHoroscopeWeek}
          weekStart={editingHoroscopeWeek}
          initialSigns={horoscopes.find((week) => week.weekStart === editingHoroscopeWeek)?.signs ?? {}}
          isSaving={isHoroscopeSaving}
          onClose={() => setEditingHoroscopeWeek(null)}
          onSubmit={handleSaveHoroscope}
        />
      )}
    </main>
  )
}

export default AuthorDashboard