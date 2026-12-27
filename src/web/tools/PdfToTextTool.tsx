import { OCR_LANGUAGE, pagesText, plural, t } from '../../i18n'
import { explain } from '../../core/online'
import { useEffect, useRef, useState } from 'react'
import { downloadBlob } from '../../core/download'
import { extractPdfText, joinPages, ocrPdfPages, type PageText } from '../../core/pdfText'
import type { OcrLanguage } from '../../core/photoOcr'
import { baseName } from '../../core/pdfOps'
import { trackDownload } from '../../site/analytics'
import { useToolPdf } from './PdfToolPreview'
import { ActionButton, DropZone, Field, PickedFile, Status, ToolBody, inputClass } from './ToolUi'

export default function PdfToTextTool() {
  const { selected, opening, error: openError, open, clear } = useToolPdf()
  const [pages, setPages] = useState<PageText[] | null>(null)
  const [text, setText] = useState('')
  const [markers, setMarkers] = useState(false)
  const [language, setLanguage] = useState<OcrLanguage>(OCR_LANGUAGE)
  const [progress, setProgress] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const job = useRef<AbortController | null>(null)
  const empty = pages?.filter((page) => !page.text).map(({ page }) => page) ?? []

  const start = async (task: (signal: AbortSignal) => Promise<PageText[]>, failure: string) => {
    job.current?.abort()
    const controller = new AbortController()
    job.current = controller
    setError('')
    setCopied(false)
    try {
      const result = await task(controller.signal)
      setPages(result)
      setText(joinPages(result, markers))
    } catch (cause) {
      if (!controller.signal.aborted) setError(explain(cause, failure))
    } finally {
      if (job.current === controller) {
        job.current = null
        setProgress('')
      }
    }
  }

  useEffect(() => {
    setPages(null)
    setText('')
    if (!selected) return
    const { doc } = selected.session
    setProgress(t('Mengambil teks…', 'Getting text…'))
    void start((signal) => extractPdfText(doc, signal, (page) => setProgress(t(`Halaman ${page}/${doc.numPages}`, `Page ${page}/${doc.numPages}`))), t('Teks belum bisa diambil dari PDF ini.', 'The text could not be read from this PDF.'))
    return () => job.current?.abort()
    // Pembacaan hanya dimulai saat berkas berganti; pilihan lain cukup menyusun ulang hasilnya.
  }, [selected])

  const readScans = () => {
    if (!selected || !pages) return
    setProgress(t('Menyiapkan pembaca scan…', 'Preparing the scan reader…'))
    void start(async (signal) => {
      const found = await ocrPdfPages(selected.session.doc, empty, language, signal,
        (page, value) => setProgress(t(`Membaca halaman ${page}${value === undefined ? '' : ` · ${Math.floor(value * 100)}%`}`, `Reading page ${page}${value === undefined ? '' : ` · ${Math.floor(value * 100)}%`}`)))
      const byPage = new Map(found.map((item) => [item.page, item]))
      return pages.map((page) => byPage.get(page.page) ?? page)
    }, t('Halaman scan belum bisa dibaca. Coba lagi.', 'The scanned pages could not be read. Try again.'))
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setError(t('Browser menolak akses salin. Pilih teksnya lalu salin secara manual.', 'The browser blocked copying. Select the text and copy it yourself.'))
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label={t('Pilih PDF', 'Choose PDF')} onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">{t('Membuka PDF…', 'Opening PDF…')}</Status>}
      {selected && <PickedFile file={selected.file} detail={pagesText(selected.session.doc.numPages)} onChange={() => { job.current?.abort(); clear(); setError('') }} />}
      {progress && (
        <div className="flex items-center justify-between gap-3">
          <Status tone="info">{progress}</Status>
          {pages && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">{t('Batalkan', 'Cancel')}</button>}
        </div>
      )}
      {pages && !progress && (
        <>
          {empty.length > 0 && (
            <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70">
              <p className="text-sm text-ink-soft">
                {empty.length === pages.length ? t('PDF ini berupa gambar atau scan', 'This PDF is an image or a scan') : t(`Halaman ${empty.slice(0, 8).join(', ')}${empty.length > 8 ? ', dan lainnya' : ''} berupa gambar`, `${plural(empty.length, 'Page')} ${empty.slice(0, 8).join(', ')}${empty.length > 8 ? ', and others' : ''} ${plural(empty.length, 'is an image', 'are images')}`)}{t(', jadi teksnya perlu dibaca dengan OCR.', ', so its text needs to be read with OCR.')}
              </p>
              <Field label={t('Bahasa dokumen', 'Document language')}>
                <select className={inputClass} value={language} onChange={(event) => setLanguage(event.target.value as OcrLanguage)}>
                  <option value="ind">{t('Indonesia', 'Indonesian')}</option>
                  <option value="eng">{t('Inggris', 'English')}</option>
                  <option value="ind+eng">{t('Indonesia dan Inggris', 'Indonesian and English')}</option>
                </select>
              </Field>
              <button type="button" onClick={readScans} className="h-10 w-full rounded-xl bg-gold-soft text-sm font-semibold text-gold">{t('Baca ', 'Read ')}{empty.length}{t(' halaman dengan OCR', ` ${plural(empty.length, 'page')} with OCR`)}</button>
            </div>
          )}
          {text && (
            <>
              <textarea aria-label={t('Teks dari PDF', 'Text from the PDF')} value={text} readOnly
                className="min-h-80 w-full resize-y rounded-xl bg-surface p-3 text-sm leading-relaxed text-ink outline-none ring-1 ring-line focus:ring-gold/60" />
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" checked={markers} className="accent-[var(--gold)]"
                  onChange={(event) => { setMarkers(event.target.checked); setCopied(false); setText(joinPages(pages, event.target.checked)) }} />
                {t('Beri penanda nomor halaman', 'Mark where each page starts')}
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <ActionButton busy={false} onClick={() => void copy()}>{copied ? t('Tersalin', 'Copied') : t('Salin semua teks', 'Copy all text')}</ActionButton>
                <ActionButton busy={false} onClick={() => {
                  downloadBlob(new Blob([text], { type: 'text/plain' }), `${baseName(selected?.file.name ?? 'dokumen')}.txt`)
                  trackDownload('pdf-to-text')
                }}>{t('Unduh .txt', 'Download .txt')}</ActionButton>
              </div>
            </>
          )}
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
