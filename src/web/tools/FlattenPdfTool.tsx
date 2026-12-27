import { pagesText, plural, t } from '../../i18n'
import { explain } from '../../core/online'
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
        setDone(t('PDF ini tidak punya kolom formulir atau catatan, jadi sudah rata sejak awal.', 'This PDF has no form fields or notes, so it is already flat.'))
        return
      }
      if (!await confirmSignedPdfChange(selected.file)) return
      const output = await flattenPdf(selected.bytes)
      downloadBlob(pdfBlob(output), `${baseName(selected.file.name)}-${t('rata', 'flattened')}.pdf`)
      trackDownload('flatten-pdf')
      setDone(t(
        `${[fields && `${fields} kolom formulir`, notes && `${notes} catatan`].filter(Boolean).join(' dan ')} sudah menyatu dengan halaman.`,
        `${[fields && `${fields} form ${plural(fields, 'field')}`, notes && `${notes} ${plural(notes, 'note')}`].filter(Boolean).join(' and ')} merged into the page.`,
      ))
    } catch (cause) {
      setError(explain(cause, cause instanceof Error && cause.message.startsWith('PDF') ? cause.message : t('PDF belum bisa diratakan. Coba berkas lain.', 'The PDF could not be flattened. Try another file.')))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label={t('Pilih PDF yang sudah diisi', 'Choose a filled-in PDF')} onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">{t('Membuka PDF…', 'Opening PDF…')}</Status>}
      {selected && (
        <>
          <PickedFile file={selected.file} detail={pagesText(selected.session.doc.numPages)} disabled={busy} onChange={() => { clear(); setError(''); setDone('') }} />
          <SignedPdfNotice source={selected.file} />
          <Status tone="info">{t('Setelah diratakan, isian tidak bisa diubah lewat kolom formulir. Simpan PDF asli bila masih perlu mengeditnya.', 'Once flattened, answers can no longer be changed through the form fields. Keep the original PDF if you still need to edit it.')}</Status>
          {done && <Status tone="ok">{done}</Status>}
          <ActionButton busy={busy} busyLabel={t('Meratakan…', 'Flattening…')} onClick={() => void run()}>{t('Ratakan dan unduh PDF', 'Flatten and download PDF')}</ActionButton>
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
