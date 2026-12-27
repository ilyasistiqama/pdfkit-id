import { PDFDocument, type PDFPage } from 'pdf-lib'
import { t } from '../i18n'
import { signPdfDocument } from './exportPdf'
import { cornerNames, cornerRect, visibleBox, visualSize, type Corner } from './geometry'
import { newId } from './id'
import type { Caption, Placement, Signature } from './types'

export const batchPositions = cornerNames
export type BatchPosition = Corner
export type BatchTemplate = {
  position: BatchPosition
  pageMode: 'first' | 'last' | 'all'
  width: number
  caption: Caption
  initials: boolean
  initialsPosition: BatchPosition
  initialsWidth: number
}

function placementRect(position: BatchPosition, widthPercent: number, aspect: number, page: PDFPage) {
  const area = visibleBox(page.getCropBox(), page.getMediaBox())
  const { w, h } = visualSize(area.width, area.height, page.getRotation().angle)
  return cornerRect(position, widthPercent / 100, aspect, w, h)
}

export async function batchSignPdf(bytes: Uint8Array, title: string, template: BatchTemplate, signature: Signature, initials?: Signature) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const pages = doc.getPages()
  if (!pages.length) throw new Error(t('PDF tidak berisi halaman.', 'This PDF has no pages.'))
  const primaryIndex = template.pageMode === 'last' ? pages.length - 1 : 0
  const placements: Placement[] = []
  const add = (image: Signature, position: BatchPosition, width: number, index: number, page: PDFPage) => {
    placements.push({ id: newId(), signatureId: image.id, pageIndex: index,
      rect: placementRect(position, width, image.aspect, page) })
  }

  pages.forEach((page, index) => {
    if (initials) add(initials, template.initialsPosition, template.initialsWidth, index, page)
    if (template.pageMode === 'all' || index === primaryIndex) add(signature, template.position, template.width, index, page)
  })

  const output = await signPdfDocument(doc, placements, initials ? [signature, initials] : [signature], title)
  return { bytes: output, primaryPage: primaryIndex + 1 }
}
