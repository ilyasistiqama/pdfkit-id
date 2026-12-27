import { t } from '../i18n'
import { detectPaper, enhanceScan, straighten, type Quad, type ScanFilter } from './docScan'
import { normalizePhotoFile, withPhotoImage } from './photoInput'

const SOURCE_EDGE = 3000
export const FULL_PHOTO: Quad = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]

const jpeg = async (canvas: HTMLCanvasElement, quality: number) => {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  if (!blob) throw new Error(t('Foto belum bisa disimpan. Tutup beberapa tab lalu coba lagi.', 'The photo could not be saved. Close a few tabs and try again.'))
  return blob
}

function draw(source: CanvasImageSource, width: number, height: number, edge: number) {
  const scale = Math.min(1, edge / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error(t('Browser tidak bisa memproses foto ini.', 'The browser could not process this photo.'))
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  return { canvas, context }
}

/** Tarik sudut otomatis sedikit ke dalam supaya tepi meja tidak ikut sebagai garis. */
function insetQuad(quad: Quad, amount = 0.008): Quad {
  const x = quad.reduce((sum, point) => sum + point.x, 0) / 4
  const y = quad.reduce((sum, point) => sum + point.y, 0) / 4
  return quad.map((point) => ({ x: point.x + (x - point.x) * amount * 2, y: point.y + (y - point.y) * amount * 2 })) as Quad
}

export type ScanSource = { blob: Blob; ratio: number; quad: Quad; detected: boolean }

async function prepare(source: CanvasImageSource, width: number, height: number): Promise<ScanSource> {
  const small = draw(source, width, height, 400)
  const quad = detectPaper(small.context.getImageData(0, 0, small.canvas.width, small.canvas.height))
  const full = draw(source, width, height, SOURCE_EDGE)
  const blob = await jpeg(full.canvas, 0.94)
  full.canvas.width = 0
  small.canvas.width = 0
  return { blob, ratio: width / height, quad: quad ? insetQuad(quad) : FULL_PHOTO, detected: quad !== null }
}

export const scanFromFile = async (file: File) =>
  withPhotoImage(await normalizePhotoFile(file), (photo) => prepare(photo, photo.naturalWidth, photo.naturalHeight))

export const scanFromVideo = (video: HTMLVideoElement) => prepare(video, video.videoWidth, video.videoHeight)

export async function renderScan(source: Blob, quad: Quad, filter: ScanFilter, rotation: number): Promise<Blob> {
  return withPhotoImage(source, async (photo) => {
    const { canvas, context } = draw(photo, photo.naturalWidth, photo.naturalHeight, SOURCE_EDGE)
    const page = straighten(context.getImageData(0, 0, canvas.width, canvas.height), quad)
    canvas.width = 0
    enhanceScan(page, filter)
    const flat = document.createElement('canvas')
    flat.width = page.width
    flat.height = page.height
    flat.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(page.data), page.width, page.height), 0, 0)
    if (!rotation) {
      const blob = await jpeg(flat, 0.86)
      flat.width = 0
      return blob
    }
    const turned = document.createElement('canvas')
    const sideways = rotation % 180 !== 0
    turned.width = sideways ? page.height : page.width
    turned.height = sideways ? page.width : page.height
    const target = turned.getContext('2d')
    target?.translate(turned.width / 2, turned.height / 2)
    target?.rotate((rotation * Math.PI) / 180)
    target?.drawImage(flat, -page.width / 2, -page.height / 2)
    const blob = await jpeg(turned, 0.86)
    flat.width = 0
    turned.width = 0
    return blob
  })
}
