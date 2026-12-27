import { t } from '../../i18n'
import { Link } from '../../router'
import { ARTICLES, FEATURED_TOOLS, STATIC_PAGES, TOOLS } from '../../site/routes'
import { DisplaySettings } from './DisplaySettings'
import { SITE_NAME } from '../../site/site'
import { consentNeeded } from '../../site/consent'
import { OPEN_PRIVACY_SETTINGS } from '../../site/privacyPreferences'

const year = new Date().getFullYear()

export function SiteFooter() {
  return (
    <footer className="relative mt-24 border-t border-line bg-surface/80 pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <div aria-hidden className="wave absolute inset-x-0 -top-7 opacity-45" />
      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-serif text-base tracking-tight">{SITE_NAME}</p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
              {t('Tanda tangani dan olah PDF langsung di browser. Dokumen Anda tidak dikirim ke server.', 'Sign and work with PDFs right in your browser. Your documents are not sent to a server.')}
            </p>
          </div>

          <nav aria-label={t('Alat PDF', 'PDF tools')} className="max-sm:hidden">
            <p className="text-sm font-medium text-muted">
              {t('Alat', 'Tools')}
            </p>
            <ul className="mt-2 space-y-0.5">
              {FEATURED_TOOLS.slice(0, 6).map((tool) => (
                <li key={tool.slug}>
                  <Link
                    to={`/tools/${tool.slug}`}
                    className="inline-block py-2 text-sm text-ink-soft hover:text-ink hover:underline"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/tools" className="inline-block py-2 text-sm font-medium text-gold hover:underline">
                  {t('Semua ', 'All ')}{TOOLS.length}{t(' alat', ' tools')}
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label={t('Artikel', 'Articles')} className="max-sm:hidden">
            <p className="text-sm font-medium text-muted">
              {t('Panduan', 'Guides')}
            </p>
            <ul className="mt-2 space-y-0.5">
              {ARTICLES.slice(0, 3).map((article) => (
                <li key={article.slug}>
                  <Link
                    to={`/guides/${article.slug}`}
                    className="inline-block py-2 text-sm text-ink-soft hover:text-ink hover:underline"
                  >
                    {article.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/guides" className="inline-block py-2 text-sm font-medium text-gold hover:underline">
                  {t('Semua panduan', 'All guides')}
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label={t('Informasi situs', 'Site information')}>
            <p className="text-sm font-medium text-muted">
              {t('Situs', 'Site')}
            </p>
            <ul className="mt-2 space-y-0.5">
              {Object.values(STATIC_PAGES).map((page) => (
                <li key={page.path}>
                  <Link
                    to={page.path}
                    className="inline-block py-2 text-sm text-ink-soft hover:text-ink hover:underline"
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
                      window.dispatchEvent(new Event(OPEN_PRIVACY_SETTINGS))
                    }
                    className="inline-block py-2 text-sm text-ink-soft hover:text-ink hover:underline"
                  >
                    {t('Pengaturan privasi', 'Privacy settings')}
                  </button>
                </li>
              )}
            </ul>
          </nav>
        </div>

        <div className="mt-8"><DisplaySettings /></div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line/70 pt-5 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p>© {year} {SITE_NAME}{t('. Gratis untuk dipakai.', '. Free to use.')}</p>
            <p className="mt-1">
              {t('Dibuat oleh', 'Made by')}{' '}
              <a
                href="https://ilyasistiqama.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-sm font-medium text-ink-soft underline-offset-4 transition-colors hover:text-gold hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
              >
                Ilyas Istiqama
                <span className="sr-only">{t(' (buka di tab baru)', ' (opens in a new tab)')}</span>
              </a>
            </p>
          </div>
          <p>
            {t('Tanda tangan berbentuk gambar, bukan tanda tangan elektronik tersertifikasi PSrE.', 'Signatures are images, not PSrE-certified electronic signatures.')}
          </p>
        </div>
      </div>
    </footer>
  )
}
