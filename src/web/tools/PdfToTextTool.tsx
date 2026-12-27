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
  const [language, setLanguage] = useState<OcrLanguage>('ind')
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
    } catch {
      if (!controller.signal.aborted) setError(failure)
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
    setProgress('Mengambil teks…')
    void start((signal) => extractPdfText(doc, signal, (page) => setProgress(`Halaman ${page}/${doc.numPages}`)), 'Teks belum bisa diambil dari PDF ini.')
    return () => job.current?.abort()
    // Pembacaan hanya dimulai saat berkas berganti; pilihan lain cukup menyusun ulang hasilnya.
  }, [selected])

  const readScans = () => {
    if (!selected || !pages) return
    setProgress('Menyiapkan pembaca scan…')
    void start(async (signal) => {
      const found = await ocrPdfPages(selected.session.doc, empty, language, signal,
        (page, value) => setProgress(`Membaca halaman ${page}${value === undefined ? '' : ` · ${Math.floor(value * 100)}%`}`))
      const byPage = new Map(found.map((item) => [item.page, item]))
      return pages.map((page) => byPage.get(page.page) ?? page)
    }, 'Halaman scan belum bisa dibaca. Coba lagi.')
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setError('Browser menolak akses salin. Pilih teksnya lalu salin secara manual.')
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label="Pilih PDF" onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">Membuka PDF…</Status>}
      {selected && <PickedFile file={selected.file} detail={`${selected.session.doc.numPages} halaman`} onChange={() => { job.current?.abort(); clear(); setError('') }} />}
      {progress && (
        <div className="flex items-center justify-between gap-3">
          <Status tone="info">{progress}</Status>
          {pages && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">Batalkan</button>}
        </div>
      )}
      {pages && !progress && (
        <>
          {empty.length > 0 && (
            <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70">
              <p className="text-sm text-ink-soft">
                {empty.length === pages.length ? 'PDF ini berupa gambar atau scan' : `Halaman ${empty.slice(0, 8).join(', ')}${empty.length > 8 ? ', dan lainnya' : ''} berupa gambar`}, jadi teksnya perlu dibaca dengan OCR.
              </p>
              <Field label="Bahasa dokumen">
                <select className={inputClass} value={language} onChange={(event) => setLanguage(event.target.value as OcrLanguage)}>
                  <option value="ind">Indonesia</option>
                  <option value="eng">Inggris</option>
                  <option value="ind+eng">Indonesia dan Inggris</option>
                </select>
              </Field>
              <button type="button" onClick={readScans} className="h-10 w-full rounded-xl bg-gold-soft text-sm font-semibold text-gold">Baca {empty.length} halaman dengan OCR</button>
            </div>
          )}
          {text && (
            <>
              <textarea aria-label="Teks dari PDF" value={text} readOnly
                className="min-h-80 w-full resize-y rounded-xl bg-surface p-3 text-sm leading-relaxed text-ink outline-none ring-1 ring-line focus:ring-gold/60" />
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input type="checkbox" checked={markers} className="accent-[var(--gold)]"
                  onChange={(event) => { setMarkers(event.target.checked); setCopied(false); setText(joinPages(pages, event.target.checked)) }} />
                Beri penanda nomor halaman
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <ActionButton busy={false} onClick={() => void copy()}>{copied ? 'Tersalin' : 'Salin semua teks'}</ActionButton>
                <ActionButton busy={false} onClick={() => {
                  downloadBlob(new Blob([text], { type: 'text/plain' }), `${baseName(selected?.file.name ?? 'dokumen')}.txt`)
                  trackDownload('pdf-ke-teks')
                }}>Unduh .txt</ActionButton>
              </div>
            </>
          )}
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
