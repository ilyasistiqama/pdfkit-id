import {
  AlignmentType, BorderStyle, Column, ColumnBreak, Document, ExternalHyperlink, HeightRule, HorizontalPositionRelativeFrom, ImageRun, LineRuleType,
  Packer, PageOrientation, Paragraph, SectionType, Tab, Table, TableCell, TableLayoutType, TableRow, TabStopType, TextRun, TextWrappingType,
  VerticalPositionRelativeFrom, WidthType, type ISectionOptions,
} from 'docx'
import { OPS, Util, type PDFDocumentProxy, type PDFPageProxy } from 'pdfjs-dist'
import { t } from '../i18n'
import { canvasPng, renderPdfCanvas } from './pdfCanvas'
import type { OcrLanguage } from './photoOcr'
import { NoTextError } from './photoInput'
import { CELL_GAP, readRuns } from './pdfText'
import { wordSegments, type Rule, type WordBlock, type WordRow, type WordRun, type WordTextBlock } from './pdfWordLayout'

const twips = (points: number) => Math.round(points * 20)
type Matrix = number[]
type Box = Rule

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))

function transformedBox(matrix: Matrix, [x0, y0, x1, y1]: number[]): Box {
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [
    matrix[0] * x + matrix[2] * y + matrix[4], matrix[1] * x + matrix[3] * y + matrix[5],
  ])
  return {
    x0: Math.min(...corners.map(([x]) => x)), x1: Math.max(...corners.map(([x]) => x)),
    y0: Math.min(...corners.map(([, y]) => y)), y1: Math.max(...corners.map(([, y]) => y)),
  }
}

/** Kotak gambar dan garis lurus dari daftar operasi halaman. */
async function readGraphics(page: PDFPageProxy) {
  const viewport = page.getViewport({ scale: 1 })
  const { fnArray, argsArray } = await page.getOperatorList()
  let matrix: Matrix = viewport.transform
  let fill = '#000000'
  const stack: { matrix: Matrix; fill: string }[] = []
  const drawings: Box[] = []
  const images: Box[] = []
  const rules: Rule[] = []
  const painted = new Set<number>([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject])
  const fills = new Set<number>([OPS.fill, OPS.eoFill])
  const strokes = new Set<number>([OPS.stroke, OPS.closeStroke])

  fnArray.forEach((operation, index) => {
    const args = argsArray[index]
    if (operation === OPS.save) stack.push({ matrix, fill })
    else if (operation === OPS.restore || operation === OPS.paintFormXObjectEnd) {
      const saved = stack.pop()
      if (saved) ({ matrix, fill } = saved)
    } else if (operation === OPS.setFillRGBColor) fill = String(args?.[0])
    else if (operation === OPS.transform) matrix = Util.transform(matrix, args)
    else if (operation === OPS.paintFormXObjectBegin) {
      stack.push({ matrix, fill })
      if (args?.[0]) matrix = Util.transform(matrix, args[0])
    } else if (painted.has(operation)) images.push(transformedBox(matrix, [0, 0, 1, 1]))
    else if (operation === OPS.constructPath && args?.[2]) {
      const box = transformedBox(matrix, Array.from(args[2] as ArrayLike<number>))
      const thin = box.x1 - box.x0 < 3 || box.y1 - box.y0 < 3
      // Bidang putih hanyalah latar halaman.
      const painted = strokes.has(args[0]) || args[0] === OPS.fillStroke || (fills.has(args[0]) && fill.toLowerCase() !== '#ffffff')
      if (painted && !thin) drawings.push(box)
      if (thin && (fills.has(args[0]) || strokes.has(args[0]) || args[0] === OPS.fillStroke)) rules.push(box)
      else if (strokes.has(args[0]) || args[0] === OPS.fillStroke) {
        const { x0, x1, y0, y1 } = box
        rules.push({ x0, x1, y0, y1: y0 }, { x0, x1, y0: y1, y1 }, { x0, x1: x0, y0, y1 }, { x0: x1, x1, y0, y1 })
      }
    }
  })
  const area = viewport.width * viewport.height
  // Gambar selebar halaman adalah latar atau scan, bukan ilustrasi.
  const useful = images.filter((box) => {
    const size = (box.x1 - box.x0) * (box.y1 - box.y0)
    return box.x1 - box.x0 > 8 && box.y1 - box.y0 > 8 && size < area * 0.8
  })
  return { images: useful, drawings, rules, scanned: images.some((box) => (box.x1 - box.x0) * (box.y1 - box.y0) >= area * 0.5) }
}

