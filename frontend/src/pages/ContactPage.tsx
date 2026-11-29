import './InfoPages.css'

const contactEmail = 'banalnaityle@gmail.com'

function ContactPage() {
  return (
    <main className="info-page">
      <article className="info-page-content">
        <p className="info-page-eyebrow">banalna... i tyle</p>
        <h1>Kontakt</h1>
        <p className="info-page-copy">
          e-mail: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
        </p>
      </article>
    </main>
  )
}

export default ContactPage
