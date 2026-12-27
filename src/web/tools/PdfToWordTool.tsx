import { OCR_LANGUAGE, pagesText, plural, t } from '../../i18n'
import { explain } from '../../core/online'
import { useEffect, useRef, useState } from 'react'
import { downloadBlob } from '../../core/download'
import type { PdfSession } from '../../core/pdf'
import type { OcrLanguage } from '../../core/photoOcr'
import { baseName } from '../../core/pdfOps'
import { trackDownload } from '../../site/analytics'
import { useToolPdf } from './PdfToolPreview'
import { ActionButton, DropZone, Field, PickedFile, Status, ToolBody, inputClass } from './ToolUi'

export default function PdfToWordTool() {
  const { selected, opening, error: openError, open, clear } = useToolPdf()
  const [scan, setScan] = useState<OcrLanguage | 'image'>(OCR_LANGUAGE)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const job = useRef<AbortController | null>(null)
  useEffect(() => () => job.current?.abort(), [])

  const run = async () => {
    if (!selected || job.current) return
    const controller = new AbortController()
    job.current = controller
    setBusy(true)
    setError('')
    setDone('')
    setProgress(t('Menyiapkan…', 'Preparing…'))
    let source: PdfSession | undefined
    try {
      const [{ pdfToWord }, { loadPdf }] = await Promise.all([import('../../core/pdfDocx'), import('../../core/pdf')])
      source = await loadPdf(selected.bytes, undefined, true)
      const { blob, textPages, ocrPages, imagePages } = await pdfToWord(source.doc, scan === 'image' ? null : scan, controller.signal,
        (page, total, value) => setProgress(`${value === undefined ? t('Halaman', 'Page') : t('Membaca scan, halaman', 'Reading scan, page')} ${page}/${total}${value === undefined ? '' : ` · ${Math.floor(value * 100)}%`}`))
      downloadBlob(blob, `${baseName(selected.file.name)}.docx`)
      trackDownload('pdf-to-word')
      setDone([textPages && t(`${textPages} halaman teks`, `${textPages} text ${plural(textPages, 'page')}`), ocrPages && t(`${ocrPages} halaman scan dibaca OCR`, `${ocrPages} scanned ${plural(ocrPages, 'page')} read with OCR`), imagePages && t(`${imagePages} halaman disisipkan sebagai gambar`, `${imagePages} ${plural(imagePages, 'page')} inserted as images`)]
        .filter(Boolean).join(', '))
    } catch (cause) {
      if (!controller.signal.aborted) setError(explain(cause, t('PDF belum bisa diubah ke Word. Coba berkas lain.', 'The PDF could not be converted to Word. Try another file.')))
    } finally {
      void source?.destroy().catch(() => {})
      job.current = null
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label={t('Pilih PDF', 'Choose PDF')} onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">{t('Membuka PDF…', 'Opening PDF…')}</Status>}
      {selected && (
        <>
          <PickedFile file={selected.file} detail={pagesText(selected.session.doc.numPages)} disabled={busy} onChange={() => { clear(); setError(''); setDone('') }} />
          <Field label={t('Halaman hasil scan', 'Scanned pages')}>
            <select className={inputClass} value={scan} disabled={busy} onChange={(event) => setScan(event.target.value as typeof scan)}>
              <option value="ind">{t('Baca teksnya (Indonesia)', 'Read the text (Indonesian)')}</option>
              <option value="eng">{t('Baca teksnya (Inggris)', 'Read the text (English)')}</option>
              <option value="ind+eng">{t('Baca teksnya (Indonesia dan Inggris)', 'Read the text (Indonesian and English)')}</option>
              <option value="image">{t('Sisipkan sebagai gambar', 'Insert as images')}</option>
            </select>
          </Field>
          <Status tone="info">
            {t('Paragraf, tabel, gambar, tautan, serta huruf tebal dan miring ikut dibawa. Warna, bentuk hiasan, dan tata letak rumit bisa berubah, jadi periksa hasilnya di Word.', 'Paragraphs, tables, images, links, and bold and italic text are carried over. Colors, decorations, and complex layouts can change, so check the result in Word.')}
          </Status>
          <ActionButton busy={busy} busyLabel={progress} onClick={() => void run()}>{t('Ubah ke Word (.docx)', 'Convert to Word (.docx)')}</ActionButton>
          {busy && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">{t('Batalkan', 'Cancel')}</button>}
          {done && <Status tone="ok">{t('Word sudah diunduh: ', 'Word file downloaded: ')}{done}.</Status>}
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