/** Logo atau diagram vektor: bentuk yang saling menempel dan tidak memuat tulisan. */
function vectorArt(drawings: Box[], runs: WordRun[], pageArea: number) {
  if (drawings.length > 4000) return []
  const groups: Box[] = []
  for (const drawing of drawings) {
    let merged = drawing
    for (let index = groups.length - 1; index >= 0; index--) {
      const group = groups[index]
      if (group.x0 - 2 > merged.x1 || merged.x0 - 2 > group.x1 || group.y0 - 2 > merged.y1 || merged.y0 - 2 > group.y1) continue
      merged = { x0: Math.min(group.x0, merged.x0), y0: Math.min(group.y0, merged.y0), x1: Math.max(group.x1, merged.x1), y1: Math.max(group.y1, merged.y1) }
      groups.splice(index, 1)
      index = groups.length
    }
    groups.push(merged)
  }
  return groups.filter((box) => box.x1 - box.x0 > 14 && box.y1 - box.y0 > 14 && overlap(box, box) < pageArea * 0.25 &&
    !runs.some((run) => overlap(box, { x0: run.x, x1: run.right, y0: run.y - run.size * 0.7, y1: run.y }) > 0))
}

async function readWordRuns(page: PDFPageProxy): Promise<{ runs: WordRun[]; serif: number }> {
  // Daftar operasi sudah dibaca lebih dulu, jadi objek font tersedia di commonObjs.
  const [runs, { styles }, annotations] = await Promise.all([readRuns(page), page.getTextContent(), page.getAnnotations()])
  const viewport = page.getViewport({ scale: 1 })
  const links = annotations.flatMap((item) => (item.subtype === 'Link' && item.url
    ? [{ url: String(item.url), box: transformedBox(viewport.transform, item.rect) }] : []))
  let serif = 0
  // Teks di luar halaman tidak terlihat dan hanya akan mengacaukan margin.
  const visible = runs.filter((run) => run.right > 0 && run.x >= -1 && run.x < viewport.width && run.y > 0 && run.y < viewport.height + run.size)
  const result = visible.map((run): WordRun => {
    let font: { bold?: boolean; black?: boolean; italic?: boolean; name?: string } = {}
    try {
      if (page.commonObjs.has(run.font)) font = page.commonObjs.get(run.font)
    } catch {
      // Gaya tebal/miring opsional; teksnya tetap dipakai.
    }
    if (styles[run.font]?.fontFamily === 'serif') serif += run.text.length
    const box = { x0: run.x, x1: run.right, y0: run.y - run.size * 0.7, y1: run.y }
    return {
      ...run, bold: Boolean(font.bold || font.black || /bold|black|heavy/i.test(font.name ?? '')),
      italic: Boolean(font.italic || /italic|oblique/i.test(font.name ?? '')),
      url: links.find((link) => overlap(link.box, box) > overlap(box, box) * 0.5)?.url,
    }
  })
  return { runs: result, serif }
}

type Inline = TextRun | ExternalHyperlink

