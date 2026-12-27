import { ChevronRight, LayoutGrid } from 'lucide-react'
import { t } from '../../i18n'
import { Link } from '../../router'
import { HOME_NEEDS, TOOLS } from '../../site/routes'
import { ToolIcon } from '../site/ToolIcon'
import { FileDrop } from './FileDrop'

interface Props {
  onFile: (file: File) => void
  loading: boolean
}

const needClass =
  'group flex h-full flex-col gap-2.5 rounded-2xl bg-surface p-4 ring-1 ring-line transition hover:ring-gold/60 lg:flex-row lg:items-center lg:gap-4 lg:rounded-xl lg:bg-transparent lg:px-3 lg:py-2.5 lg:ring-0 lg:hover:bg-gold-soft'
const iconClass = 'grid size-10 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold lg:group-hover:bg-surface'

export function Landing({ onFile, loading }: Props) {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 pt-7 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
      <div>
        <h1 className="font-serif text-[2.35rem] leading-[1.1] tracking-tight sm:text-[3.4rem]">
          {t('Tanda tangani PDF', 'Sign a PDF')}
          <br />
          <span className="text-gold">{t('tanpa perlu print', 'without printing it')}</span>
        </h1>
        <p className="mt-4 max-w-xl text-[1.06rem] leading-relaxed text-ink-soft">
          {t('Pilih PDF-nya, gambar tanda tangan Anda, lalu unduh atau kirim ke WhatsApp. Gratis dan tidak perlu daftar.', 'Choose your PDF, draw your signature, then download it or send it on WhatsApp. Free, no sign-up.')}
        </p>
        <FileDrop onFile={onFile} loading={loading} />
      </div>

      <section aria-labelledby="other-needs" className="lg:rounded-3xl lg:bg-surface lg:p-4 lg:ring-1 lg:ring-line">
        <h2 id="other-needs" className="font-serif text-xl tracking-tight lg:px-3 lg:pt-2">{t('Keperluan lain', 'Other things to do')}</h2>
        <ul className="mt-3 grid grid-cols-2 gap-2.5 lg:mt-2 lg:grid-cols-1 lg:gap-0.5">
          {HOME_NEEDS.map(({ slug, label }) => (
            <li key={slug}>
              <Link to={`/tools/${slug}`} className={needClass}>
                <span className={iconClass}><ToolIcon name={TOOLS.find((tool) => tool.slug === slug)!.icon} /></span>
                <span className="font-medium leading-snug">{label}</span>
                <ChevronRight className="ml-auto hidden size-4.5 text-muted lg:block" aria-hidden />
              </Link>
            </li>
          ))}
          <li className="col-span-2 lg:col-span-1">
            <Link to="/tools" className="group flex min-h-13 items-center gap-4 rounded-2xl px-4 font-medium text-gold ring-1 ring-gold/35 transition hover:bg-gold-soft lg:rounded-xl lg:px-3 lg:py-2.5 lg:ring-0">
              <span className="grid shrink-0 place-items-center lg:size-10"><LayoutGrid className="size-5" strokeWidth={1.7} aria-hidden /></span>
              {t('Lihat semua ', 'See all ')}{TOOLS.length}{t(' alat', ' tools')}
              <ChevronRight className="ml-auto size-4.5" aria-hidden />
            </Link>
          </li>
        </ul>
      </section>
    </div>
  )
}
