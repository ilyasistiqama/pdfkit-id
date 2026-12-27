import { PDFDocument, type PDFPage } from 'pdf-lib'
import { t } from '../i18n'
import { visibleBox, visualSize, visualToPage, type Box } from './geometry'
import { finishPdf } from './pdfOps'

/** Bagian yang dibuang dari tiap sisi, pecahan 0..1 dari halaman yang tampil. */
export type Margins = { top: number; right: number; bottom: number; left: number }

export const NO_MARGINS: Margins = { top: 0, right: 0, bottom: 0, left: 0 }
/** sisa halaman minimal supaya hasil potongan tidak pernah kosong */
export const MIN_REMAINING = 0.1

export function cropBoxFor(area: Box, rotation: number, margins: Margins): Box {
  const { w, h } = visualSize(area.width, area.height, rotation)
  const a = visualToPage(rotation, area.width, area.height, margins.left * w, margins.top * h)
  const b = visualToPage(rotation, area.width, area.height, (1 - margins.right) * w, (1 - margins.bottom) * h)
  return {
    x: area.x + Math.min(a.x, b.x), y: area.y + Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y),
  }
}

/** Kunci peta: indeks halaman (0-based). Halaman tanpa entri dibiarkan. */
export async function cropPdf(bytes: Uint8Array, crops: Map<number, Margins>): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  doc.getPages().forEach((page: PDFPage, index) => {
    const margins = crops.get(index)
    if (!margins) return
    if (margins.left + margins.right > 1 - MIN_REMAINING || margins.top + margins.bottom > 1 - MIN_REMAINING) {
      throw new Error(t('Area yang disisakan terlalu kecil.', 'The area left over is too small.'))
    }
    const box = cropBoxFor(visibleBox(page.getCropBox(), page.getMediaBox()), page.getRotation().angle, margins)
    page.setCropBox(box.x, box.y, box.width, box.height)
  })
  return finishPdf(doc)
}

/**
 * Margin kosong di sekeliling isi halaman. Piksel dianggap isi bila berbeda jelas
 * dari warna kertas (diambil dari pojok), dan baris/kolom yang hanya berisi satu
 * dua bintik diabaikan supaya noda scan tidak menahan potongan.
 */
export function contentMargins(image: { data: Uint8ClampedArray; width: number; height: number }, padding = 0.015): Margins | null {
  const { data, width, height } = image
  const luma = (index: number) => 0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2]
  const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((pixel) => luma(pixel * 4)).sort((a, b) => a - b)
  const paper = (corners[1] + corners[2]) / 2
  const columns = new Uint32Array(width)
  const rows = new Uint32Array(height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (Math.abs(luma((y * width + x) * 4) - paper) < 40) continue
      columns[x]++
      rows[y]++
    }
  }
  const range = (counts: Uint32Array) => {
    const solid = (index: number) => counts[index] >= 2
    let first = 0
    let last = counts.length - 1
    while (first <= last && !solid(first)) first++
    while (last > first && !solid(last)) last--
    return first > last ? null : [first / counts.length, (last + 1) / counts.length]
  }
  const x = range(columns)
  const y = range(rows)
  if (!x || !y) return null
  return {
    left: Math.max(0, x[0] - padding), right: Math.max(0, 1 - x[1] - padding),
    top: Math.max(0, y[0] - padding), bottom: Math.max(0, 1 - y[1] - padding),
  }
}

/** Longgarkan sepasang sisi bila isi terlalu kecil untuk ukuran halaman minimum. */
function relax(first: number, second: number) {
  const excess = Math.max(0, first + second - (1 - MIN_REMAINING) + 1e-6)
  const share = first + second ? first / (first + second) : 0
  return [first - excess * share, second - excess * (1 - share)]
}

const enoughRoom = ({ top, right, bottom, left }: Margins): Margins => {
  const [upper, lower] = relax(top, bottom)
  const [start, end] = relax(left, right)
  return { top: upper, bottom: lower, left: start, right: end }
}

/** Potongan yang aman untuk semua halaman: sisi terkecil dari tiap margin. */
export const commonMargins = (list: Margins[]): Margins => enoughRoom({
  top: Math.min(...list.map(({ top }) => top)), right: Math.min(...list.map(({ right }) => right)),
  bottom: Math.min(...list.map(({ bottom }) => bottom)), left: Math.min(...list.map(({ left }) => left)),
})