function inlineRuns(rows: WordRow[], tabs: boolean): Inline[] {
  const output: Inline[] = []
  let tail = ''
  rows.forEach((row, rowIndex) => row.runs.forEach((run, index) => {
    const previous = row.runs[index - 1]
    const gap = previous ? run.x - previous.right : 0
    const children: (string | Tab)[] = []
    if (tabs && previous && gap > run.size * CELL_GAP) children.push(new Tab())
    else if (previous ? gap > run.size * 0.16 : rowIndex > 0 && !/[-/\u00ad]$/.test(tail)) {
      if (!/\s$/.test(tail) && !/^\s/.test(run.text)) children.push(' ')
    }
    const text = run.text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[ \u00a0]+/g, ' ')
    children.push(text)
    tail = text
    const lifted = run.size < row.size * 0.8 && row.y - run.y > row.size * 0.15
    const item = new TextRun({
      children, bold: run.bold, italics: run.italic, superScript: lifted || undefined,
      size: Math.max(8, Math.round((lifted ? row.size : run.size) * 2)),
      ...(run.url ? { style: 'Hyperlink' } : {}),
    })
    output.push(run.url ? new ExternalHyperlink({ link: run.url, children: [item] }) : item)
  }))
  return output
}

const alignments = { left: AlignmentType.LEFT, center: AlignmentType.CENTER, right: AlignmentType.RIGHT, justify: AlignmentType.JUSTIFIED }

function paragraphFor(block: WordTextBlock, before: number, left: number, right: number, leading: ImageRun[]) {
  const [first, second] = block.rows
  const body = second ? second.x : first.x
  const indented = block.align === 'left' || block.align === 'justify'
  return new Paragraph({
    alignment: alignments[block.align],
    indent: indented ? { left: twips(Math.max(0, body - left)), ...(first.x >= body ? { firstLine: twips(first.x - body) } : { hanging: twips(body - first.x) }) } : undefined,
    tabStops: block.tabs.filter((x) => x - left > 0 && x < right).map((x) => ({ type: TabStopType.LEFT, position: twips(x - left) })),
    spacing: { before: twips(Math.max(0, before)), after: 0, line: twips(Math.max(first.size * 1.12, block.pitch)), lineRule: LineRuleType.AT_LEAST },
    border: block.ruleBelow ? { bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000', space: 3 } } : undefined,
    children: [...leading, ...inlineRuns(block.rows, block.tabs.length > 0)],
  })
}

const noBorder = { style: BorderStyle.NONE, size: 0, color: 'auto' }
const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder }

function tableFor(block: Extract<WordBlock, { kind: 'table' }>, left: number) {
  const margin = block.bordered ? 4 : 0
  return new Table({
    layout: TableLayoutType.FIXED,
    width: { size: twips(block.columns.reduce((sum, value) => sum + value, 0)), type: WidthType.DXA },
    indent: { size: twips(Math.max(0, block.x - left)), type: WidthType.DXA },
    columnWidths: block.columns.map(twips),
    borders: block.bordered ? undefined : noBorders,
    margins: { left: twips(margin), right: twips(margin), top: 0, bottom: 0 },
    rows: block.rows.map(({ cells, height }) => {
      let column = 0
      return new TableRow({
        height: { value: twips(Math.max(4, height)), rule: HeightRule.ATLEAST },
        cantSplit: true,
        children: cells.map((cell) => {
          const start = block.x + block.columns.slice(0, column).reduce((sum, value) => sum + value, 0)
          const width = block.columns.slice(column, column + cell.span).reduce((sum, value) => sum + value, 0)
          column += cell.span
          return new TableCell({
            columnSpan: cell.span > 1 ? cell.span : undefined,
            width: { size: twips(width), type: WidthType.DXA },
            verticalAlign: block.bordered ? 'center' : 'top',
            children: cell.rows.length ? cell.rows.map((row) => {
              const before = row.x - start
              const after = start + width - row.right
              const centered = block.bordered && before > 7 && Math.abs(before - after) < Math.max(4, width * 0.08)
              const ended = block.bordered && !centered && before > width * 0.3 && after < 9
              return new Paragraph({
                alignment: centered ? AlignmentType.CENTER : ended ? AlignmentType.RIGHT : AlignmentType.LEFT,
                spacing: { before: 0, after: 0 }, children: inlineRuns([row], false),
              })
            }) : [new Paragraph({ spacing: { before: 0, after: 0 }, children: [] })],
          })
        }),
      })
    }),
  })
}

