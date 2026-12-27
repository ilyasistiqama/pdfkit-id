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
  const [scan, setScan] = useState<OcrLanguage | 'gambar'>('ind')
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
    setProgress('Menyiapkan…')
    let source: PdfSession | undefined
    try {
      const [{ pdfToWord }, { loadPdf }] = await Promise.all([import('../../core/pdfDocx'), import('../../core/pdf')])
      source = await loadPdf(selected.bytes, undefined, true)
      const { blob, textPages, ocrPages, imagePages } = await pdfToWord(source.doc, scan === 'gambar' ? null : scan, controller.signal,
        (page, total, value) => setProgress(`${value === undefined ? 'Halaman' : 'Membaca scan, halaman'} ${page}/${total}${value === undefined ? '' : ` · ${Math.floor(value * 100)}%`}`))
      downloadBlob(blob, `${baseName(selected.file.name)}.docx`)
      trackDownload('pdf-ke-word')
      setDone([textPages && `${textPages} halaman teks`, ocrPages && `${ocrPages} halaman scan dibaca OCR`, imagePages && `${imagePages} halaman disisipkan sebagai gambar`]
        .filter(Boolean).join(', '))
    } catch {
      if (!controller.signal.aborted) setError('PDF belum bisa diubah ke Word. Coba berkas lain.')
    } finally {
      void source?.destroy().catch(() => {})
      job.current = null
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label="Pilih PDF" onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">Membuka PDF…</Status>}
      {selected && (
        <>
          <PickedFile file={selected.file} detail={`${selected.session.doc.numPages} halaman`} disabled={busy} onChange={() => { clear(); setError(''); setDone('') }} />
          <Field label="Halaman hasil scan">
            <select className={inputClass} value={scan} disabled={busy} onChange={(event) => setScan(event.target.value as typeof scan)}>
              <option value="ind">Baca teksnya (Indonesia)</option>
              <option value="eng">Baca teksnya (Inggris)</option>
              <option value="ind+eng">Baca teksnya (Indonesia dan Inggris)</option>
              <option value="gambar">Sisipkan sebagai gambar</option>
            </select>
          </Field>
          <Status tone="info">
            Paragraf, tabel, gambar, tautan, serta huruf tebal dan miring ikut dibawa. Warna, bentuk hiasan, dan tata letak
            rumit bisa berubah, jadi periksa hasilnya di Word.
          </Status>
          <ActionButton busy={busy} busyLabel={progress} onClick={() => void run()}>Ubah ke Word (.docx)</ActionButton>
          {busy && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">Batalkan</button>}
          {done && <Status tone="ok">Word sudah diunduh: {done}.</Status>}
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
