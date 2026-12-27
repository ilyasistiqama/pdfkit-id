import { useState } from 'react'
import { plural, t } from '../../i18n'
import { rasterizePdf } from '../../core/raster'
import { downloadAll, formatBytes, type OutputFile } from '../../core/download'
import { ActionButton, DropZone, Field, Progress, Status, ToolBody } from './ToolUi'

export function PdfToJpgTool() {
  const [file, setFile] = useState<File | null>(null)
  const [format, setFormat] = useState<'jpeg' | 'png'>('jpeg')
  const [quality, setQuality] = useState(0.9)
  const [scale, setScale] = useState(2)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [outputs, setOutputs] = useState<OutputFile[]>([])
  const [total, setTotal] = useState(0)

  const run = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    setOutputs([])
    setProgress({ done: 0, total: 0 })
    try {
      const images = await rasterizePdf(
        new Uint8Array(await file.arrayBuffer()),
        { scale, format, quality },
        (done, count) => setProgress({ done, total: count }),
      )
      const base = file.name.replace(/\.pdf$/i, '')
      const files = images.map((image) => ({
        name: `${base}-${t('hal', 'page')}-${String(image.page).padStart(2, '0')}.${format === 'jpeg' ? 'jpg' : 'png'}`,
        blob: image.blob,
      }))
      setOutputs(files)
      setTotal(files.reduce((sum, item) => sum + item.blob.size, 0))
    } catch {
      setError(t('Gagal mengubah PDF menjadi gambar. Coba berkas lain atau turunkan resolusi.', 'The PDF could not be turned into images. Try another file or a lower resolution.'))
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
            <p className="text-xs text-muted">{formatBytes(file.size)}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Format">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1">
                {([
                  ['jpeg', 'JPG'],
                  ['png', 'PNG'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFormat(value)}
                    aria-pressed={format === value}
                    className={
                      format === value
                        ? 'rounded-lg bg-surface min-h-10 text-sm font-medium text-ink ring-1 ring-line'
                        : 'rounded-lg min-h-10 text-sm text-muted'
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t('Resolusi', 'Resolution')}>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-sunken p-1">
                {([
                  [1, '72 dpi'],
                  [2, '144 dpi'],
                  [3, '216 dpi'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setScale(value)}
                    aria-pressed={scale === value}
                    className={
                      scale === value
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

          {format === 'jpeg' && (
            <Field label={t(`Kualitas: ${Math.round(quality * 100)}%`, `Quality: ${Math.round(quality * 100)}%`)}>
              <input
                type="range"
                min={50}
                max={100}
                value={Math.round(quality * 100)}
                onChange={(event) => setQuality(Number(event.target.value) / 100)}
                className="w-full accent-[var(--gold)]"
              />
            </Field>
          )}

          {progress.total > 0 && <Progress value={progress.done} total={progress.total} />}
          {error && <Status tone="error">{error}</Status>}

          <ActionButton busy={busy} onClick={() => void run()} busyLabel={t('Mengubah halaman jadi gambar…', 'Turning pages into images…')}>
            {t('Ubah ke gambar', 'Convert to images')}
          </ActionButton>

          {outputs.length > 0 && (
            <div className="rounded-2xl bg-surface p-4 ring-1 ring-line/70">
              <p className="text-sm font-medium text-ink">
                {outputs.length}{t(' gambar siap · ', ` ${plural(outputs.length, 'image')} ready · `)}{formatBytes(total)}
              </p>
              <button
                type="button"
                onClick={() =>
                  void downloadAll(
                    outputs,
                    'pdf-to-jpg',
                    `${file?.name.replace(/\.pdf$/i, '') ?? 'gambar'}-jpg.zip`,
                  )
                }
                className="mt-3 h-11 w-full rounded-xl bg-gold-soft text-sm font-semibold text-gold transition hover:bg-gold/15"
              >
                {t('Unduh semua gambar', 'Download all images')}
              </button>
              {outputs.length > 1 && (
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  {t('Gambar digabung dalam satu ZIP agar dapat diunduh sekali klik.', 'The images are in one ZIP so you can download them with one click.')}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setFile(null)
              setOutputs([])
              setProgress({ done: 0, total: 0 })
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
