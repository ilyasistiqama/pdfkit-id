import { Link } from '../../router'
import { ARTICLES, ARTICLES_INDEX, FEATURED_TOOLS, TOOL_GROUPS, TOOLS, type ToolGroup } from '../../site/routes'
import { AdSlot } from './AdSlot'
import { eyebrow } from '../ui'

const Icon = ({ name }: { name: string }) => {
  const paths: Record<string, string> = {
    merge: 'M7 4v5a4 4 0 0 0 4 4h6M7 20v-5a4 4 0 0 1 4-4h6',
    split: 'M12 4v16M4 8h4M4 16h4M16 8h4M16 16h4',
    image: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6',
    images: 'M7 3h12v12H7zM3 7v12h12',
    gauge: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4.5 19a9 9 0 1 1 15 0',
    rotate: 'M4 9V4h5M20 15v5h-5M20 9a8 8 0 0 0-14-3M4 15a8 8 0 0 0 14 3',
    stamp: 'M6 17h12M8 17l1-4V7a3 3 0 0 1 6 0v6l1 4',
    form: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h4',
    layers: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5',
    search: 'M14 14l5 5M16 11a5 5 0 1 1-10 0 5 5 0 0 1 10 0z',
    redact: 'M4 5h16v14H4zM7 10h10v4H7z',
    workflow: 'M4 4h6v6H4zM14 14h6v6h-6zM10 7h5a2 2 0 0 1 2 2v5',
    pen: 'M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3',
    camera: 'M4 7h4l1.5-2h5L16 7h4v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    word: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12l1.2 5 1.8-4 1.8 4 1.2-5',
    text: 'M5 6V4h14v2M12 4v16M9 20h6',
    number: 'M6 3h12v18H6zM11 13l1.5-1v5',
    crop: 'M7 2v15h15M2 7h15v15',
    lock: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2',
    unlock: 'M5 11h14v10H5zM8 11V8a4 4 0 0 1 7.5-2M12 15v2',
    drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
    flatten: 'M4 19h16M12 3v10M8 9.5l4 4 4-4',
    compare: 'M3 5h7v14H3zM14 5h7v14h-7zM5 10h3M16 10h3M16 14h3',
  }
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={paths[name] ?? paths.merge} />
    </svg>
  )
}

/** Blok alat + artikel supaya beranda punya konten yang bisa diindeks. */
export function HomeExtras() {
  return (
    <>
      <section className="mx-auto w-full max-w-5xl px-5 pt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={eyebrow}>Alat lain</p>
            <h2 className="mt-1 font-serif text-2xl tracking-tight">Rapikan dokumennya sekalian</h2>
            <p className="mt-1 max-w-xl text-[0.88rem] leading-relaxed text-muted">
              Foto berkas dengan kamera, isi formulir scan, ubah ke Word, atau perkecil sebelum dikirim.
            </p>
          </div>
          <Link to="/alat" className="text-sm font-medium text-gold hover:underline">
            Lihat semua {TOOLS.length} alat
          </Link>
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_TOOLS.map((tool) => (
            <li key={tool.slug}>
              <Link
                to={`/alat/${tool.slug}`}
                className="group flex h-full gap-3 rounded-2xl bg-surface/70 p-4 ring-1 ring-line/70 transition hover:ring-gold/60"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold">
                  <Icon name={tool.icon} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink group-hover:text-gold">
                    {tool.name}
                  </span>
                  <span className="mt-0.5 block text-[0.78rem] leading-relaxed text-muted">
                    {tool.tagline}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto w-full max-w-5xl px-5 pt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className={eyebrow}>Panduan</p>
            <h2 className="mt-1 font-serif text-2xl tracking-tight">Cara cepat untuk urusan dokumen</h2>
          </div>
          <Link to="/artikel" className="text-sm font-medium text-gold hover:underline">
            Semua panduan
          </Link>
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {ARTICLES.slice(0, 4).map((article) => (
            <li key={article.slug}>
              <Link
                to={`/artikel/${article.slug}`}
                className="block h-full rounded-2xl bg-surface/70 p-4 ring-1 ring-line/70 transition hover:ring-gold/60"
              >
                <p className="text-[0.68rem] font-semibold tracking-[0.12em] text-muted uppercase">
                  {article.readingMinutes} menit baca
                </p>
                <p className="mt-1 font-serif text-[1.05rem] leading-snug tracking-tight text-ink">
                  {article.title}
                </p>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-muted">{article.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export function ToolsIndex() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-10 pb-4">
      <p className={eyebrow}>Kumpulan alat</p>
      <h1 className="mt-2 font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
        {TOOLS.length} alat untuk urusan PDF
      </h1>
      <p className="mt-3 max-w-2xl text-[0.95rem] leading-relaxed text-ink-soft">
        Semuanya gratis dan langsung dipakai tanpa akun. Dokumen diproses di perangkat Anda, tidak
        dikirim ke server.
      </p>

      {(Object.keys(TOOL_GROUPS) as ToolGroup[]).map((group) => (
        <section key={group} aria-labelledby={`grup-${group}`} className="mt-9">
          <h2 id={`grup-${group}`} className="font-serif text-xl tracking-tight">{TOOL_GROUPS[group]}</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.filter((tool) => tool.group === group).map((tool) => (
              <li key={tool.slug}>
                <Link
                  to={`/alat/${tool.slug}`}
                  className="group flex h-full gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70 transition hover:ring-gold/60"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold">
                    <Icon name={tool.icon} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium text-ink group-hover:text-gold">{tool.name}</span>
                    <span className="mt-0.5 block text-[0.82rem] leading-relaxed text-muted">{tool.tagline}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <AdSlot slot="content" className="mt-8" />
    </div>
  )
}

export function ArticlesIndex() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-10 pb-4">
      <p className={eyebrow}>Panduan</p>
      <h1 className="mt-2 font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
        {ARTICLES_INDEX.title}
      </h1>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-soft">
        {ARTICLES_INDEX.description}
      </p>

      <ul className="mt-7 space-y-3">
        {ARTICLES.map((article) => (
          <li key={article.slug}>
            <Link
              to={`/artikel/${article.slug}`}
              className="block rounded-2xl bg-surface p-5 ring-1 ring-line/70 transition hover:ring-gold/60"
            >
              <p className="text-[0.68rem] font-semibold tracking-[0.12em] text-muted uppercase">
                {article.readingMinutes} menit baca
              </p>
              <h2 className="mt-1 font-serif text-xl leading-snug tracking-tight">{article.title}</h2>
              <p className="mt-2 text-[0.86rem] leading-relaxed text-muted">{article.description}</p>
            </Link>
          </li>
        ))}
      </ul>

      <AdSlot slot="content" className="mt-8" />
    </div>
  )
}
