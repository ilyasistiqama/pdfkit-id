import { useEffect, useRef, useState } from 'react'
import { LOCALE, t } from '../../i18n'
import { compressPdf, type CompressedPdf } from '../../core/compressPdf'
import { downloadBlob, formatBytes, pdfBlob } from '../../core/download'
import { baseName } from '../../core/pdfOps'
import { trackDownload } from '../../site/analytics'
import { PdfResultPreview } from './PdfToolPreview'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, DropZone, Field, Progress, Status, ToolBody, inputClass } from './ToolUi'

const presets = {
  light: { scale: 2, quality: 0.92 },
  balanced: { scale: 1.5, quality: 0.8 },
  strong: { scale: 1, quality: 0.62 },
} as const

const units = { KB: 1000, MB: 1_000_000 }

type Result = CompressedPdf & { target?: number }

export default function CompressTool() {
  const [file, setFile] = useState<File | null>(null)
  const [method, setMethod] = useState<'retain' | 'image'>('image')
  const [level, setLevel] = useState<keyof typeof presets>('balanced')
  const [targetMode, setTargetMode] = useState(false)
  const [targetValue, setTargetValue] = useState('2')
  const [targetUnit, setTargetUnit] = useState<keyof typeof units>('MB')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [preview, setPreview] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const job = useRef<AbortController | null>(null)
  useEffect(() => () => { job.current?.abort(); job.current = null }, [])

  const target = targetMode ? Math.floor(Number(targetValue) * units[targetUnit]) : undefined
  const invalidTarget = target !== undefined && (!Number.isSafeInteger(target) || target < 1)

  const resetResult = () => {
    setResult(null)
    setPreview(false)
    setError('')
  }

  const run = async () => {
    if (!file || invalidTarget || job.current) return
    const controller = new AbortController()
    job.current = controller
    setBusy(true)
    resetResult()
    setProgress({ done: 0, total: 0 })
    try {
      const output = await compressPdf(new Uint8Array(await file.arrayBuffer()), {
        title: baseName(file.name), method, target, preset: presets[level], signal: controller.signal,
        onProgress: (done, total) => setProgress({ done, total }),
      })
      controller.signal.throwIfAborted()
      setResult({ ...output, target })
    } catch {
      if (!controller.signal.aborted) setError(t('Gagal mengompres. Pastikan PDF utuh, tidak terkunci, dan coba metode lain.', 'The PDF could not be compressed. Make sure it is complete and not locked, or try the other method.'))
    } finally {
      if (job.current === controller) {
        job.current = null
        setBusy(false)
      }
    }
  }

  if (!file) return (
    <ToolBody>
      <DropZone accept="application/pdf,.pdf" label={t('Pilih PDF', 'Choose PDF')} onFiles={(files) => {
        if (files.length === 1) { setFile(files[0]); resetResult() }
        else setError(t('Pilih satu PDF.', 'Choose one PDF.'))
      }} />
      {error && <Status tone="error">{error}</Status>}
    </ToolBody>
  )

  const after = result?.bytes.length ?? 0
  const saved = result ? Math.round((1 - after / file.size) * 100) : 0

  return (
    <ToolBody>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{file.name}</p>
          <p className="text-xs text-muted">{formatBytes(file.size)}</p>
        </div>
        <button type="button" disabled={busy} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline disabled:opacity-40"
          onClick={() => { setFile(null); resetResult() }}>{t('Ganti berkas', 'Change file')}</button>
      </div>
      <SignedPdfNotice source={file} />

      <fieldset disabled={busy} className="space-y-3 disabled:opacity-60" onChange={resetResult}>
        <Field label={t('Metode kompresi', 'Compression method')}>
          <select className={inputClass} value={method} onChange={(event) => setMethod(event.target.value as typeof method)}>
            <option value="image">{t('Ubah halaman jadi gambar', 'Turn pages into images')}</option>
            <option value="retain">{t('Pertahankan teks dan tautan', 'Keep text and links')}</option>
          </select>
        </Field>
        <p className="text-xs text-muted">
          {method === 'retain' ? t('Tampilan dan isi halaman tidak berubah. Ukurannya bisa jadi hanya berkurang sedikit, tergantung berkasnya.', 'The look and content of the pages do not change. The size may only go down a little, depending on the file.')
            : t('Teks pada hasilnya tidak bisa disalin atau dicari lagi, dan tautannya tidak bisa diklik.', 'Text in the result can no longer be copied or searched, and links cannot be clicked.')}
        </p>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={targetMode} onChange={(event) => setTargetMode(event.target.checked)}
            className="accent-[var(--gold)]" />{t(' Tetapkan ukuran maksimum', ' Set a maximum size')}
        </label>
        {targetMode ? (
          <div className="grid grid-cols-[1fr_6rem] gap-2">
            <Field label={t('Target ukuran', 'Target size')}><input className={inputClass} type="number" min="0.001" step="any" inputMode="decimal"
              value={targetValue} onChange={(event) => setTargetValue(event.target.value)} /></Field>
            <Field label={t('Satuan', 'Unit')}><select className={inputClass} value={targetUnit}
              onChange={(event) => setTargetUnit(event.target.value as keyof typeof units)}>
              <option>KB</option><option>MB</option>
            </select></Field>
          </div>
        ) : method === 'image' && (
          <Field label={t('Tingkat kompresi', 'Compression level')}>
            <select className={inputClass} value={level} onChange={(event) => setLevel(event.target.value as keyof typeof presets)}>
              <option value="light">{t('Ringan', 'Light')}</option><option value="balanced">{t('Seimbang', 'Balanced')}</option><option value="strong">{t('Kuat', 'Strong')}</option>
            </select>
          </Field>
        )}
      </fieldset>

      {busy && <Progress value={progress.done} total={progress.total} unit={t('langkah', 'step')} />}
      {error && <Status tone="error">{error}</Status>}
      {invalidTarget && <Status tone="info">{t('Masukkan ukuran maksimum yang lebih besar dari nol.', 'Enter a maximum size greater than zero.')}</Status>}
      <ActionButton busy={busy} disabled={invalidTarget} onClick={() => void run()} busyLabel={t('Mengompres…', 'Compressing…')}>{t('Kompres PDF', 'Compress PDF')}</ActionButton>
      {busy && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">{t('Batalkan kompresi', 'Stop compressing')}</button>}

      {result && (
        <section className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70">
          <h2 className="text-sm font-medium">{formatBytes(file.size)} → {formatBytes(after)}{saved > 0 && t(` · hemat ${saved}%`, ` · ${saved}% smaller`)}</h2>
          {result.target !== undefined && (
            <Status tone={after <= result.target ? 'ok' : 'info'}>
              {after <= result.target ? t('Ukuran memenuhi target', 'The size meets the target') : t('Target belum tercapai', 'Target not reached')} · {after.toLocaleString(LOCALE)}{t(' byte dari batas ', ' bytes from the limit ')}{result.target.toLocaleString(LOCALE)}{t(' byte.', ' bytes.')}
            </Status>
          )}
          <p className="text-xs text-muted">{result.mode === 'original' ? t('Berkas asli dipertahankan.', 'The original file is kept.')
            : result.mode === 'retain' ? t('Hasil tetap menyimpan teks dan tautan yang ada.', 'The result keeps its text and links.') : t('Hasil berisi halaman gambar.', 'The result contains page images.')}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-expanded={preview} onClick={() => setPreview(!preview)}
              className="rounded-xl bg-sunken px-4 py-2 text-sm">{preview ? t('Tutup pratinjau', 'Close preview') : t('Pratinjau kualitas', 'Preview quality')}</button>
            <button type="button" onClick={async () => {
              if (result.mode !== 'original' && !await confirmSignedPdfChange(file)) return
              downloadBlob(pdfBlob(result.bytes), `${baseName(file.name)}-${result.mode === 'original' ? t('salinan', 'copy') : t('kompres', 'compressed')}.pdf`)
              trackDownload('compress-pdf')
            }} className="rounded-xl bg-gold-soft px-4 py-2 text-sm font-semibold text-gold">{t('Unduh hasil', 'Download result')}</button>
          </div>
          {preview && <PdfResultPreview bytes={result.bytes} />}
        </section>
      )}
    </ToolBody>
  )
}
