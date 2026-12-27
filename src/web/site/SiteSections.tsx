import { useState } from 'react'
import { ChevronRight, Search, X } from 'lucide-react'
import { Link } from '../../router'
import { ARTICLES, ARTICLES_INDEX, searchTools, TOOL_GROUPS, TOOLS, type ToolGroup, type ToolMeta } from '../../site/routes'
import { AdSlot } from './AdSlot'
import { FAQ_ITEMS_EXPORT } from './InfoPages'
import { InstallCard } from './InstallCard'
import { ToolIcon } from './ToolIcon'

const HOME_QUESTIONS = ['Saat saya memilih PDF', 'Apakah tanda tangan ini sah', 'Apakah saya perlu akun']

function MoreLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className="mt-4 inline-flex min-h-11 items-center gap-1 font-medium text-gold hover:underline">
      {children} <ChevronRight className="size-4.5" aria-hidden />
    </Link>
  )
}

/** Jawaban singkat, panduan, dan ajakan memasang di bawah layar tanda tangan. */
export function HomeExtras() {
  return (
    <>
      <InstallCard />
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 pt-16 lg:grid-cols-2 lg:gap-16">
        <section aria-labelledby="sering-ditanya">
          <h2 id="sering-ditanya" className="font-serif text-2xl tracking-tight">Yang sering ditanyakan</h2>
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {FAQ_ITEMS_EXPORT.filter(({ q }) => HOME_QUESTIONS.some((start) => q.startsWith(start))).map(({ q, a }) => (
              <div key={q} className="py-4">
                <dt className="font-medium">{q}</dt>
                <dd className="mt-1 leading-relaxed text-ink-soft">{a}</dd>
              </div>
            ))}
          </dl>
          <MoreLink to="/faq">Buka halaman Bantuan</MoreLink>
        </section>

        <section aria-labelledby="panduan-singkat">
          <h2 id="panduan-singkat" className="font-serif text-2xl tracking-tight">Panduan singkat</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {ARTICLES.slice(0, 5).map((article) => (
              <li key={article.slug}>
                <Link to={`/artikel/${article.slug}`} className="group flex min-h-14 items-center gap-3 py-3.5 font-medium hover:text-gold">
                  {article.title}
                  <ChevronRight className="ml-auto size-4.5 shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <MoreLink to="/artikel">Lihat semua panduan</MoreLink>
        </section>
      </div>
    </>
  )
}

function ToolCard({ tool }: { tool: ToolMeta }) {
  return (
    <Link to={`/alat/${tool.slug}`} className="group flex h-full gap-3.5 rounded-2xl bg-surface p-4 ring-1 ring-line transition hover:ring-gold/60">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold"><ToolIcon name={tool.icon} /></span>
      <span className="min-w-0">
        <span className="block font-medium group-hover:text-gold">{tool.name}</span>
        <span className="mt-0.5 block text-sm leading-snug text-muted">{tool.tagline}</span>
      </span>
    </Link>
  )
}

export function ToolsIndex() {
  const [query, setQuery] = useState('')
  const searching = query.trim() !== ''
  const found = searching ? searchTools(query) : []

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 pb-4 sm:pt-12">
      <h1 className="font-serif text-[2rem] leading-tight tracking-tight sm:text-[2.6rem]">Mau urus PDF apa?</h1>
      <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">
        Ada {TOOLS.length} alat, semuanya gratis. Dokumen diproses di perangkat Anda, tidak dikirim ke server.
      </p>

      <div className="relative mt-5 max-w-2xl">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Cari alat"
          placeholder="Cari, misalnya: kecilkan" autoComplete="off"
          className="h-14 w-full appearance-none rounded-2xl bg-surface pr-12 pl-12 text-base outline-none ring-1 ring-line placeholder:text-muted focus:ring-2 focus:ring-gold/60 [&::-webkit-search-cancel-button]:hidden" />
        {searching && (
          <button type="button" onClick={() => setQuery('')} aria-label="Hapus pencarian"
            className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-sunken">
            <X className="size-5" />
          </button>
        )}
      </div>

      {searching ? (
        <section aria-live="polite" className="mt-6">
          {found.length ? (
            <>
              <h2 className="text-sm text-muted">{found.length} alat cocok</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {found.map((tool) => <li key={tool.slug}><ToolCard tool={tool} /></li>)}
              </ul>
            </>
          ) : (
            <p className="rounded-2xl bg-sunken p-5 leading-relaxed">
              Tidak ada alat yang cocok dengan “{query.trim()}”. Coba kata lain seperti gabung, foto, atau word.
            </p>
          )}
        </section>
      ) : (
        (Object.keys(TOOL_GROUPS) as ToolGroup[]).map((group) => (
          <section key={group} aria-labelledby={`grup-${group}`} className="mt-9 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6 lg:border-t lg:border-line lg:pt-7">
            <h2 id={`grup-${group}`} className="font-serif text-xl leading-snug tracking-tight">{TOOL_GROUPS[group]}</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:mt-0">
              {TOOLS.filter((tool) => tool.group === group).map((tool) => <li key={tool.slug}><ToolCard tool={tool} /></li>)}
            </ul>
          </section>
        ))
      )}

      <AdSlot slot="content" className="mt-8" />
    </div>
  )
}

export function ArticlesIndex() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-8 pb-4 sm:pt-12">
      <h1 className="font-serif text-[2rem] leading-tight tracking-tight sm:text-[2.6rem]">{ARTICLES_INDEX.title}</h1>
      <p className="mt-3 leading-relaxed text-ink-soft">{ARTICLES_INDEX.description}</p>

      <ul className="mt-6 divide-y divide-line border-y border-line">
        {ARTICLES.map((article) => (
          <li key={article.slug}>
            <Link to={`/artikel/${article.slug}`} className="group block py-5">
              <h2 className="font-serif text-xl leading-snug tracking-tight group-hover:text-gold">{article.title}</h2>
              <p className="mt-1.5 leading-relaxed text-ink-soft">{article.description}</p>
              <p className="mt-1.5 text-sm text-muted">{article.readingMinutes} menit baca</p>
            </Link>
          </li>
        ))}
      </ul>

      <AdSlot slot="content" className="mt-8" />
    </div>
  )
}
