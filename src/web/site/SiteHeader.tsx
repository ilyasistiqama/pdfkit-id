import { BookOpen, CircleHelp, LayoutGrid, PenLine } from 'lucide-react'
import { t } from '../../i18n'
import { Link, useIsActive } from '../../router'
import { SITE_NAME } from '../../site/site'
import { cx } from '../ui'
import { QuickSettings } from './DisplaySettings'
import { InstallButton } from './InstallCard'

const NAV = [
  { to: '/', label: t('Tanda tangan', 'Signature'), icon: PenLine },
  { to: '/tools', label: t('Semua alat', 'All tools'), icon: LayoutGrid },
  { to: '/guides', label: t('Panduan', 'Guides'), icon: BookOpen },
  { to: '/faq', label: t('Bantuan', 'Help'), icon: CircleHelp },
]

export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-5">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label={t(`${SITE_NAME}, beranda`, `${SITE_NAME}, home`)}>
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-9 rounded-lg" />
            <span className="font-serif text-xl tracking-tight">{SITE_NAME}</span>
          </Link>
          <nav aria-label={t('Navigasi utama', 'Main navigation')} className="ml-auto hidden items-center gap-1 md:flex">
            {NAV.map((item) => <HeaderLink key={item.to} {...item} />)}
          </nav>
          <div className="ml-auto flex items-center gap-1 md:ml-2">
            {/* Di layar tablet tempatnya hanya cukup untuk menu. Ajakan memasang tetap ada di beranda. */}
            <span className="md:max-lg:hidden"><InstallButton /></span>
            <QuickSettings />
          </div>
        </div>
      </header>

      {/* Di HP semua menu selalu terlihat dan mudah dijangkau jempol. */}
      <nav aria-label={t('Navigasi bawah', 'Bottom navigation')} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {NAV.map((item) => <TabLink key={item.to} {...item} />)}
        </div>
      </nav>
    </>
  )
}

type Item = (typeof NAV)[number]

function HeaderLink({ to, label }: Item) {
  const active = useIsActive(to)
  return (
    <Link to={to} aria-current={active ? 'page' : undefined}
      className={cx('rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition', active ? 'bg-ink text-on-ink' : 'text-ink-soft hover:bg-sunken')}>
      {label}
    </Link>
  )
}

function TabLink({ to, label, icon: Icon }: Item) {
  const active = useIsActive(to)
  return (
    <Link to={to} aria-current={active ? 'page' : undefined}
      className={cx('flex h-16 flex-col items-center justify-center gap-1 text-xs', active ? 'font-semibold text-gold' : 'text-ink-soft')}>
      <Icon className="size-5.5" strokeWidth={active ? 2.1 : 1.7} aria-hidden />
      {label}
    </Link>
  )
}
