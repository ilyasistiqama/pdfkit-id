import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ComponentType, type LazyExoticComponent } from 'react'
import { RouterProvider, usePath } from './router'
import { ARTICLES_INDEX, matchRoute, HOME_SEO, STATIC_PAGES, TOOLS, TOOLS_INDEX, toolTitle, type Match, type ToolSlug } from './site/routes'
import { SITE_NAME } from './site/site'
import { useOnline } from './core/online'
import { LOCALE, t } from './i18n'
import { Backdrop } from './web/site/Backdrop'
import { ErrorBoundary } from './web/site/ErrorBoundary'
import { OfflineNotice } from './web/site/OfflineNotice'
import { ProblemPage } from './web/site/ProblemPage'
import { useSeo } from './site/useSeo'
import { SiteHeader } from './web/site/SiteHeader'
import { SiteFooter } from './web/site/SiteFooter'
import { ConsentNotice } from './web/site/ConsentNotice'
import { ArticlesIndex, HomeExtras, ToolsIndex } from './web/site/SiteSections'
import { ToolFooter, ToolIntro } from './web/tools/ToolPage'
import { ClientOnly } from './web/site/ClientOnly'
import SignWorkspace from './web/sign/SignWorkspace'
import { AboutPage, FaqPage, PrivacyPage, TermsPage, FAQ_ITEMS_EXPORT } from './web/site/InfoPages'
import { ArticlePage } from './web/site/ArticlePage'
import { ResultBar } from './web/components/ResultBar'
import type { PanelTab } from './web/components/Workspace'

const MergeTool = lazy(() =>
  import('./web/tools/BasicTools').then((module) => ({ default: module.MergeTool })),
)
const RotateTool = lazy(() =>
  import('./web/tools/BasicTools').then((module) => ({ default: module.RotateTool })),
)
const WatermarkTool = lazy(() =>
  import('./web/tools/BasicTools').then((module) => ({ default: module.WatermarkTool })),
)
const SplitTool = lazy(() =>
  import('./web/tools/SplitTool').then((module) => ({ default: module.SplitTool })),
)
const JpgToPdfTool = lazy(() =>
  import('./web/tools/JpgToPdfTool').then((module) => ({ default: module.JpgToPdfTool })),
)
const PhotoToWordTool = lazy(() => import('./web/tools/PhotoToWordTool'))
const SearchablePdfTool = lazy(() => import('./web/tools/SearchablePdfTool'))
const OrganizePdfTool = lazy(() => import('./web/tools/OrganizePdfTool'))
const RedactPdfTool = lazy(() => import('./web/tools/RedactPdfTool'))
const WorkflowPdfTool = lazy(() => import('./web/tools/WorkflowPdfTool'))
const ComparePdfTool = lazy(() => import('./web/tools/ComparePdfTool'))
const PdfToJpgTool = lazy(() =>
  import('./web/tools/ConvertTools').then((module) => ({ default: module.PdfToJpgTool })),
)
const CompressTool = lazy(() => import('./web/tools/CompressTool'))
const CompressImageTool = lazy(() => import('./web/tools/CompressImageTool'))
const FillFormTool = lazy(() =>
  import('./web/tools/FillFormTool').then((module) => ({ default: module.FillFormTool })),
)
const BatchSignTool = lazy(() =>
  import('./web/tools/BatchSignTool').then((module) => ({ default: module.BatchSignTool })),
)

const LockTool = lazy(() => import('./web/tools/LockTools').then((module) => ({ default: module.LockTool })))
const UnlockTool = lazy(() => import('./web/tools/LockTools').then((module) => ({ default: module.UnlockTool })))
const PageNumberTool = lazy(() => import('./web/tools/PageNumberTool'))
const CropPdfTool = lazy(() => import('./web/tools/CropPdfTool'))
const FlattenPdfTool = lazy(() => import('./web/tools/FlattenPdfTool'))
const PdfToWordTool = lazy(() => import('./web/tools/PdfToWordTool'))
const PdfToTextTool = lazy(() => import('./web/tools/PdfToTextTool'))
const ScanTool = lazy(() => import('./web/tools/ScanTool'))

