import { useEffect, useState } from 'react'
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
    position: 'bawah-tengah', format: 'angka', start: 1, firstPage: 1, size: 11, margin: 28, color: 'hitam',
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
        .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : 'Nomor halaman belum bisa ditambahkan.') })
    }, 250)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [bytes, options])

  const set = (change: Partial<PageNumberOptions>) => setOptions((current) => ({ ...current, ...change }))
  const save = async () => {
    if (!selected || !output || !await confirmSignedPdfChange(selected.file)) return
    downloadBlob(pdfBlob(output), `${baseName(selected.file.name)}-bernomor.pdf`)
    trackDownload('nomor-halaman-pdf')
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label="Pilih PDF" onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">Membuka PDF…</Status>}
      {selected && (
        <>
          <PickedFile file={selected.file} detail={`${total} halaman`} onChange={() => { clear(); set({ start: 1, firstPage: 1 }) }} />
          <SignedPdfNotice source={selected.file} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Posisi">
              <select className={inputClass} value={options.position} onChange={(event) => set({ position: event.target.value as NumberPosition })}>
                {Object.entries(numberPositions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label="Bentuk nomor">
              <select className={inputClass} value={options.format} onChange={(event) => set({ format: event.target.value as NumberFormat })}>
                {Object.entries(numberFormats).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label="Mulai dari halaman PDF ke-" hint="Lewati sampul bila perlu">
              <NumberInput min={1} max={total} value={options.firstPage} onChange={(value) => set({ firstPage: Math.trunc(value) })} />
            </Field>
            <Field label="Angka pertama">
              <NumberInput min={0} max={99999} value={options.start} onChange={(value) => set({ start: Math.trunc(value) })} />
            </Field>
            <Field label={`Ukuran huruf: ${options.size} pt`}>
              <input type="range" min={7} max={24} value={options.size} onChange={(event) => set({ size: Number(event.target.value) })} className="w-full accent-[var(--gold)]" />
            </Field>
            <Field label={`Jarak dari tepi: ${options.margin} pt`}>
              <input type="range" min={10} max={80} value={options.margin} onChange={(event) => set({ margin: Number(event.target.value) })} className="w-full accent-[var(--gold)]" />
            </Field>
          </div>
          <Choice value={options.color} options={[['hitam', 'Hitam'], ['abu', 'Abu-abu']]} onChange={(color) => set({ color })} />
          {output && <PdfResultPreview bytes={output} firstPage={options.firstPage} />}
          <ActionButton busy={!output && !error} busyLabel="Menyiapkan pratinjau…" disabled={!output} onClick={() => void save()}>Unduh PDF bernomor</ActionButton>
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
