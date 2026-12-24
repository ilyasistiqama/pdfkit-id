import { useState } from 'react'
import { downloadBlob, pdfBlob } from '../../core/download'
import { countFlattenable, flattenPdf } from '../../core/flattenPdf'
import { baseName } from '../../core/pdfOps'
import { trackDownload } from '../../site/analytics'
import { useToolPdf } from './PdfToolPreview'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, DropZone, PickedFile, Status, ToolBody } from './ToolUi'

export default function FlattenPdfTool() {
  const { selected, opening, error: openError, open, clear } = useToolPdf()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const run = async () => {
    if (!selected) return
    setBusy(true)
    setError('')
    setDone('')
    try {
      const { fields, notes } = await countFlattenable(selected.bytes)
      if (!fields && !notes) {
        setDone('PDF ini tidak punya kolom formulir atau catatan, jadi sudah rata sejak awal.')
        return
      }
      if (!await confirmSignedPdfChange(selected.file)) return
      const output = await flattenPdf(selected.bytes)
      downloadBlob(pdfBlob(output), `${baseName(selected.file.name)}-rata.pdf`)
      trackDownload('ratakan-pdf')
      setDone(`${[fields && `${fields} kolom formulir`, notes && `${notes} catatan`].filter(Boolean).join(' dan ')} sudah menyatu dengan halaman.`)
    } catch (cause) {
      setError(cause instanceof Error && cause.message.startsWith('PDF') ? cause.message : 'PDF belum bisa diratakan. Coba berkas lain.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label="Pilih PDF yang sudah diisi" onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">Membuka PDF…</Status>}
      {selected && (
        <>
          <PickedFile file={selected.file} detail={`${selected.session.doc.numPages} halaman`} disabled={busy} onChange={() => { clear(); setError(''); setDone('') }} />
          <SignedPdfNotice source={selected.file} />
          <Status tone="info">Setelah diratakan, isian tidak bisa diubah lewat kolom formulir. Simpan PDF asli bila masih perlu mengeditnya.</Status>
          {done && <Status tone="ok">{done}</Status>}
          <ActionButton busy={busy} busyLabel="Meratakan…" onClick={() => void run()}>Ratakan dan unduh PDF</ActionButton>
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
