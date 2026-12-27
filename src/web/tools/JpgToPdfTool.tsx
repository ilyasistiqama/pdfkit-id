import { useState } from 'react'
import { plural, t } from '../../i18n'
import { imagesToPdf, uniqueName } from '../../core/pdfOps'
import { downloadBlob, pdfBlob } from '../../core/download'
import { trackDownload } from '../../site/analytics'
import { PHOTO_ACCEPT, PHOTO_HINT } from '../../core/photoInput'
import { ActionButton, DropZone, Field, FileList, Status, ToolBody } from './ToolUi'

export function JpgToPdfTool() {
  const [files, setFiles] = useState<File[]>([])
  const [layout, setLayout] = useState<'a4' | 'auto'>('a4')
  const [margin, setMargin] = useState(24)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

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
    try {
      const output = await imagesToPdf(files, { layout, margin: layout === 'a4' ? margin : 0 }, t('Foto ke PDF', 'Photo to PDF'))
      downloadBlob(pdfBlob(output), uniqueName(t('gambar.pdf', 'images.pdf'), new Set()))
      trackDownload('photo-to-pdf')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Gagal membuat PDF dari gambar.', 'The PDF could not be made from these images.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      <DropZone
        accept={PHOTO_ACCEPT}
        multiple
        onFiles={(next) => setFiles((current) => [...current, ...next])}
        compact={files.length > 0}
        label={files.length ? t('Tambah foto lagi', 'Add more photos') : t('Pilih beberapa foto', 'Choose several photos')}
        hint={files.length ? undefined : t(`${PHOTO_HINT} sesuai dukungan browser`, `${PHOTO_HINT}, depending on your browser`)}
      />

      <FileList files={files} onRemove={(index) => setFiles((current) => current.filter((_, i) => i !== index))} onMove={move} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('Ukuran halaman', 'Page size')}>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1">
            {([
              ['a4', 'A4'],
              ['auto', t('Ikut gambar', 'Match image')],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setLayout(value)}
                aria-pressed={layout === value}
                className={
                  layout === value
                    ? 'rounded-lg bg-surface min-h-10 text-sm font-medium text-ink ring-1 ring-line'
                    : 'rounded-lg min-h-10 text-sm text-muted'
                }
              >
                {label}
              </button>
            ))}
          </div>
        </Field>

        {layout === 'a4' && (
          <Field label={`Margin: ${margin} pt`}>
            <input
              type="range"
              min={0}
              max={72}
              step={4}
              value={margin}
              onChange={(event) => setMargin(Number(event.target.value))}
              className="w-full accent-[var(--gold)]"
            />
          </Field>
        )}
      </div>

      {error && <Status tone="error">{error}</Status>}

      <ActionButton busy={busy} disabled={!files.length} onClick={() => void run()} busyLabel={t('Menyusun…', 'Arranging…')}>
        {t('Buat PDF (', 'Create PDF (')}{files.length}{t(' halaman)', ` ${plural(files.length, 'page')})`)}
      </ActionButton>
    </ToolBody>
  )
}
