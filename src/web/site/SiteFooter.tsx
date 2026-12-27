import { Link } from '../../router'
import { ARTICLES, FEATURED_TOOLS, STATIC_PAGES, TOOLS } from '../../site/routes'
import { SITE_NAME } from '../../site/site'
import { consentNeeded } from '../../site/consent'

const year = new Date().getFullYear()

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface/50 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-serif text-base tracking-tight">{SITE_NAME}</p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
              Tanda tangani dan olah PDF langsung di browser. Dokumen Anda tidak dikirim ke server.
            </p>
          </div>

          <nav aria-label="Alat PDF" className="max-sm:hidden">
            <p className="text-sm font-medium text-muted">
              Alat
            </p>
            <ul className="mt-2 space-y-0.5">
              {FEATURED_TOOLS.slice(0, 6).map((tool) => (
                <li key={tool.slug}>
                  <Link
                    to={`/alat/${tool.slug}`}
                    className="inline-block py-1.5 text-sm text-ink-soft hover:text-ink hover:underline"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/alat" className="inline-block py-1.5 text-sm font-medium text-gold hover:underline">
                  Semua {TOOLS.length} alat
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Artikel" className="max-sm:hidden">
            <p className="text-sm font-medium text-muted">
              Panduan
            </p>
            <ul className="mt-2 space-y-0.5">
              {ARTICLES.slice(0, 3).map((article) => (
                <li key={article.slug}>
                  <Link
                    to={`/artikel/${article.slug}`}
                    className="inline-block py-1.5 text-sm text-ink-soft hover:text-ink hover:underline"
                  >
                    {article.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/artikel" className="inline-block py-1.5 text-sm font-medium text-gold hover:underline">
                  Semua panduan
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Informasi situs">
            <p className="text-sm font-medium text-muted">
              Situs
            </p>
            <ul className="mt-2 space-y-0.5">
              {Object.values(STATIC_PAGES).map((page) => (
                <li key={page.path}>
                  <Link
                    to={page.path}
                    className="inline-block py-1.5 text-sm text-ink-soft hover:text-ink hover:underline"
                  >
                    {page.title}
                  </Link>
                </li>
              ))}
              {consentNeeded() && (
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(new CustomEvent('ttd:open-cookie-settings'))
                    }
                    className="inline-block py-1.5 text-sm text-ink-soft hover:text-ink hover:underline"
                  >
                    Pengaturan privasi
                  </button>
                </li>
              )}
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line/70 pt-5 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p>© {year} {SITE_NAME}. Gratis untuk dipakai.</p>
            <p className="mt-1">
              Dibuat oleh{' '}
              <a
                href="https://ilyasistiqama.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-sm font-medium text-ink-soft underline-offset-4 transition-colors hover:text-gold hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
              >
                Ilyas Istiqama
                <span className="sr-only"> (buka di tab baru)</span>
              </a>
            </p>
          </div>
          <p>
            Tanda tangan berbentuk gambar, bukan tanda tangan elektronik tersertifikasi PSrE.
          </p>
        </div>
      </div>
    </footer>
  )
}