/** Alat yang memakai lembar kerja tanda tangan dengan panel awal berbeda. */
const WORKSPACE_MODES: Partial<Record<ToolSlug, PanelTab>> = { 'write-on-pdf': 'text', 'stamp-pdf': 'stamp' }

const TOOL_COMPONENTS: Partial<Record<ToolSlug, LazyExoticComponent<ComponentType>>> = {
  'lock-pdf': LockTool,
  'unlock-pdf': UnlockTool,
  'page-numbers': PageNumberTool,
  'crop-pdf': CropPdfTool,
  'flatten-pdf': FlattenPdfTool,
  'pdf-to-word': PdfToWordTool,
  'pdf-to-text': PdfToTextTool,
  'scan-document': ScanTool,
  'merge-pdf': MergeTool,
  'split-pdf': SplitTool,
  'pdf-to-jpg': PdfToJpgTool,
  'photo-to-pdf': JpgToPdfTool,
  'photo-to-word': PhotoToWordTool,
  'searchable-pdf': SearchablePdfTool,
  'organize-pdf': OrganizePdfTool,
  'redact-pdf': RedactPdfTool,
  'pdf-workflow': WorkflowPdfTool,
  'compare-pdf': ComparePdfTool,
  'compress-pdf': CompressTool,
  'compress-image': CompressImageTool,
  'rotate-pdf': RotateTool,
  'watermark-pdf': WatermarkTool,
  'fill-pdf-form': FillFormTool,
  'batch-sign': BatchSignTool,
}

/** Ringkasan <head> per rute, dipakai klien dan skrip prerender. */
export function headFor(match: Match) {
  switch (match.kind) {
    case 'home':
      return {
        path: '/',
        ...HOME_SEO,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: SITE_NAME,
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            description:
              HOME_SEO.description,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
          },
        ],
      }
    case 'tools':
      return {
        path: '/tools',
        ...TOOLS_INDEX,
      }
    case 'tool':
      return {
        path: `/tools/${match.tool.slug}`,
        title: toolTitle(match.tool),
        description: match.tool.description,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: match.tool.name,
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            description: match.tool.description,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
          },
        ],
      }
    case 'articles':
      return {
        path: '/guides',
        ...ARTICLES_INDEX,
      }
    case 'article':
      return {
        path: `/guides/${match.article.slug}`,
        title: match.article.title,
        description: match.article.description,
        type: 'article' as const,
        publishedTime: match.article.date,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: match.article.title,
            description: match.article.description,
            datePublished: match.article.date,
            dateModified: match.article.updated ?? match.article.date,
            author: { '@type': 'Organization', name: SITE_NAME },
            publisher: { '@type': 'Organization', name: SITE_NAME },
            inLanguage: LOCALE,
          },
        ],
      }
    case 'page': {
      const page = STATIC_PAGES[match.key]
      return {
        path: page.path,
        title: `${page.title} — ${SITE_NAME}`,
        description: page.description,
        jsonLd:
          match.key === 'faq'
            ? [
                {
                  '@context': 'https://schema.org',
                  '@type': 'FAQPage',
                  mainEntity: FAQ_ITEMS_EXPORT.map((item) => ({
                    '@type': 'Question',
                    name: item.q,
                    acceptedAnswer: { '@type': 'Answer', text: item.a },
                  })),
                },
              ]
            : undefined,
      }
    }
    case 'offline':
      return {
        path: '/offline',
        title: t('Tidak ada internet', 'No internet connection'),
        description: t('Halaman ini tampil saat perangkat tidak tersambung ke internet.', 'This page appears when your device is not connected to the internet.'),
        noindex: true,
      }
    default:
      return {
        path: '/404',
        title: t('Halaman tidak ditemukan', 'Page not found'),
        description: t('Halaman yang Anda cari tidak ada.', 'The page you are looking for does not exist.'),
        noindex: true,
      }
  }
}

