import { useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import { plural, t } from '../../i18n'
import { parseRanges, splitPdf } from '../../core/pdfOps'
import { downloadAll, formatBytes, pdfBlob, type OutputFile } from '../../core/download'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, DropZone, Field, Status, ToolBody, inputClass } from './ToolUi'

export function SplitTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [mode, setMode] = useState<'range' | 'separate'>('range')
  const [ranges, setRanges] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [outputs, setOutputs] = useState<{ name: string; size: number }[] | null>(null)
  const [pending, setPending] = useState<OutputFile[]>([])

  const pick = async (next: File) => {
    setError('')
    setOutputs(null)
    try {
      const doc = await PDFDocument.load(new Uint8Array(await next.arrayBuffer()), {
        updateMetadata: false,
      })
      const total = doc.getPageCount()
      setFile(next)
      setPageCount(total)
      setRanges(`1-${total}`)
    } catch {
      setError(t('PDF tidak bisa dibaca. Bila terkunci, lepas dulu lewat Buka Kunci PDF.', 'This PDF could not be read. If it is locked, remove the password with Unlock PDF first.'))
    }
  }

  const run = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    setOutputs(null)
    try {
      if (!await confirmSignedPdfChange(file)) return
      const bytes = new Uint8Array(await file.arrayBuffer())
      const parsed = mode === 'range' ? parseRanges(ranges, pageCount) : [{ from: 1, to: pageCount }]
      const results = await splitPdf(bytes, parsed, mode === 'separate', file.name.replace(/\.pdf$/i, ''))
      setPending(results.map((item) => ({ name: item.name, blob: pdfBlob(item.bytes) })))
      setOutputs(
        results.map((item) => ({ name: item.name, size: item.bytes.byteLength })),
      )
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Gagal memisah PDF.', 'The PDF could not be split.'))
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    if (!pending.length) return
    await downloadAll(
      pending,
      'split-pdf',
      `${file?.name.replace(/\.pdf$/i, '') ?? 'halaman'}-${t('pisah', 'split')}.zip`,
    )
  }

  return (
    <ToolBody>
      {!file ? (
        <DropZone accept="application/pdf,.pdf" onFiles={(next) => next[0] && void pick(next[0])} label={t('Pilih PDF', 'Choose PDF')} />
      ) : (
        <>
          <div className="rounded-2xl bg-surface p-4 ring-1 ring-line/70">
            <p className="text-sm font-medium text-ink">{file.name}</p>
            <p className="text-xs text-muted">
              {pageCount}{t(' halaman · ', ` ${plural(pageCount, 'page')} · `)}{formatBytes(file.size)}
            </p>
          </div>

          <SignedPdfNotice source={file} />

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1">
            {([
              ['range', t('Rentang halaman', 'Page range')],
              ['separate', t('Tiap halaman', 'Every page')],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                aria-pressed={mode === value}
                className={
                  mode === value
                    ? 'rounded-lg bg-surface py-2 text-sm font-medium text-ink ring-1 ring-line'
                    : 'rounded-lg py-2 text-sm text-muted'
                }
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'range' && (
            <Field label={t('Rentang', 'Range')} hint={t('contoh: 1-3, 5, 8-10', 'example: 1-3, 5, 8-10')}>
              <input value={ranges} onChange={(event) => setRanges(event.target.value)} className={inputClass} />
            </Field>
          )}

          {error && <Status tone="error">{error}</Status>}

          <ActionButton busy={busy} onClick={() => void run()} busyLabel={t('Memisah…', 'Splitting…')}>
            {mode === 'separate' ? t(`Pecah jadi ${pageCount} berkas`, `Split into ${pageCount} ${plural(pageCount, 'file')}`) : t('Buat berkas', 'Create file')}
          </ActionButton>

          {outputs && (
            <div className="rounded-2xl bg-surface p-4 ring-1 ring-line/70">
              <p className="text-sm font-medium text-ink">{outputs.length}{t(' berkas siap', ` ${plural(outputs.length, 'file')} ready`)}</p>
              <ul className="mt-2 space-y-1">
                {outputs.map((item) => (
                  <li key={item.name} className="flex justify-between gap-3 text-sm">
                    <span className="truncate text-ink-soft">{item.name}</span>
                    <span className="shrink-0 text-muted tabular-nums">{formatBytes(item.size)}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => void save()}
                className="mt-3 h-11 w-full rounded-xl bg-gold-soft text-sm font-semibold text-gold transition hover:bg-gold/15"
              >
                {t('Unduh semua', 'Download all')}
              </button>
              {outputs.length > 1 && (
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  {t('Berkas digabung dalam satu ZIP agar dapat diunduh sekali klik.', 'The files are in one ZIP so you can download them with one click.')}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setFile(null)
              setOutputs(null)
              setPending([])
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