async function pictures(page: PDFPageProxy, boxes: Box[], signal: AbortSignal) {
  if (!boxes.length) return []
  const { canvas, original } = await renderPdfCanvas(page, 2400, signal)
  const scale = canvas.width / original.width
  try {
    const result: ImageRun[] = []
    for (const box of boxes.slice(0, 60)) {
      const x0 = Math.max(0, box.x0)
      const y0 = Math.max(0, box.y0)
      const width = Math.min(original.width, box.x1) - x0
      const height = Math.min(original.height, box.y1) - y0
      if (width < 4 || height < 4) continue
      const crop = document.createElement('canvas')
      crop.width = Math.max(1, Math.round(width * scale))
      crop.height = Math.max(1, Math.round(height * scale))
      crop.getContext('2d')?.drawImage(canvas, x0 * scale, y0 * scale, width * scale, height * scale, 0, 0, crop.width, crop.height)
      result.push(new ImageRun({
        type: 'png', data: await canvasPng(crop),
        transformation: { width: Math.round((width * 96) / 72), height: Math.round((height * 96) / 72) },
        altText: { title: t('Gambar dari PDF', 'Image from PDF'), name: t('Gambar', 'Image'), description: t('Gambar dari PDF', 'Image from PDF') },
        floating: {
          horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: Math.round(x0 * 12700) },
          verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: Math.round(y0 * 12700) },
          allowOverlap: true, behindDocument: true, wrap: { type: TextWrappingType.NONE },
        },
      }))
      crop.width = 0
      crop.height = 0
    }
    return result
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}

async function textSections(page: PDFPageProxy, runs: WordRun[], graphics: { images: Box[]; rules: Rule[] }, signal: AbortSignal): Promise<ISectionOptions[]> {
  const { width, height } = page.getViewport({ scale: 1 })
  const { segments, left, right } = wordSegments(runs, graphics.rules, width)
  const images = await pictures(page, graphics.images, signal)
  const top = Math.max(0, Math.min(height * 0.5, ...segments.flatMap(({ columns }) => columns.flatMap(({ blocks }) => blocks.map((block) => block.top)))))
  const landscape = width > height
  let position = top

  return segments.map(({ columns }, segmentIndex) => {
    const children: (Paragraph | Table)[] = []
    const start = position
    let end = position
    columns.forEach((column, columnIndex) => {
      position = start
      if (columnIndex) {
        children.push(new Paragraph({ spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT }, children: [new ColumnBreak()] }))
      }
      column.blocks.forEach((block, index) => {
        if (block.kind === 'table') {
          // Word menggabungkan dua tabel yang menempel, jadi selalu ada paragraf kecil di antaranya.
          const gap = Math.max(1, block.top - position)
          if (index > 0 || images.length || gap > 2) {
            children.push(new Paragraph({ spacing: { before: 0, after: 0, line: twips(gap), lineRule: LineRuleType.EXACT }, children: images.splice(0) }))
          }
          children.push(tableFor(block, column.left))
        } else children.push(paragraphFor(block, block.top - position, column.left, column.right, images.splice(0)))
        position = block.bottom
      })
      end = Math.max(end, position)
    })
    position = end
    if (columns.at(-1)?.blocks.at(-1)?.kind === 'table') {
      children.push(new Paragraph({ spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT }, children: [] }))
    }
    const [first, second] = columns
    const space = second ? twips(Math.max(4, second.left - first.right)) : 0
    return {
      properties: {
        type: segmentIndex ? SectionType.CONTINUOUS : SectionType.NEXT_PAGE,
        page: {
          size: { width: twips(Math.min(width, height)), height: twips(Math.max(width, height)), orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT },
          margin: { top: twips(top), left: twips(left), right: twips(Math.max(0, width - right)), bottom: twips(18), header: 0, footer: 0 },
        },
        ...(second && { column: {
          count: 2, space, equalWidth: false,
          children: [new Column({ width: twips(first.right - first.left), space }), new Column({ width: twips(right - second.left) })],
        } }),
      },
      children,
    }
  })
}

