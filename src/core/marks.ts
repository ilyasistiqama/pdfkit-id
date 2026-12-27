import { t } from '../i18n'
import type { Mark, MarkColor, Placement, Signature, SymbolKind } from './types'

/** Jarak baris dan garis dasar relatif terhadap ukuran huruf; dipakai layar dan ekspor. */
export const LINE_HEIGHT = 1.25
export const BASELINE = 0.95
export const MARK_FONT = 'Helvetica, Arial, "Liberation Sans", sans-serif'

export const markColors: Record<MarkColor, { label: string; hex: string; rgb: [number, number, number] }> = {
  black: { label: t('Hitam', 'Black'), hex: '#14130f', rgb: [0.08, 0.075, 0.06] },
  blue: { label: t('Biru', 'Blue'), hex: '#1b3f94', rgb: [0.106, 0.247, 0.58] },
  red: { label: t('Merah', 'Red'), hex: '#b3261e', rgb: [0.702, 0.149, 0.118] },
}

/** Bentuk dalam kotak 100 × 100, dipakai SVG di layar dan drawSvgPath di PDF. */
export const symbolShapes: Record<SymbolKind, { label: string; path: string; stroke: number }> = {
  check: { label: t('Centang', 'Check'), path: 'M12 54 L38 82 L88 18', stroke: 13 },
  cross: { label: t('Silang', 'Cross'), path: 'M16 16 L84 84 M84 16 L16 84', stroke: 13 },
  dot: { label: t('Titik', 'Dot'), path: 'M50 18 A32 32 0 0 1 50 82 A32 32 0 0 1 50 18 Z', stroke: 0 },
}

export const cleanMarkText = (text: string) => text.replace(/\r/g, '').replace(/\t/g, '    ')
export const markLines = (text: string) => cleanMarkText(text).split('\n')

export const markAspect = (mark: Mark) =>
  mark.kind === 'text' ? mark.unit / (markLines(mark.text).length * LINE_HEIGHT) : 1

export function placementAspect(placement: Placement, signatures: Signature[]) {
  if (placement.mark) return markAspect(placement.mark)
  return signatures.find((item) => item.id === placement.signatureId)?.aspect ?? null
}

let measurer: CanvasRenderingContext2D | null = null

export function textMark(text: string, color: MarkColor, bold: boolean): Mark {
  measurer ??= document.createElement('canvas').getContext('2d')
  let unit = 0
  if (measurer) {
    measurer.font = `${bold ? 'bold ' : ''}100px ${MARK_FONT}`
    for (const line of markLines(text)) unit = Math.max(unit, measurer.measureText(line).width / 100)
  }
  return { kind: 'text', text: cleanMarkText(text), color, bold, unit: Math.max(0.3, unit) }
}

/** Huruf di luar Helvetica (mis. Arab atau emoji) disimpan sebagai gambar tajam. */
export function textMarkPng(mark: Extract<Mark, { kind: 'text' }>): string {
  const lines = markLines(mark.text)
  const size = Math.max(16, Math.min(96, Math.floor(2400 / mark.unit)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(mark.unit * size)
  canvas.height = Math.ceil(lines.length * LINE_HEIGHT * size)
  const context = canvas.getContext('2d')
  if (!context) throw new Error(t('Canvas tidak didukung browser ini.', 'This browser does not support canvas.'))
  context.font = `${mark.bold ? 'bold ' : ''}${size}px ${MARK_FONT}`
  context.fillStyle = markColors[mark.color].hex
  lines.forEach((line, index) => context.fillText(line, 0, (index * LINE_HEIGHT + BASELINE) * size))
  return canvas.toDataURL('image/png')
}
