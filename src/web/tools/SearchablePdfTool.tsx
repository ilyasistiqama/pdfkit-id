import { OCR_LANGUAGE, plural, t } from '../../i18n'
import { explain } from '../../core/online'
import { useEffect, useRef, useState } from 'react'
import { downloadBlob, pdfBlob } from '../../core/download'
import type { OcrLanguage } from '../../core/photoOcr'
import { trackDownload } from '../../site/analytics'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, DropZone, Field, Status, ToolBody, inputClass } from './ToolUi'

export default function SearchablePdfTool() {
  const [file, setFile] = useState<File | null>(null)
  const [language, setLanguage] = useState<OcrLanguage>(OCR_LANGUAGE)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ added: number; existing: number; unreadable: number } | null>(null)
  const job = useRef<AbortController | null>(null)
  useEffect(() => () => job.current?.abort(), [])

  const run = async () => {
    if (!file || job.current) return
    const controller = new AbortController()
    job.current = controller
    setBusy(true)
    setError('')
    setResult(null)
    setProgress(t('Menyiapkan pembaca PDF…', 'Preparing the PDF reader…'))
    try {
      if (!await confirmSignedPdfChange(file, controller.signal)) return
      const { makeSearchablePdf } = await import('../../core/searchablePdf')
      const response = await makeSearchablePdf(new Uint8Array(await file.arrayBuffer()), language, controller.signal,
        (page, total, value) => setProgress(t(`Halaman ${page}/${total}${value === undefined ? '' : ` · ${Math.floor(value * 100)}%`}`, `Page ${page}/${total}${value === undefined ? '' : ` · ${Math.floor(value * 100)}%`}`)))
      controller.signal.throwIfAborted()
      setResult(response)
      if (!response.added && !response.existing) return
      downloadBlob(pdfBlob(response.bytes), `${file.name.replace(/\.pdf$/i, '')}-${t('bisa-dicari', 'searchable')}.pdf`)
      trackDownload('searchable-pdf')
    } catch (cause) {
      if (!controller.signal.aborted) setError(explain(cause, t('PDF gagal diproses. Bila terkunci, lepas dulu lewat Buka Kunci PDF.', 'The PDF could not be processed. If it is locked, remove the password with Unlock PDF first.')))
    } finally {
      job.current = null
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      {!file && <DropZone accept="application/pdf,.pdf" label={t('Pilih PDF hasil scan', 'Choose a scanned PDF')} onFiles={(files) => {
        if (files.length !== 1) { setError(t('Pilih satu PDF hasil scan.', 'Choose one scanned PDF.')); return }
        setFile(files[0]); setError('')
      }} />}
      {file && (
        <>
          <div className="flex items-center justify-between gap-3 rounded-xl bg-sunken p-3">
            <p className="min-w-0 truncate text-sm">{file.name}</p>
            <button type="button" disabled={busy} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline"
              onClick={() => { setFile(null); setResult(null); setError('') }}>{t('Ganti PDF', 'Change PDF')}</button>
          </div>
          <SignedPdfNotice source={file} />
          <Field label={t('Bahasa dokumen', 'Document language')}>
            <select className={inputClass} value={language} disabled={busy} onChange={(event) => setLanguage(event.target.value as OcrLanguage)}>
              <option value="ind">{t('Indonesia', 'Indonesian')}</option>
              <option value="eng">{t('Inggris', 'English')}</option>
              <option value="ind+eng">{t('Indonesia dan Inggris', 'Indonesian and English')}</option>
            </select>
          </Field>
          <ActionButton busy={busy} busyLabel={progress} onClick={() => void run()}>{t('Buat PDF yang bisa dicari', 'Make a searchable PDF')}</ActionButton>
          {busy && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">{t('Batalkan pembacaan', 'Stop reading')}</button>}
          {result && (
            <Status tone={result.unreadable ? 'info' : 'ok'}>
              {t('Teks ditambahkan pada ', 'Text was added to ')}{result.added}{t(' halaman. ', ` ${plural(result.added, 'page')}. `)}{result.existing}{t(' halaman sudah berisi teks.', ` ${plural(result.existing, 'page already has', 'pages already have')} text.`)}
              {result.unreadable > 0 && t(` Teks pada ${result.unreadable} halaman belum terbaca.`, ` The text on ${result.unreadable} ${plural(result.unreadable, 'page')} could not be read.`)}
            </Status>
          )}
        </>
      )}
      {error && <Status tone="error">{error}</Status>}
    </ToolBody>
  )
}
