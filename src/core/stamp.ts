import { t } from '../i18n'
import type { SignatureImage } from './image'
import { markColors } from './marks'
import type { MarkColor } from './types'

export const stampPresets = [t('LUNAS', 'PAID'), t('DISETUJUI', 'APPROVED'), t('DITERIMA', 'RECEIVED'), t('SALINAN', 'COPY'), t('DRAF', 'DRAFT'), t('DITOLAK', 'REJECTED')]

export type StampText = { title: string; note: string; color: MarkColor }

/** Stempel teks berbingkai ganda sebagai PNG transparan. */
export function makeTextStamp({ title, note, color }: StampText): SignatureImage {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) throw new Error(t('Canvas tidak didukung browser ini.', 'This browser does not support canvas.'))
  const heading = title.trim().toUpperCase()
  const small = note.trim()
  const fontFor = (size: number, weight: number) => `${weight} ${size}px "Inter Variable", Arial, sans-serif`
  const headingSize = 120
  const noteSize = 46
  const spacing = 8
  const textWidth = (text: string, gap: number) => context.measureText(text).width + gap * Math.max(0, text.length - 1)

  context.font = fontFor(headingSize, 800)
  const headingWidth = textWidth(heading, spacing)
  context.font = fontFor(noteSize, 600)
  const noteWidth = small ? textWidth(small, 2) : 0
  const padding = 52
  canvas.width = Math.ceil(Math.max(headingWidth, noteWidth) + padding * 2)
  canvas.height = small ? 268 : 206

  const hex = markColors[color].hex
  context.strokeStyle = hex
  context.fillStyle = hex
  context.lineWidth = 11
  context.beginPath()
  context.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 26)
  context.stroke()
  context.lineWidth = 4
  context.beginPath()
  context.roundRect(24, 24, canvas.width - 48, canvas.height - 48, 16)
  context.stroke()

  const write = (text: string, size: number, weight: number, gap: number, baseline: number) => {
    context.font = fontFor(size, weight)
    let x = (canvas.width - textWidth(text, gap)) / 2
    for (const letter of text) {
      context.fillText(letter, x, baseline)
      x += context.measureText(letter).width + gap
    }
  }
  write(heading, headingSize, 800, spacing, small ? 144 : 146)
  if (small) write(small, noteSize, 600, 2, 214)
  return { dataUrl: canvas.toDataURL('image/png'), aspect: canvas.width / canvas.height }
}