export type WordResult = { blob: Blob; textPages: number; ocrPages: number; imagePages: number }

/** `language` diisi bila halaman scan boleh dibaca dengan OCR; bila tidak, halamannya disisipkan sebagai gambar. */
export async function pdfToWord(
  doc: PDFDocumentProxy, language: OcrLanguage | null, signal: AbortSignal,
  onProgress: (page: number, total: number, progress?: number) => void,
): Promise<WordResult> {
  const sections: (ISectionOptions[] | null)[] = []
  const scans: { index: number; page: PDFPageProxy }[] = []
  let serif = 0
  let letters = 0
  for (let number = 1; number <= doc.numPages; number++) {
    signal.throwIfAborted()
    onProgress(number, doc.numPages)
    const page = await doc.getPage(number)
    const graphics = await readGraphics(page)
    const text = await readWordRuns(page)
    const count = text.runs.reduce((sum, run) => sum + run.text.trim().length, 0)
    // Scan yang sudah punya lapisan teks tetap diambil teksnya; scan polos masuk antrean OCR.
    if (count < 3 || (graphics.scanned && count < 25)) {
      scans.push({ index: sections.push(null) - 1, page })
      continue
    }
    serif += text.serif
    letters += count
    const { width, height } = page.getViewport({ scale: 1 })
    const images = [...graphics.images, ...vectorArt(graphics.drawings, text.runs, width * height)]
    sections.push(await textSections(page, text.runs, { images, rules: graphics.rules }, signal))
    page.cleanup()
  }
  const textPages = sections.filter(Boolean).length
  let ocrPages = 0
  let imagePages = 0
  const font = letters && serif < letters / 2 ? 'Arial' : 'Times New Roman'

  if (scans.length) {
    const { photoWordSection } = await import('./photoDocx')
    const convert = async (read?: (url: string) => ReturnType<typeof import('./photoOcr').recognizePhotoInWorker>, start?: (page: number) => void) => {
      for (const { index, page } of scans) {
        signal.throwIfAborted()
        start?.(index + 1)
        const { canvas } = await renderPdfCanvas(page, 2560, signal)
        const url = URL.createObjectURL(new Blob([new Uint8Array(await canvasPng(canvas))], { type: 'image/png' }))
        canvas.width = 0
        canvas.height = 0
        try {
          const layout = await read?.(url).catch((error: unknown) => {
            signal.throwIfAborted()
            if (error instanceof NoTextError) return null
            throw error
          })
          sections[index] = [await photoWordSection(layout
            ? { layout, draft: layout.lines.map(({ text }) => text).join('\n'), source: { url, rotation: 0, graphics: layout.graphics ?? [] } }
            : { source: { url, rotation: 0 } }, font)]
          if (layout) ocrPages++
          else imagePages++
        } finally {
          URL.revokeObjectURL(url)
        }
      }
    }
    if (language) {
      const { recognizePhotoInWorker, withOcrWorker } = await import('./photoOcr')
      let active = scans[0].index + 1
      await withOcrWorker(language, signal, (progress) => onProgress(active, doc.numPages, progress),
        (worker) => convert((url) => recognizePhotoInWorker(worker, url, 0), (page) => { active = page; onProgress(page, doc.numPages) }))
    } else await convert()
  }
  signal.throwIfAborted()
  const blob = await Packer.toBlob(new Document({
    styles: { default: { document: { run: { font, size: 22 } } } },
    sections: sections.flatMap((section) => section ?? []),
  }))
  return { blob, textPages, ocrPages, imagePages }
}
