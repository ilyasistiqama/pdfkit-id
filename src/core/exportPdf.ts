import { BlendMode, degrees, LineCapStyle, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib'
import { rectToPoints, toPageBox, visibleBox, visualSize, type DrawBox } from './geometry'
import { BASELINE, LINE_HEIGHT, markAspect, markColors, markLines, symbolShapes, textMarkPng } from './marks'
import type { Mark, Placement, Signature, SymbolKind } from './types'

const PRODUCER = 'Tanda Tangan PDF'

function base64ToBytes(dataUrl: string) {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Titik pada kotak tempel, dihitung dari sudut kiri atasnya yang terlihat. */
function pointInBox(box: DrawBox, right: number, down: number) {
  const angle = (box.rotate * Math.PI) / 180
  const up = box.height - down
  return {
    x: box.x + right * Math.cos(angle) - up * Math.sin(angle),
    y: box.y + right * Math.sin(angle) + up * Math.cos(angle),
  }
}

function drawSymbol(page: PDFPage, mark: Extract<Mark, { kind: SymbolKind }>, box: DrawBox) {
  const shape = symbolShapes[mark.kind]
  const color = rgb(...markColors[mark.color].rgb)
  page.drawSvgPath(shape.path, {
    ...pointInBox(box, 0, 0), scale: box.width / 100, rotate: degrees(box.rotate),
    ...(shape.stroke
      ? { borderColor: color, borderWidth: shape.stroke, borderLineCap: LineCapStyle.Round }
      : { color }),
  })
}

function drawText(page: PDFPage, mark: Extract<Mark, { kind: 'teks' }>, box: DrawBox, font: PDFFont) {
  const lines = markLines(mark.text)
  const size = box.width / Math.max(...lines.map((line) => font.widthOfTextAtSize(line, 1)))
  const step = box.height / lines.length
  lines.forEach((line, index) => {
    if (!line.trim()) return
    page.drawText(line, {
      ...pointInBox(box, 0, (index + BASELINE / LINE_HEIGHT) * step),
      size, font, color: rgb(...markColors[mark.color].rgb), rotate: degrees(box.rotate),
    })
  })
}

/**
 * Tempel semua tanda tangan, stempel, teks, dan simbol ke PDF asli. PDF tidak
 * diubah selain ditambah lapisan baru, jadi teks, tautan, dan formulir tetap utuh.
 */
export async function signPdf(
  bytes: Uint8Array,
  placements: Placement[],
  signatures: Signature[],
  title?: string,
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  return signPdfDocument(doc, placements, signatures, title)
}

export async function signPdfDocument(
  doc: PDFDocument, placements: Placement[], signatures: Signature[], title?: string,
): Promise<Uint8Array> {
  const pages = doc.getPages()
  const images = new Map<string, PDFImage>()
  const byId = new Map(signatures.map((signature) => [signature.id, signature]))

  const fonts = new Map<boolean, PDFFont>()

  const embedImage = async (key: string, dataUrl: string) => {
    const image = images.get(key) ?? await doc.embedPng(base64ToBytes(dataUrl))
    images.set(key, image)
    return image
  }
  /** `null` bila ada huruf yang tidak tersedia di font standar PDF. */
  const fontFor = async (mark: Extract<Mark, { kind: 'teks' }>) => {
    const font = fonts.get(mark.bold) ?? await doc.embedFont(mark.bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica)
    fonts.set(mark.bold, font)
    const known = new Set(font.getCharacterSet())
    return Array.from(markLines(mark.text).join('')).every((letter) => known.has(letter.codePointAt(0) ?? 0)) ? font : null
  }

  for (const placement of placements) {
    const { mark } = placement
    const signature = byId.get(placement.signatureId)
    const page = pages[placement.pageIndex]
    if (!page || (!mark && !signature)) continue
    if (mark?.kind === 'teks' && !mark.text.trim()) continue

    const rotation = page.getRotation().angle
    const area = visibleBox(page.getCropBox(), page.getMediaBox())
    const { w, h } = visualSize(area.width, area.height, rotation)
    const aspect = mark ? markAspect(mark) : signature!.aspect
    const local = toPageBox(rotation, area.width, area.height, rectToPoints(placement.rect, aspect, w, h), placement.rect.tilt)
    const box = { ...local, x: area.x + local.x, y: area.y + local.y }

    if (mark && mark.kind !== 'teks') {
      drawSymbol(page, mark, box)
      continue
    }
    const font = mark && await fontFor(mark)
    if (mark && font) {
      drawText(page, mark, box, font)
      continue
    }
    const image = mark ? await embedImage(`teks:${placement.id}`, textMarkPng(mark)) : await embedImage(signature!.id, signature!.dataUrl)
    page.drawImage(image, {
      x: box.x, y: box.y, width: box.width, height: box.height, rotate: degrees(box.rotate),
      // Tinta stempel menyatu dengan tulisan di bawahnya seperti cap di kertas.
      ...(signature?.kind === 'stempel' ? { opacity: placement.opacity ?? 1, blendMode: BlendMode.Multiply } : {}),
    })
  }

  if (title) doc.setTitle(title)
  doc.setProducer(PRODUCER)
  doc.setCreator(PRODUCER)
  doc.setModificationDate(new Date())

  return doc.save()
}
