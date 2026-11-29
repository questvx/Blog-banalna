import Footer from '../components/layout/Footer'
import Header from '../components/layout/Header'
import TeaserManager from '../components/teasers/TeaserManager'
import PostPage from './posts/PostPage'
import type { Post } from '../data/posts'

type AuthorPostPreviewPageProps = {
  post: Post
  posts: Post[]
}

const categories = ['kuchnia', 'filmy', 'książka', 'technologia', 'sport', 'dlaczego?', 'inne', 'ciekawostka']

function focusSearch() {
  document.getElementById('post-search')?.focus()
}

function AuthorPostPreviewPage({ post, posts }: AuthorPostPreviewPageProps) {
  return (
    <div className="app-shell">
      <Header onSearchFocus={focusSearch} />
      <div className="author-post-preview-notice" role="status">
        Prywatny podgląd wpisu — widoczny tylko dla autorki.
      </div>
      <PostPage
        post={post}
        posts={posts}
        categories={categories}
        selectedCategories={[]}
        onCategoryChange={() => undefined}
        onRandomPost={() => undefined}
        onShowRecommended={() => undefined}
        showFeaturedOnly={false}
        isPreview
      />
      <Footer />
      <TeaserManager />
    </div>
  )
}

export default AuthorPostPreviewPage
