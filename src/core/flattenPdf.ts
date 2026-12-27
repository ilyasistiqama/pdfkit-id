import { PDFDocument, PDFName, PDFArray, PDFDict } from 'pdf-lib'
import { t } from '../i18n'
import { INPUT, OUTPUT, runQpdf } from './qpdf'

/** Berkasnya yang bermasalah; pesannya layak ditampilkan apa adanya. */
export class FlattenError extends Error {}

const SUBTYPE = PDFName.of('Subtype')
const LINK = PDFName.of('Link')
const POPUP = PDFName.of('Popup')

/** Jumlah kolom formulir dan anotasi (komentar, coretan, stempel) yang akan menyatu dengan halaman. */
export async function countFlattenable(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const fields = doc.catalog.getAcroForm()?.getAllFields().length ?? 0
  let notes = 0
  for (const page of doc.getPages()) {
    const annots = page.node.Annots()
    if (!(annots instanceof PDFArray)) continue
    for (let index = 0; index < annots.size(); index++) {
      const annot = annots.lookup(index)
      if (!(annot instanceof PDFDict)) continue
      const type = annot.lookup(SUBTYPE)
      if (type !== LINK && type !== POPUP && type !== PDFName.of('Widget')) notes++
    }
  }
  return { fields, notes }
}

/** Satukan isian dan anotasi dengan halaman. Teks tetap teks dan tautan tetap aktif. */
export async function flattenPdf(bytes: Uint8Array): Promise<Uint8Array> {
  const result = await runQpdf(bytes, [INPUT, OUTPUT, '--generate-appearances', '--flatten-annotations=screen'])
  if (!result) throw new FlattenError(t('PDF belum bisa diratakan. Berkas mungkin terkunci atau rusak.', 'This PDF could not be flattened. It may be locked or damaged.'))
  return result
}
