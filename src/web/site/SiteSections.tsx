import { useState } from 'react'
import { ChevronRight, Search, X } from 'lucide-react'
import { plural, t } from '../../i18n'
import { Link } from '../../router'
import { ARTICLES, ARTICLES_INDEX, searchTools, TOOL_GROUPS, TOOLS, type ToolGroup, type ToolMeta } from '../../site/routes'
import { AdSlot } from './AdSlot'
import { articleTool } from './ArticlePage'
import { FAQ_ITEMS_EXPORT } from './InfoPages'
import { InstallCard } from './InstallCard'
import { ToolIcon } from './ToolIcon'

const HOME_QUESTIONS = [t('Saat saya memilih PDF', 'When I choose a PDF'), t('Apakah tanda tangan ini sah', 'Is this signature legally'), t('Apakah saya perlu akun', 'Do I need an account')]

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
        <section aria-labelledby="common-questions" className="reveal">
          <h2 id="common-questions" className="font-serif text-2xl tracking-tight">{t('Yang sering ditanyakan', 'Common questions')}</h2>
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {FAQ_ITEMS_EXPORT.filter(({ q }) => HOME_QUESTIONS.some((start) => q.startsWith(start))).map(({ q, a }) => (
              <div key={q} className="py-4">
                <dt className="font-medium">{q}</dt>
                <dd className="mt-1 leading-relaxed text-ink-soft">{a}</dd>
              </div>
            ))}
          </dl>
          <MoreLink to="/faq">{t('Buka halaman Bantuan', 'Open the Help page')}</MoreLink>
        </section>

        <section aria-labelledby="short-guides" className="reveal">
          <h2 id="short-guides" className="font-serif text-2xl tracking-tight">{t('Panduan singkat', 'Short guides')}</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {ARTICLES.slice(0, 5).map((article) => (
              <li key={article.slug}>
                <Link to={`/guides/${article.slug}`} className="group flex min-h-14 items-center gap-3 py-3.5 font-medium hover:text-gold">
                  {article.title}
                  <ChevronRight className="ml-auto size-4.5 shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <MoreLink to="/guides">{t('Lihat semua panduan', 'See all guides')}</MoreLink>
        </section>
      </div>
    </>
  )
}

function ToolCard({ tool }: { tool: ToolMeta }) {
  return (
    <Link to={`/tools/${tool.slug}`} data-tone={tool.group}
      className="group flex h-full gap-3.5 rounded-2xl bg-surface p-4 ring-1 ring-line transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_26px_-18px_rgb(0_0_0/0.45)] hover:ring-tone/50 active:scale-[0.99]">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-tone-soft text-tone transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110"><ToolIcon name={tool.icon} /></span>
      <span className="min-w-0">
        <span className="block font-medium group-hover:text-tone">{tool.name}</span>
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
      <h1 className="font-serif text-[2rem] leading-tight tracking-tight sm:text-[2.6rem]">{t('Mau urus PDF apa?', 'What do you need to do with a PDF?')}</h1>
      <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">
        {t('Ada ', 'There are ')}{TOOLS.length}{t(' alat, semuanya gratis. Dokumen diproses di perangkat Anda, tidak dikirim ke server.', ' tools, all free. Documents are processed on your device, not sent to a server.')}
      </p>

      <div className="relative mt-5 max-w-2xl">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t('Cari alat', 'Search tools')}
          placeholder={t('Cari, misalnya: kecilkan', 'Search, for example: shrink')} autoComplete="off"
          className="h-14 w-full appearance-none rounded-2xl bg-surface pr-12 pl-12 text-base outline-none ring-1 ring-line placeholder:text-muted focus:ring-2 focus:ring-gold/60 [&::-webkit-search-cancel-button]:hidden" />
        {searching && (
          <button type="button" onClick={() => setQuery('')} aria-label={t('Hapus pencarian', 'Clear search')}
            className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-sunken">
            <X className="size-5" />
          </button>
        )}
      </div>

      {searching ? (
        <section aria-live="polite" className="mt-6">
          {found.length ? (
            <>
              <h2 className="text-sm text-muted">{found.length}{t(' alat cocok', ` ${plural(found.length, 'tool matches', 'tools match')}`)}</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {found.map((tool) => <li key={tool.slug}><ToolCard tool={tool} /></li>)}
              </ul>
            </>
          ) : (
            <p className="rounded-2xl bg-sunken p-5 leading-relaxed">
              {t('Tidak ada alat yang cocok dengan “', 'No tool matches “')}{query.trim()}{t('”. Coba kata lain seperti gabung, foto, atau word.', '”. Try another word, such as merge, photo, or word.')}
            </p>
          )}
        </section>
      ) : (
        (Object.keys(TOOL_GROUPS) as ToolGroup[]).map((group) => (
          <section key={group} aria-labelledby={`grup-${group}`} className="reveal mt-9 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6 lg:border-t lg:border-line lg:pt-7">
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

      <ul className="mt-6 space-y-3">
        {ARTICLES.map((article) => {
          const tool = articleTool(article.slug)
          return (
            <li key={article.slug} data-tone={tool?.group ?? 'sign'} className="reveal">
              <Link to={`/guides/${article.slug}`}
                className="group flex gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_26px_-18px_rgb(0_0_0/0.45)] hover:ring-tone/50 sm:p-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-tone-soft text-tone transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-110">
                  <ToolIcon name={tool?.icon ?? 'pen'} className="size-6" />
                </span>
                <span className="min-w-0">
                  <h2 className="font-serif text-xl leading-snug tracking-tight group-hover:text-tone">{article.title}</h2>
                  <p className="mt-1.5 leading-relaxed text-ink-soft">{article.description}</p>
                  <p className="mt-1.5 text-sm text-muted">{article.readingMinutes}{t(' menit baca', ' min read')}</p>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>

      <AdSlot slot="content" className="mt-8" />
    </div>
  )
}
