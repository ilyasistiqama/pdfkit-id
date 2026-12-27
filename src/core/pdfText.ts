import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
import { t } from '../i18n'

/** Potongan teks dengan posisi yang terlihat (asal kiri atas, satuan poin). */
export type TextRunBox = {
  text: string
  x: number
  right: number
  /** garis dasar */
  y: number
  size: number
  font: string
}

/** Baris dalam urutan isi dokumen; `cells` dipisah bila ada jarak selebar kolom. */
export type TextRow = { runs: TextRunBox[]; x: number; right: number; y: number; size: number }

export async function readRuns(page: PDFPageProxy): Promise<TextRunBox[]> {
  const viewport = page.getViewport({ scale: 1 })
  const { items } = await page.getTextContent()
  return items.flatMap((item) => {
    if (!('str' in item) || !item.str) return []
    const [a, b, , , e, f] = item.transform as number[]
    const [x, y] = viewport.convertToViewportPoint(e, f)
    const length = Math.hypot(a, b) || 1
    const [right, bottom] = viewport.convertToViewportPoint(e + (a / length) * item.width, f + (b / length) * item.width)
    // Teks tegak lurus (mis. cap di tepi scan) bukan bagian dari alur baris.
    if (item.str.trim() && Math.abs(bottom - y) > Math.abs(right - x)) return []
    return [{ text: item.str, x: Math.min(x, right), right: Math.max(x, right), y, size: item.height || length, font: item.fontName }]
  })
}

const makeRow = (runs: TextRunBox[]): TextRow => ({
  runs, x: runs[0].x, right: Math.max(...runs.map(({ right }) => right)), y: runs[0].y,
  size: Math.max(...runs.map(({ size }) => size)),
})

/**
 * Satukan potongan yang segaris dengan mengikuti urutan isi PDF. Kolom koran
 * tetap utuh karena teks kolom kanan baru muncul setelah kolom kiri selesai.
 */
export function rowsInOrder(runs: TextRunBox[]): TextRow[] {
  const rows: TextRow[] = []
  let current: TextRunBox[] = []
  const flush = () => {
    if (current.length) rows.push(makeRow(current))
    current = []
  }
  for (const run of runs) {
    if (!run.text.trim()) continue
    const previous = current.at(-1)
    if (previous && (Math.abs(run.y - previous.y) > Math.max(run.size, previous.size) * 0.45 || run.x < previous.x - previous.size)) flush()
    current.push(run)
  }
  flush()
  return rows
}

/** Jarak antarhuruf yang dianggap satu spasi dan satu kolom, relatif terhadap ukuran huruf. */
const SPACE_GAP = 0.16
export const CELL_GAP = 1.6

export function rowText(row: Pick<TextRow, 'runs'>) {
  let text = ''
  row.runs.forEach((run, index) => {
    const previous = row.runs[index - 1]
    if (previous) {
      const gap = run.x - previous.right
      if (gap > run.size * CELL_GAP) text = `${text.trimEnd()}\t`
      else if (gap > run.size * SPACE_GAP && !/\s$/.test(text) && !/^\s/.test(run.text)) text += ' '
    }
    text += run.text
  })
  return text.replace(/[ \u00a0]+/g, ' ').trim()
}

/** Teks siap salin: baris kosong menandai jarak antarparagraf. */
export function rowsToText(rows: TextRow[]) {
  const output: string[] = []
  rows.forEach((row, index) => {
    const previous = rows[index - 1]
    if (previous) {
      const gap = row.y - previous.y
      if (gap < 0 || gap > Math.max(row.size, previous.size) * 1.9) output.push('')
    }
    output.push(rowText(row))
  })
  return output.join('\n').trim()
}

export type PageText = { page: number; text: string }

export async function extractPdfText(doc: PDFDocumentProxy, signal: AbortSignal, onProgress: (page: number) => void): Promise<PageText[]> {
  const pages: PageText[] = []
  for (let number = 1; number <= doc.numPages; number++) {
    signal.throwIfAborted()
    onProgress(number)
    const page = await doc.getPage(number)
    pages.push({ page: number, text: rowsToText(rowsInOrder(await readRuns(page))) })
    page.cleanup()
  }
  signal.throwIfAborted()
  return pages
}

/** OCR untuk halaman tanpa teks. `pages` berisi nomor halaman 1-based. */
export async function ocrPdfPages(
  doc: PDFDocumentProxy, pages: number[], language: 'ind' | 'eng' | 'ind+eng', signal: AbortSignal,
  onProgress: (page: number, progress?: number) => void,
): Promise<PageText[]> {
  const [{ readScanLines, withOcrWorker }, { renderPdfCanvas }] = await Promise.all([import('./photoOcr'), import('./pdfCanvas')])
  const results: PageText[] = []
  let active = pages[0]
  await withOcrWorker(language, signal, (progress) => onProgress(active, progress), async (worker) => {
    for (const number of pages) {
      signal.throwIfAborted()
      active = number
      onProgress(number)
      const { canvas } = await renderPdfCanvas(await doc.getPage(number), 2400, signal)
      try {
        const lines = await readScanLines(worker, canvas)
        results.push({ page: number, text: lines.map(({ text }) => text).join('\n').trim() })
      } finally {
        canvas.width = 0
        canvas.height = 0
      }
    }
  })
  return results
}

export function joinPages(pages: PageText[], markers: boolean) {
  return pages.map(({ page, text }) => (markers ? t(`--- Halaman ${page} ---\n${text}`, `--- Page ${page} ---
${text}`) : text)).join('\n\n').trim()
}
