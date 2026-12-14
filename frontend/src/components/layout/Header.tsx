type HeaderProps = {
  onSearchFocus: () => void
  mobileMenuOpen?: boolean
  onMobileMenuToggle?: () => void
}

import './Header.css'

function Header({ onSearchFocus, mobileMenuOpen = false, onMobileMenuToggle }: HeaderProps) {
  const currentPath = window.location.pathname

  return (
    <header className="site-header">
      <div className="header-socials"><a href="#instagram" aria-label="Instagram">◎</a><a href="#facebook" aria-label="Facebook">f</a></div>
      <div className="header-center">
        <a className="wordmark" href="/" aria-label="Banalna i tyle - strona główna">banalna... i tyle</a>
        <p className="tagline">Codzienne inspiracje i nowości</p>
        <nav className="main-nav" aria-label="Główna nawigacja">
          <a className={currentPath === '/' ? 'active' : ''} href="/#najnowsze">Strona główna</a>
          <a className={currentPath === '/o-mnie' ? 'active' : ''} href="/o-mnie">O mnie</a>
          <a className={currentPath === '/kontakt' ? 'active' : ''} href="/kontakt">Kontakt</a>
        </nav>
      </div>
      <button className="search-button" type="button" onClick={onSearchFocus} aria-label="Przejdź do wyszukiwarki">⌕</button>
      {onMobileMenuToggle
        ? <button className="mobile-menu-toggle" id="mobile-menu-toggle" type="button" onClick={onMobileMenuToggle} aria-label={mobileMenuOpen ? 'Zamknij menu' : 'Otwórz menu'} aria-expanded={mobileMenuOpen} aria-controls="mobile-sidebar"><span /><span /><span /></button>
        : <a className="mobile-menu-toggle" href="/#menu" aria-label="Otwórz menu"><span /><span /><span /></a>}
    </header>
  )
}

export default Header