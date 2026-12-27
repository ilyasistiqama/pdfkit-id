import { useEffect, useState } from 'react'
import { pagesText, t } from '../../i18n'
import { downloadBlob, pdfBlob } from '../../core/download'
import { addPageNumbers, numberFormats, numberPositions, type NumberFormat, type NumberPosition, type PageNumberOptions } from '../../core/pageNumbers'
import { baseName } from '../../core/pdfOps'
import { trackDownload } from '../../site/analytics'
import { PdfResultPreview, useToolPdf } from './PdfToolPreview'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, Choice, DropZone, Field, NumberInput, PickedFile, Status, ToolBody, inputClass } from './ToolUi'

export default function PageNumberTool() {
  const { selected, opening, error: openError, open, clear } = useToolPdf()
  const [options, setOptions] = useState<PageNumberOptions>({
    position: 'bottom-center', format: 'number', start: 1, firstPage: 1, size: 11, margin: 28, color: 'black',
  })
  const [output, setOutput] = useState<Uint8Array | null>(null)
  const [error, setError] = useState('')
  const total = selected?.session.doc.numPages ?? 0
  const bytes = selected?.bytes

  useEffect(() => {
    setOutput(null)
    setError('')
    if (!bytes) return
    let current = true
    const timer = window.setTimeout(() => {
      addPageNumbers(bytes, options)
        .then((result) => { if (current) setOutput(result) })
        .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : t('Nomor halaman belum bisa ditambahkan.', 'Page numbers could not be added.')) })
    }, 250)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [bytes, options])

  const set = (change: Partial<PageNumberOptions>) => setOptions((current) => ({ ...current, ...change }))
  const save = async () => {
    if (!selected || !output || !await confirmSignedPdfChange(selected.file)) return
    downloadBlob(pdfBlob(output), `${baseName(selected.file.name)}-${t('bernomor', 'numbered')}.pdf`)
    trackDownload('page-numbers')
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label={t('Pilih PDF', 'Choose PDF')} onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">{t('Membuka PDF…', 'Opening PDF…')}</Status>}
      {selected && (
        <>
          <PickedFile file={selected.file} detail={pagesText(total)} onChange={() => { clear(); set({ start: 1, firstPage: 1 }) }} />
          <SignedPdfNotice source={selected.file} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Posisi', 'Position')}>
              <select className={inputClass} value={options.position} onChange={(event) => set({ position: event.target.value as NumberPosition })}>
                {Object.entries(numberPositions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label={t('Bentuk nomor', 'Number style')}>
              <select className={inputClass} value={options.format} onChange={(event) => set({ format: event.target.value as NumberFormat })}>
                {Object.entries(numberFormats).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label={t('Mulai dari halaman PDF ke-', 'Start on PDF page')} hint={t('Lewati sampul bila perlu', 'Skip the cover if you like')}>
              <NumberInput min={1} max={total} value={options.firstPage} onChange={(value) => set({ firstPage: Math.trunc(value) })} />
            </Field>
            <Field label={t('Angka pertama', 'First number')}>
              <NumberInput min={0} max={99999} value={options.start} onChange={(value) => set({ start: Math.trunc(value) })} />
            </Field>
            <Field label={t(`Ukuran huruf: ${options.size} pt`, `Text size: ${options.size} pt`)}>
              <input type="range" min={7} max={24} value={options.size} onChange={(event) => set({ size: Number(event.target.value) })} className="w-full accent-[var(--gold)]" />
            </Field>
            <Field label={t(`Jarak dari tepi: ${options.margin} pt`, `Distance from edge: ${options.margin} pt`)}>
              <input type="range" min={10} max={80} value={options.margin} onChange={(event) => set({ margin: Number(event.target.value) })} className="w-full accent-[var(--gold)]" />
            </Field>
          </div>
          <Choice value={options.color} options={[['black', t('Hitam', 'Black')], ['gray', t('Abu-abu', 'Gray')]]} onChange={(color) => set({ color })} />
          {output && <PdfResultPreview bytes={output} firstPage={options.firstPage} />}
          <ActionButton busy={!output && !error} busyLabel={t('Menyiapkan pratinjau…', 'Preparing preview…')} disabled={!output} onClick={() => void save()}>{t('Unduh PDF bernomor', 'Download numbered PDF')}</ActionButton>
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
