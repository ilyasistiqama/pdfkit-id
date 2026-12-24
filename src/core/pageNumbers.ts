import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import { visibleBox, visualSize, visualToPage, normalizeRotation } from './geometry'
import { finishPdf } from './pdfOps'

export const numberPositions = {
  'atas-kiri': 'Kiri atas', 'atas-tengah': 'Tengah atas', 'atas-kanan': 'Kanan atas',
  'bawah-kiri': 'Kiri bawah', 'bawah-tengah': 'Tengah bawah', 'bawah-kanan': 'Kanan bawah',
}
export type NumberPosition = keyof typeof numberPositions

export const numberFormats = {
  angka: '1', strip: '- 1 -', dari: '1 / 10', halaman: 'Halaman 1', lengkap: 'Halaman 1 dari 10',
}
export type NumberFormat = keyof typeof numberFormats

export type PageNumberOptions = {
  position: NumberPosition
  format: NumberFormat
  /** angka pada halaman pertama yang diberi nomor */
  start: number
  /** halaman PDF (1-based) tempat penomoran dimulai; halaman sebelumnya dibiarkan */
  firstPage: number
  size: number
  /** jarak dari tepi halaman, dalam poin */
  margin: number
  color: 'hitam' | 'abu'
}

/** `last` adalah nomor terakhir yang tercetak, bukan jumlah halaman berkas. */
export function numberLabel(format: NumberFormat, value: number, last: number) {
  if (format === 'strip') return `- ${value} -`
  if (format === 'dari') return `${value} / ${last}`
  if (format === 'halaman') return `Halaman ${value}`
  if (format === 'lengkap') return `Halaman ${value} dari ${last}`
  return String(value)
}

export async function addPageNumbers(bytes: Uint8Array, options: PageNumberOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const pages = doc.getPages()
  if (options.firstPage < 1 || options.firstPage > pages.length) {
    throw new Error(`Halaman awal harus antara 1 dan ${pages.length}.`)
  }
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const last = options.start + pages.length - options.firstPage
  const ascent = font.heightAtSize(options.size, { descender: false })

  pages.forEach((page, index) => {
    if (index < options.firstPage - 1) return
    const text = numberLabel(options.format, options.start + index - options.firstPage + 1, last)
    const width = font.widthOfTextAtSize(text, options.size)
    const area = visibleBox(page.getCropBox(), page.getMediaBox())
    const rotation = normalizeRotation(page.getRotation().angle)
    const visual = visualSize(area.width, area.height, rotation)
    const [edge, side] = options.position.split('-')
    const x = side === 'kiri' ? options.margin : side === 'kanan' ? visual.w - options.margin - width : (visual.w - width) / 2
    // Koordinat tampilan dihitung dari atas, dan teks digambar dari garis dasarnya.
    const y = edge === 'atas' ? options.margin + ascent : visual.h - options.margin
    const point = visualToPage(rotation, area.width, area.height, x, y)
    page.drawText(text, {
      x: area.x + point.x, y: area.y + point.y, size: options.size, font,
      color: options.color === 'abu' ? rgb(0.45, 0.45, 0.45) : rgb(0.07, 0.07, 0.07),
      rotate: degrees(rotation),
    })
  })
  return finishPdf(doc)
}