function PageChrome({ match }: { match: Match }) {
  switch (match.kind) {
    case 'tools':
      return <ToolsIndex />
    case 'articles':
      return <ArticlesIndex />
    case 'article':
      return <ArticlePage article={match.article} />
    case 'page':
      return match.key === 'about' ? (
        <AboutPage />
      ) : match.key === 'privacy' ? (
        <PrivacyPage />
      ) : match.key === 'terms' ? (
        <TermsPage />
      ) : (
        <FaqPage />
      )
    case 'offline':
      return <ProblemPage kind="offline" />
    default:
      return <NotFound />
  }
}

/** Service worker menyajikan halaman luring karena server tidak terjangkau, walau perangkat merasa tersambung. */
const servedOffline = typeof document !== 'undefined' && document.getElementById('root')?.dataset.path?.endsWith('/offline/')

/** Alamat tak dikenal. Saat luring, bisa jadi halamannya ada tetapi belum tersimpan. */
function NotFound() {
  return <ProblemPage kind={useOnline() && !servedOffline ? 'not-found' : 'offline'} />
}

function ToolsChrome({ slug, immersive, onImmersiveChange }: { slug: ToolSlug; immersive: boolean; onImmersiveChange: (value: boolean) => void }) {
  const tool = TOOLS.find((item) => item.slug === slug)
  const Tool = TOOL_COMPONENTS[slug]
  const mode = WORKSPACE_MODES[slug]
  if (!tool) return <NotFound />

  return (
    <>
      {!immersive && <ToolIntro tool={tool} />}
      <div className={immersive ? '' : 'mx-auto w-full max-w-3xl px-5'}>
        <ClientOnly fallback={<ToolPlaceholder />}>
          {mode ? (
            <SignWorkspace key={slug} mode={mode} onImmersiveChange={onImmersiveChange} />
          ) : Tool && (
            <Suspense fallback={<ToolPlaceholder />}>
              <Tool key={slug} />
              <ResultBar key={`hasil-${slug}`} className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] mt-4 md:bottom-4" />
            </Suspense>
          )}
        </ClientOnly>
      </div>
      {!immersive && <ToolFooter tool={tool} />}
    </>
  )
}

/** Ruang kerja sebelum JavaScript siap; bentuknya mengikuti isi alat. */
function ToolPlaceholder() {
  return (
    <div className="mt-6 space-y-4" aria-hidden>
      <div className="h-[136px] animate-pulse rounded-3xl border-2 border-dashed border-gold/25 bg-surface/60 sm:h-[186px]" />
      <div className="h-12 animate-pulse rounded-2xl bg-sunken/70" />
    </div>
  )
}


function Routes() {
  const path = usePath()
  const match = useMemo(() => matchRoute(path), [path])
  const head = useMemo(() => headFor(match), [match])
  const [immersive, setImmersive] = useState(false)
  useSeo(head)

  // Pindah rute saat lembar kerja sedang terbuka: muat ulang state dokumen.
  useEffect(() => {
    setImmersive(false)
  }, [path])

  const home = match.kind === 'home'
  // Halaman pertama langsung tampil; gerak masuk hanya saat berpindah halaman.
  const firstPath = useRef(path)
  const moved = useRef(false)
  if (path !== firstPath.current) moved.current = true
  return (
    <>
      {!immersive && <Backdrop home={home} />}
      {!immersive && <SiteHeader />}
      {!immersive && <OfflineNotice />}
      <main className={immersive ? '' : 'min-h-[60vh]'}>
        <ErrorBoundary key={path}>
          <div className={moved.current ? 'animate-enter' : undefined}>
          {home ? (
            <>
              <SignWorkspace onImmersiveChange={setImmersive} />
              {!immersive && <HomeExtras />}
            </>
          ) : match.kind === 'tool' ? (
            <ToolsChrome slug={match.tool.slug} immersive={immersive} onImmersiveChange={setImmersive} />
          ) : (
            <PageChrome match={match} />
          )}
          </div>
        </ErrorBoundary>
      </main>
      {!immersive && <SiteFooter />}
      <ConsentNotice />
    </>
  )
}

interface AppProps {
  /** Path awal saat prerender; di klien dibaca dari location. */
  initialPath?: string
}

export default function App({ initialPath }: AppProps) {
  return (
    <RouterProvider initialPath={initialPath}>
      <Routes />
    </RouterProvider>
  )
}

