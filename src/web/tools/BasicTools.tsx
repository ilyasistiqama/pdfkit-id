import { useState } from 'react'
import { plural, t } from '../../i18n'
import { mergePdfs } from '../../core/pdfOps'
import { downloadBlob, pdfBlob } from '../../core/download'
import { trackDownload } from '../../site/analytics'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, DropZone, Field, FileList, Status, ToolBody, inputClass } from './ToolUi'

export function MergeTool() {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const move = (from: number, to: number) => {
    setFiles((current) => {
      if (to < 0 || to >= current.length) return current
      const next = [...current]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })
  }

  const run = async () => {
    setBusy(true)
    setError('')
    setDone('')
    try {
      if (!await confirmSignedPdfChange(files)) return
      const bytes = await mergePdfs(files, t('Gabungan PDF', 'Merged PDF'))
      downloadBlob(pdfBlob(bytes), t('gabungan.pdf', 'merged.pdf'))
      trackDownload('merge-pdf')
      setDone(t(`${files.length} berkas digabung menjadi gabungan.pdf.`, `${files.length} files merged into merged.pdf.`))
    } catch {
      setError(t('Salah satu berkas tidak bisa dibaca. Pastikan PDF-nya utuh. Bila terkunci, lepas dulu lewat Buka Kunci PDF.', 'One of the files could not be read. Make sure the PDF is complete. If it is locked, remove the password with Unlock PDF first.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      <DropZone
        accept="application/pdf,.pdf"
        multiple
        onFiles={(next) => setFiles((current) => [...current, ...next])}
        compact={files.length > 0}
        label={files.length ? t('Tambah PDF lagi', 'Add another PDF') : t('Pilih beberapa PDF', 'Choose several PDFs')}
        hint={files.length ? undefined : t('Pilih dua berkas atau lebih', 'Choose two or more files')}
      />

      <SignedPdfNotice source={files} />
      <FileList files={files} onRemove={(index) => setFiles((current) => current.filter((_, i) => i !== index))} onMove={move} />

      {error && <Status tone="error">{error}</Status>}
      {done && <Status tone="ok">{done}</Status>}

      <ActionButton busy={busy} disabled={files.length < 2} onClick={() => void run()} busyLabel={t('Menggabung…', 'Merging…')}>
        {t('Gabung ', 'Merge ')}{files.length || ''}{t(' PDF', ` ${plural(files.length, 'PDF')}`)}
      </ActionButton>
      {files.length === 1 && <Status tone="info">{t('Tambahkan minimal satu berkas lagi.', 'Add at least one more file.')}</Status>}
    </ToolBody>
  )
}

export function RotateTool() {
  const [file, setFile] = useState<File | null>(null)
  const [angle, setAngle] = useState(90)
  const [scope, setScope] = useState<'all' | 'odd' | 'even'>('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pageCount, setPageCount] = useState(0)

  const pick = async (next: File) => {
    setError('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      const doc = await PDFDocument.load(new Uint8Array(await next.arrayBuffer()), {
        updateMetadata: false,
      })
      setFile(next)
      setPageCount(doc.getPageCount())
    } catch {
      setError(t('PDF tidak bisa dibaca. Bila terkunci, lepas dulu lewat Buka Kunci PDF.', 'This PDF could not be read. If it is locked, remove the password with Unlock PDF first.'))
    }
  }

  const run = async () => {
    if (!file) return
    const pages: number[] = []
    for (let index = 0; index < pageCount; index++) {
      const even = index % 2 === 1
      if (scope === 'all' || (scope === 'odd' && !even) || (scope === 'even' && even)) pages.push(index)
    }
    if (!pages.length) {
      setError(t('PDF ini tidak punya halaman genap. Pilih "Semua" atau "Ganjil".', 'This PDF has no even pages. Choose "All" or "Odd".'))
      return
    }
    setBusy(true)
    setError('')
    try {
      if (!await confirmSignedPdfChange(file)) return
      const { rotatePdf, baseName } = await import('../../core/pdfOps')
      const bytes = new Uint8Array(await file.arrayBuffer())
      const output = await rotatePdf(bytes, angle, { pages })
      downloadBlob(pdfBlob(output), `${baseName(file.name)}-${t('diputar', 'rotated')}.pdf`)
      trackDownload('rotate-pdf')
    } catch {
      setError(t('Gagal memutar halaman. Coba berkas lain.', 'The pages could not be rotated. Try another file.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      {!file ? (
        <DropZone accept="application/pdf,.pdf" onFiles={(next) => next[0] && void pick(next[0])} label={t('Pilih PDF', 'Choose PDF')} />
      ) : (
        <>
          <div className="rounded-2xl bg-surface p-4 ring-1 ring-line/70">
            <p className="text-sm font-medium text-ink">{file.name}</p>
            <p className="text-xs text-muted">{pageCount}{t(' halaman', ` ${plural(pageCount, 'page')}`)}</p>
          </div>

          <SignedPdfNotice source={file} />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Sudut putar', 'Rotation angle')}>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-sunken p-1">
                {[90, 180, 270].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAngle(value)}
                    aria-pressed={angle === value}
                    className={
                      angle === value
                        ? 'rounded-lg bg-surface min-h-10 text-sm font-medium text-ink ring-1 ring-line'
                        : 'rounded-lg min-h-10 text-sm text-muted'
                    }
                  >
                    {value}°
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t('Halaman', 'Page')}>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-sunken p-1">
                {([
                  ['all', t('Semua', 'All')],
                  ['odd', t('Ganjil', 'Odd')],
                  ['even', t('Genap', 'Even')],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setScope(value)}
                    aria-pressed={scope === value}
                    className={
                      scope === value
                        ? 'rounded-lg bg-surface min-h-10 text-sm font-medium text-ink ring-1 ring-line'
                        : 'rounded-lg min-h-10 text-sm text-muted'
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          {error && <Status tone="error">{error}</Status>}

          <ActionButton busy={busy} onClick={() => void run()} busyLabel={t('Memutar…', 'Rotating…')}>
            {t('Putar dan unduh', 'Rotate and download')}
          </ActionButton>
          <button
            type="button"
            onClick={() => {
              setFile(null)
              setError('')
            }}
            className="min-h-10 text-sm font-medium text-gold hover:underline"
          >
            {t('Ganti berkas', 'Change file')}
          </button>
        </>
      )}

      {error && !file && <Status tone="error">{error}</Status>}
    </ToolBody>
  )
}

export function WatermarkTool() {
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState(t('RAHASIA', 'CONFIDENTIAL'))
  const [opacity, setOpacity] = useState(0.18)
  const [fontSize, setFontSize] = useState(64)
  const [color, setColor] = useState<'gray' | 'red' | 'blue'>('gray')
  const [diagonal, setDiagonal] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      if (!await confirmSignedPdfChange(file)) return
      const { watermarkPdf, baseName } = await import('../../core/pdfOps')
      const output = await watermarkPdf(
        new Uint8Array(await file.arrayBuffer()),
        { text, opacity, fontSize, color, diagonal },
      )
      downloadBlob(pdfBlob(output), `${baseName(file.name)}-watermark.pdf`)
      trackDownload('watermark-pdf')
    } catch (cause) {
      setError(cause instanceof Error && cause.cause ? cause.message : t('Gagal menambahkan watermark. Coba berkas lain.', 'The watermark could not be added. Try another file.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      {!file ? (
        <DropZone accept="application/pdf,.pdf" onFiles={(next) => next[0] && setFile(next[0])} label={t('Pilih PDF', 'Choose PDF')} />
      ) : (
        <>
          <div className="rounded-2xl bg-surface p-4 ring-1 ring-line/70">
            <p className="text-sm font-medium text-ink">{file.name}</p>
          </div>

          <SignedPdfNotice source={file} />

          <Field label={t('Teks watermark', 'Watermark text')}>
            <input value={text} onChange={(event) => setText(event.target.value)} className={inputClass} maxLength={40} />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Warna', 'Color')}>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-sunken p-1">
                {([['gray', t('Abu', 'Gray')], ['red', t('Merah', 'Red')], ['blue', t('Biru', 'Blue')]] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setColor(value)}
                    aria-pressed={color === value}
                    className={
                      color === value
                        ? 'rounded-lg bg-surface min-h-10 text-sm font-medium text-ink ring-1 ring-line'
                        : 'rounded-lg min-h-10 text-sm text-muted'
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t('Posisi', 'Position')}>
              <button
                type="button"
                onClick={() => setDiagonal((value) => !value)}
                aria-pressed={diagonal}
                className="flex h-10 w-full items-center justify-between rounded-xl bg-surface px-3 text-sm ring-1 ring-line"
              >
                <span>{diagonal ? t('Miring 35°', 'Tilted 35°') : t('Mendatar', 'Straight')}</span>
                <span className={diagonal ? 'text-gold' : 'text-muted'}>{diagonal ? t('Aktif', 'On') : t('Mati', 'Off')}</span>
              </button>
            </Field>
          </div>

          <Field label={t(`Ukuran huruf: ${fontSize} pt`, `Text size: ${fontSize} pt`)}>
            <input
              type="range"
              min={16}
              max={140}
              value={fontSize}
              onChange={(event) => setFontSize(Number(event.target.value))}
              className="w-full accent-[var(--gold)]"
            />
          </Field>

          <Field label={t(`Kepekatan: ${Math.round(opacity * 100)}%`, `Strength: ${Math.round(opacity * 100)}%`)}>
            <input
              type="range"
              min={5}
              max={80}
              value={Math.round(opacity * 100)}
              onChange={(event) => setOpacity(Number(event.target.value) / 100)}
              className="w-full accent-[var(--gold)]"
            />
          </Field>

          {error && <Status tone="error">{error}</Status>}

          <ActionButton busy={busy} onClick={() => void run()} busyLabel={t('Menambahkan…', 'Adding…')}>
            {t('Tambah watermark dan unduh', 'Add watermark and download')}
          </ActionButton>
          <button
            type="button"
            onClick={() => {
              setFile(null)
              setError('')
            }}
            className="min-h-10 text-sm font-medium text-gold hover:underline"
          >
            {t('Ganti berkas', 'Change file')}
          </button>
        </>
      )}
    </ToolBody>
  )
}
