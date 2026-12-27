import { ChevronRight, LayoutGrid } from 'lucide-react'
import { t } from '../../i18n'
import { Link } from '../../router'
import { HOME_NEEDS, TOOLS } from '../../site/routes'
import { ToolIcon } from '../site/ToolIcon'
import { FileDrop } from './FileDrop'
import { HeroScene } from './HeroScene'

interface Props {
  onFile: (file: File) => void
  loading: boolean
}

export function Landing({ onFile, loading }: Props) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-7 sm:pt-12">
      <div className="grid items-center gap-x-14 lg:grid-cols-[minmax(0,1fr)_27rem]">
        <div>
          <h1 className="font-serif text-[2.35rem] leading-[1.1] tracking-tight sm:text-[3.6rem]">
            {t('Tanda tangani PDF', 'Sign a PDF')}
            <br />
            <span className="text-gold">{t('tanpa perlu print', 'without printing it')}</span>
          </h1>
          <p className="mt-4 max-w-xl text-[1.06rem] leading-relaxed text-ink-soft">
            {t('Pilih PDF-nya, gambar tanda tangan Anda, lalu unduh atau kirim ke WhatsApp. Gratis dan tidak perlu daftar.', 'Choose your PDF, draw your signature, then download it or send it on WhatsApp. Free, no sign-up.')}
          </p>
          <FileDrop onFile={onFile} loading={loading} />
        </div>
        <HeroScene className="mx-auto mt-6 h-72 w-full max-w-sm lg:mt-0 lg:h-[30rem] lg:max-w-none" />
      </div>

      <section aria-labelledby="other-needs" className="mt-10 sm:mt-14">
        <div className="flex items-center justify-between gap-4">
          <h2 id="other-needs" className="font-serif text-2xl tracking-tight">{t('Keperluan lain', 'Other things to do')}</h2>
          <Link to="/tools" className="group inline-flex min-h-11 items-center gap-1.5 font-medium text-gold hover:underline">
            <LayoutGrid className="size-4.5 max-sm:hidden" strokeWidth={1.8} aria-hidden />
            {t('Lihat semua ', 'See all ')}{TOOLS.length}{t(' alat', ' tools')}
            <ChevronRight className="size-4.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {HOME_NEEDS.map(({ slug, label }) => {
            const tool = TOOLS.find((item) => item.slug === slug)!
            return (
              <li key={slug} data-tone={tool.group}>
                <Link to={`/tools/${slug}`}
                  className="group flex h-full flex-col gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_30px_-18px_rgb(0_0_0/0.45)] hover:ring-tone/50 active:scale-[0.98]">
                  <span className="grid size-12 place-items-center rounded-xl bg-tone-soft text-tone transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110">
                    <ToolIcon name={tool.icon} className="size-6" />
                  </span>
                  <span className="font-medium leading-snug">{label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
