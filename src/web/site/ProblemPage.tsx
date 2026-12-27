import type { ReactNode } from 'react'
import { FileQuestionMark, House, LayoutGrid, RefreshCw, TriangleAlert, WifiOff, type LucideIcon } from 'lucide-react'
import { t } from '../../i18n'
import { Link } from '../../router'
import { FEATURED_TOOLS } from '../../site/routes'
import { CONTACT_EMAIL } from '../../site/site'
import { btnPrimary, cx } from '../ui'
import { ToolIcon } from './ToolIcon'

export type ProblemKind = 'not-found' | 'offline' | 'updated' | 'crash'

const PROBLEMS: Record<ProblemKind, { icon: LucideIcon; title: string; body: string }> = {
  'not-found': {
    icon: FileQuestionMark,
    title: t('Halaman tidak ditemukan', 'Page not found'),
    body: t('Alamatnya mungkin salah ketik atau halamannya sudah dipindahkan.', 'The address may be mistyped, or the page has moved.'),
  },
  offline: {
    icon: WifiOff,
    title: t('Tidak ada internet', 'No internet connection'),
    body: t('Bagian ini belum tersimpan di perangkat Anda. Nyalakan data atau Wi-Fi, lalu coba lagi.', 'This part has not been saved on your device yet. Turn on mobile data or Wi-Fi, then try again.'),
  },
  updated: {
    icon: RefreshCw,
    title: t('Ada versi baru', 'A new version is out'),
    body: t('Aplikasi baru saja diperbarui. Muat ulang halaman supaya alatnya bisa dibuka.', 'The app was just updated. Reload the page to open this tool.'),
  },
  crash: {
    icon: TriangleAlert,
    title: t('Ada yang tidak beres', 'Something went wrong'),
    body: t('Halaman ini berhenti bekerja. Berkas asli di perangkat Anda tidak berubah. Muat ulang, lalu coba lagi.', 'This page stopped working. The original files on your device are unchanged. Reload and try again.'),
  },
}

const secondary = 'inline-flex min-h-13 items-center justify-center gap-2.5 rounded-2xl px-6 font-medium ring-1 ring-line transition hover:bg-sunken'

/** Satu bentuk untuk semua keadaan galat supaya jalan keluarnya selalu jelas. */
export function ProblemPage({ kind, detail }: { kind: ProblemKind; detail?: ReactNode }) {
  const { icon: Icon, title, body } = PROBLEMS[kind]
  const missing = kind === 'not-found'
  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-14 pb-4 text-center sm:pt-20">
      <span className="mx-auto grid size-18 place-items-center animate-attention rounded-3xl bg-gold-soft text-gold"><Icon className="size-8" strokeWidth={1.6} aria-hidden /></span>
      <h1 className="mt-6 font-serif text-[2rem] leading-tight tracking-tight sm:text-[2.4rem]">{title}</h1>
      <p className="mt-3 text-[1.06rem] leading-relaxed text-ink-soft">{body}</p>

      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        {!missing && (
          <button type="button" onClick={() => window.location.reload()} className={btnPrimary}>
            <RefreshCw className="size-5" strokeWidth={1.8} /> {kind === 'offline' ? t('Coba lagi', 'Try again') : t('Muat ulang', 'Reload')}
          </button>
        )}
        <Link to="/" className={missing ? btnPrimary : secondary}><House className="size-5" strokeWidth={1.8} /> {t('Ke beranda', 'Go to home')}</Link>
        {missing && <Link to="/tools" className={secondary}><LayoutGrid className="size-5" strokeWidth={1.8} /> {t('Semua alat', 'All tools')}</Link>}
      </div>

      {(missing || kind === 'offline') && (
        <section aria-labelledby="popular-tools" className="mt-12 text-left">
          <h2 id="popular-tools" className="font-serif text-xl tracking-tight">
            {missing ? t('Mungkin Anda mencari ini', 'You may be looking for') : t('Tetap bisa dipakai tanpa internet', 'Still works without internet')}
          </h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {FEATURED_TOOLS.filter(({ slug }) => slug !== 'lock-pdf').slice(0, 6).map((tool) => (
              <li key={tool.slug} data-tone={tool.group}>
                <Link to={`/tools/${tool.slug}`} className="flex min-h-13 items-center gap-3 rounded-2xl bg-surface px-4 py-2.5 font-medium ring-1 ring-line transition hover:ring-tone/50">
                  <ToolIcon name={tool.icon} className="size-5 shrink-0 text-tone" /> {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {detail && (
        <details className="mt-10 rounded-2xl bg-sunken p-4 text-left text-sm">
          <summary className="cursor-pointer font-medium">{t('Keterangan teknis', 'Technical details')}</summary>
          <p className="mt-2 break-words text-ink-soft">{detail}</p>
        </details>
      )}
      {(missing || kind === 'crash') && (
        <p className={cx('text-sm text-muted', detail ? 'mt-4' : 'mt-10')}>
          {missing ? t('Menemukan tautan rusak? Kirim ke', 'Found a broken link? Write to') : t('Masih terjadi? Ceritakan ke', 'Still happening? Write to')}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-gold hover:underline">{CONTACT_EMAIL}</a>.
        </p>
      )}
    </div>
  )
}
