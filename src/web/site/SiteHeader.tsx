import { BookOpen, CircleHelp, LayoutGrid, PenLine } from 'lucide-react'
import { Link, useIsActive } from '../../router'
import { SITE_NAME } from '../../site/site'
import { cx } from '../ui'
import { InstallButton } from './InstallCard'

const NAV = [
  { to: '/', label: 'Tanda tangan', icon: PenLine },
  { to: '/alat', label: 'Semua alat', icon: LayoutGrid },
  { to: '/artikel', label: 'Panduan', icon: BookOpen },
  { to: '/faq', label: 'Bantuan', icon: CircleHelp },
]

export function SiteHeader() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-5">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label={`${SITE_NAME}, beranda`}>
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-9 rounded-lg" />
            <span className="font-serif text-xl tracking-tight">{SITE_NAME}</span>
          </Link>
          <nav aria-label="Navigasi utama" className="ml-auto hidden items-center gap-1 md:flex">
            {NAV.map((item) => <HeaderLink key={item.to} {...item} />)}
          </nav>
          <div className="ml-auto md:ml-2"><InstallButton /></div>
        </div>
      </header>

      {/* Di HP semua menu selalu terlihat dan mudah dijangkau jempol. */}
      <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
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
      className={cx('rounded-full px-4 py-2 text-sm font-medium transition', active ? 'bg-ink text-on-ink' : 'text-ink-soft hover:bg-sunken')}>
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
