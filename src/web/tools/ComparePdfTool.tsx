import { useEffect, useRef, useState, type UIEvent } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { plural, t } from '../../i18n'
import { comparePdfPage, type PageComparison } from '../../core/comparePdf'
import { PdfToolPreview, useToolPdf } from './PdfToolPreview'
import { ActionButton, DropZone, Field, Progress, Status, ToolBody, inputClass } from './ToolUi'
import { cx } from '../ui'

const labels: Record<PageComparison, string> = {
  same: t('Sama', 'Same'), changed: t('Berubah', 'Changed'), removed: t('Hanya di versi awal', 'Only in the original'), added: t('Hanya di versi revisi', 'Only in the revision'),
}

export default function ComparePdfTool() {
  const before = useToolPdf(true)
  const after = useToolPdf(true)

  return (
    <ToolBody>
      <div className="grid gap-3 sm:grid-cols-2">
        {([[t('Versi awal', 'Original'), before], [t('Versi revisi', 'Revision'), after]] as const).map(([name, pdf]) => (
          <section key={name} className="min-w-0 space-y-2" aria-label={name}>
            {pdf.selected ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-surface p-3 ring-1 ring-line/70">
                <div className="min-w-0">
                  <h2 className="text-xs font-medium text-muted">{name}</h2>
                  <p className="truncate text-sm font-medium" title={pdf.selected.file.name}>{pdf.selected.file.name}</p>
                  <p className="text-xs text-muted">{pdf.selected.session.doc.numPages}{t(' halaman', ` ${plural(pdf.selected.session.doc.numPages, 'page')}`)}</p>
                </div>
                <button type="button" onClick={pdf.clear} aria-label={t(`Ganti ${name.toLowerCase()}`, `Change ${name.toLowerCase()}`)}
                  className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">{t('Ganti', 'Change')}</button>
              </div>
            ) : pdf.opening ? <Status tone="info">{t('Membuka ', 'Opening ')}{name.toLowerCase()}…</Status> : (
              <DropZone accept="application/pdf,.pdf" label={t(`Pilih ${name.toLowerCase()}`, `Choose ${name.toLowerCase()}`)} compact onFiles={(files) => void pdf.open(files)} />
            )}
            {pdf.error && <Status tone="error">{pdf.error}</Status>}
          </section>
        ))}
      </div>
      {before.selected && after.selected && (
        <CompareWorkspace before={before.selected.session.doc} after={after.selected.session.doc} />
      )}
    </ToolBody>
  )
}

function CompareWorkspace({ before, after }: { before: PDFDocumentProxy; after: PDFDocumentProxy }) {
  const total = Math.max(before.numPages, after.numPages)
  const [number, setNumber] = useState(1)
  const [sync, setSync] = useState(true)
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState<PageComparison[]>([])
  const [error, setError] = useState('')
  const panes = useRef<(HTMLDivElement | null)[]>([])
  const mirrored = useRef(new WeakMap<HTMLDivElement, number>())
  const job = useRef<AbortController | null>(null)
  useEffect(() => () => { job.current?.abort(); job.current = null }, [])
  useEffect(() => { for (const pane of panes.current) pane?.scrollTo(0, 0) }, [number])

  const run = async () => {
    if (job.current) return
    const controller = new AbortController()
    job.current = controller
    setBusy(true)
    setError('')
    const statuses: PageComparison[] = []
    setResults(statuses)
    try {
      for (let page = 1; page <= total; page++) {
        statuses.push(await comparePdfPage(before, after, page, controller.signal))
        controller.signal.throwIfAborted()
        setResults([...statuses])
      }
    } catch {
      if (!controller.signal.aborted) setError(t('Perbandingan berhenti karena satu halaman tidak bisa dibaca.', 'The comparison stopped because a page could not be read.'))
    } finally {
      if (job.current === controller) {
        job.current = null
        setBusy(false)
      }
    }
  }

  const scroll = (event: UIEvent<HTMLDivElement>, index: number) => {
    const from = event.currentTarget
    const to = panes.current[1 - index]
    const fromRange = from.scrollHeight - from.clientHeight
    const mirroredTop = mirrored.current.get(from)
    mirrored.current.delete(from)
    if (mirroredTop === from.scrollTop) return
    if (!sync || !to || fromRange <= 0) return
    const top = (from.scrollTop / fromRange) * (to.scrollHeight - to.clientHeight)
    if (Math.abs(top - to.scrollTop) > 1) {
      to.scrollTop = top
      mirrored.current.set(to, to.scrollTop)
    }
  }

  const changes = results.flatMap((result, index) => result === 'same' ? [] : [{ result, page: index + 1 }])
  const active = results[number - 1]

  return (
    <section className="space-y-3">
      <p className="text-xs leading-relaxed text-muted">
        {t('Teks, tampilan, tautan, dan kolom formulir dibandingkan pada nomor halaman yang sama. Bila ada halaman yang disisipkan di tengah, halaman sesudahnya ikut terbaca berbeda.', 'Text, appearance, links, and form fields are compared on pages with the same number. If a page was inserted in the middle, the pages after it will also show as different.')}
      </p>
      <ActionButton busy={busy} busyLabel={t('Memeriksa halaman…', 'Checking page…')} onClick={() => void run()}>{t('Bandingkan semua halaman', 'Compare all pages')}</ActionButton>
      {busy && (
        <div className="space-y-2">
          <Progress value={results.length} total={total} />
          <button type="button" className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline" onClick={() => job.current?.abort()}>{t('Batalkan perbandingan', 'Stop comparing')}</button>
        </div>
      )}
      {error && <Status tone="error">{error}</Status>}
      {results.length === total && <Status tone={changes.length ? 'info' : 'ok'}>
        {changes.length ? t(`${changes.length} dari ${total} halaman berbeda.`, `${changes.length} of ${total} ${plural(total, 'page')} differ.`) : t(`Tidak ada perbedaan terdeteksi pada ${total} halaman.`, `No differences found on ${total} ${plural(total, 'page')}.`)}
      </Status>}
      {changes.length > 0 && <Field label={t('Lompat ke perubahan', 'Jump to a change')}>
        <select className={inputClass} value={active && active !== 'same' ? number : ''} onChange={(event) => {
          if (event.target.value) setNumber(Number(event.target.value))
        }}>
          <option value="">{t('Pilih halaman yang berbeda', 'Choose a page that differs')}</option>
          {changes.map(({ page, result }) => <option key={page} value={page}>{t('Halaman ', 'Page ')}{page} · {labels[result]}</option>)}
        </select>
      </Field>}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sunken px-3 py-2">
        <div className="flex items-center gap-2 text-sm">
          <button type="button" aria-label={t('Halaman sebelumnya', 'Previous page')} disabled={number <= 1} onClick={() => setNumber(number - 1)}
            className="size-10 rounded-lg bg-surface disabled:opacity-35">←</button>
          <label className="flex items-center gap-1 text-xs">
            {t('Halaman', 'Page')}
            <select className="rounded-md bg-surface p-1.5 tabular-nums" aria-label={t('Nomor halaman', 'Page number')} value={number}
              onChange={(event) => setNumber(Number(event.target.value))}>
              {Array.from({ length: total }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
            </select>
            / {total}
          </label>
          <button type="button" aria-label={t('Halaman berikutnya', 'Next page')} disabled={number >= total} onClick={() => setNumber(number + 1)}
            className="size-10 rounded-lg bg-surface disabled:opacity-35">→</button>
        </div>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={sync}
          className="accent-[var(--gold)]" onChange={(event) => setSync(event.target.checked)} />{t(' Gulir bersama', ' Scroll together')}</label>
      </div>

      {active && <p role="status" className={cx('px-1 text-sm font-medium', active === 'same' ? 'text-muted' : 'text-loss')}>
        {t('Halaman ', 'Page ')}{number} · {labels[active]}
      </p>}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {([[t('Versi awal', 'Original'), before], [t('Versi revisi', 'Revision'), after]] as const).map(([title, doc], index) => (
          <section key={title} className={cx('min-w-0 overflow-hidden rounded-xl bg-sunken ring-1', active && active !== 'same' ? 'ring-loss/60' : 'ring-line')}>
            <h2 className="border-b border-line px-2 py-2 text-xs font-medium sm:px-3">{title}</h2>
            <div ref={(element) => { panes.current[index] = element }} tabIndex={0} aria-label={t(`Pratinjau ${title.toLowerCase()}`, `Preview of ${title.toLowerCase()}`)}
              onScroll={(event) => scroll(event, index)} className="h-[min(65vh,38rem)] min-h-44 overflow-auto sm:p-2">
              {number <= doc.numPages ? <div className="relative min-h-24 bg-white">
                <PdfToolPreview doc={doc} number={number} />
              </div> : <p className="p-3 text-xs text-muted">{t('Halaman ini tidak ada di ', 'This page does not exist in the ')}{title.toLowerCase()}.</p>}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}
