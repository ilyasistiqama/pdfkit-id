import { t } from '../i18n'
import { normalizePhotoFile, withPhotoImage } from './photoInput'

/**
 * Kompres foto menjadi JPEG, WebP, atau PNG yang ukurannya PASTI tidak melebihi target.
 *
 * Kualitas JPEG tidak berbanding lurus dengan ukuran berkas, jadi algoritme ini
 * tidak menebak: setiap kandidat benar-benar di-encode dan ukurannya diukur
 * dalam byte. Hanya kandidat yang terbukti muat yang boleh menjadi hasil.
 *
 * Urutan prioritas: resolusi asli dengan kualitas setinggi mungkin, lalu
 * resolusi diperkecil bila kualitas wajar (>= 0,5) tetap terlalu besar, dan
 * terakhir kualitas rendah pada resolusi kecil. Karena JPEG 1×1 piksel hanya
 * sekitar 0,6 KB, setiap target >= MIN_TARGET selalu bisa dicapai.
 */

/** Target terkecil yang dijamin tercapai (header JPEG saja sekitar 600 byte). */
export const MIN_TARGET = 2_000
/** Batas piksel kanvas agar aman di Safari iOS (maks. 16,7 MP). */
export const MAX_PIXELS = 16_000_000

export const Q_MAX = 0.95
/** Di bawah kualitas ini, lebih baik resolusi diperkecil dulu. */
const Q_FLOOR = 0.5
const Q_MIN = 0.05
/** Sisi terpanjang minimum sebelum kualitas boleh turun di bawah Q_FLOOR. */
const KEEP_SIDE = 480
const SEARCH_STEPS = 7

export type Encoded<T> = { size: number; data: T }
export type Encoder<T> = (width: number, height: number, quality: number) => Promise<Encoded<T> | null>

export type SizeSearchResult<T> = Encoded<T> & { width: number; height: number; quality: number }

export class TargetTooSmallError extends Error {
  constructor() {
    super(t('Target terlalu kecil untuk berkas gambar. Gunakan minimal 2 KB.', 'The target is too small for an image file. Use at least 2 KB.'))
    this.name = 'TargetTooSmallError'
  }
}

function dimensions(width: number, height: number, long: number) {
  const ratio = long / Math.max(width, height)
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  }
}

/** Sisi terpanjang awal: resolusi asli, dibatasi MAX_PIXELS. */
export function initialLongSide(width: number, height: number) {
  const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (width * height)))
  return Math.max(1, Math.floor(Math.max(width, height) * scale))
}

/**
 * Cari JPEG terbaik yang ukurannya <= target. `encode` boleh gagal (null),
 * misalnya kanvas terlalu besar untuk perangkat; resolusi lalu diperkecil.
 */
export async function searchUnderTarget<T>(options: {
  width: number
  height: number
  target: number
  encode: Encoder<T>
  signal?: AbortSignal
  onStep?: () => void
}): Promise<SizeSearchResult<T>> {
  const { width, height, target, encode, signal, onStep } = options
  if (!Number.isFinite(target) || target < MIN_TARGET) throw new TargetTooSmallError()
  if (!(width >= 1 && height >= 1)) throw new Error(t('Ukuran gambar tidak valid.', 'The image size is not valid.'))

  const run = async (dims: { width: number; height: number }, quality: number) => {
    signal?.throwIfAborted()
    const encoded = await encode(dims.width, dims.height, quality)
    onStep?.()
    return encoded ? { ...encoded, ...dims, quality } : null
  }

  let long = initialLongSide(width, height)
  // Selalu berhenti: `long` bilangan bulat >= 1 yang turun di setiap putaran.
  for (;;) {
    const dims = dimensions(width, height, long)
    const floor = long > KEEP_SIDE ? Q_FLOOR : Q_MIN

    const top = await run(dims, Q_MAX)
    if (top === null) {
      if (long === 1) break
      long = Math.max(1, Math.floor(long / 2))
      continue
    }
    if (top.size <= target) return top

    const low = await run(dims, floor)
    if (low && low.size <= target) {
      // Cari kualitas tertinggi yang masih muat. Hasil tidak harus monoton,
      // jadi yang disimpan selalu kandidat muat dengan kualitas tertinggi.
      let best = low
      let lo = floor
      let hi = Q_MAX
      for (let step = 0; step < SEARCH_STEPS; step++) {
        const quality = Math.round(((lo + hi) / 2) * 1000) / 1000
        if (quality <= lo || quality >= hi) break
        const candidate = await run(dims, quality)
        if (candidate && candidate.size <= target) {
          if (candidate.quality > best.quality) best = candidate
          lo = quality
        } else hi = quality
      }
      return best
    }

    if (long === 1) break
    // Ukuran JPEG kira-kira sebanding dengan jumlah piksel.
    const measured = low?.size ?? top.size
    const ratio = Math.min(0.9, Math.max(0.1, Math.sqrt(target / measured) * 0.95))
    let next = Math.min(long - 1, Math.floor(long * ratio))
    // Jangan lompat dari resolusi "wajar" langsung terlalu kecil: beri
    // kesempatan kualitas rendah di sekitar KEEP_SIDE lebih dulu.
    if (long > KEEP_SIDE && next < KEEP_SIDE) next = KEEP_SIDE
    long = Math.max(1, next)
  }

  throw new TargetTooSmallError()
}

export type OutputFormat = 'jpg' | 'jpeg' | 'webp' | 'png'

export const OUTPUT_TYPES: Record<OutputFormat, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', png: 'image/png',
}

export type CompressedImage = {
  blob: Blob
  width: number
  height: number
  /** null bila berkas asli dipertahankan karena sudah memenuhi target */
  quality: number | null
  originalWidth: number
  originalHeight: number
}

/** Browser lama (mis. Safari < 17) diam-diam mengganti WebP menjadi PNG. */
export function canEncode(format: OutputFormat) {
  if (typeof document === 'undefined') return false
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  return canvas.toDataURL(OUTPUT_TYPES[format]).startsWith(`data:${OUTPUT_TYPES[format]}`)
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob(resolve, type, quality)
    } catch {
      resolve(null)
    }
  })
}

/**
 * PNG tidak punya pengaturan kualitas. "Kualitas" dipetakan ke jumlah tingkat
 * warna per kanal: Q_MAX berarti lossless, makin rendah makin sedikit warna
 * sehingga kompresi PNG jauh lebih efektif.
 */
export function pngLevels(quality: number) {
  if (quality >= Q_MAX) return 256
  return Math.max(2, Math.min(255, Math.round(2 + 254 * quality ** 2)))
}

function posterize(source: ImageData, levels: number) {
  const output = new ImageData(new Uint8ClampedArray(source.data), source.width, source.height)
  const step = 255 / (levels - 1)
  const table = new Uint8ClampedArray(256)
  for (let value = 0; value < 256; value++) table[value] = Math.round(Math.round(value / step) * step)
  const { data } = output
  for (let i = 0; i < data.length; i += 4) {
    data[i] = table[data[i]]
    data[i + 1] = table[data[i + 1]]
    data[i + 2] = table[data[i + 2]]
  }
  return output
}

/** Kompres satu foto (format apa pun yang bisa dibuka browser) ke JPEG/WebP/PNG <= target byte. */
export async function compressImageToTarget(
  file: Blob,
  target: number,
  options: { format?: OutputFormat; signal?: AbortSignal; onStep?: () => void } = {},
): Promise<CompressedImage> {
  if (!Number.isFinite(target) || target < MIN_TARGET) throw new TargetTooSmallError()
  const type = OUTPUT_TYPES[options.format ?? 'jpg']
  const photo = await normalizePhotoFile(file instanceof File ? file : new File([file], 'foto'))

  return withPhotoImage(photo, async (image) => {
    const originalWidth = image.naturalWidth
    const originalHeight = image.naturalHeight

    // Berkas yang formatnya sama dan sudah muat tidak perlu di-encode ulang.
    if (photo.type === type && photo.size <= target) {
      return { blob: photo, width: originalWidth, height: originalHeight, quality: null, originalWidth, originalHeight }
    }

    const canvas = document.createElement('canvas')
    let drawn = ''
    let pixels: ImageData | null = null
    const encode: Encoder<Blob> = async (width, height, quality) => {
      const key = `${width}x${height}`
      const ctx = canvas.getContext('2d', { willReadFrequently: type === 'image/png' })
      if (!ctx) return null
      if (drawn !== key) {
        canvas.width = width
        canvas.height = height
        // JPEG tidak punya transparansi: latar putih, bukan hitam.
        if (type === 'image/jpeg') {
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, width, height)
        }
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(image, 0, 0, width, height)
        pixels = type === 'image/png' ? ctx.getImageData(0, 0, width, height) : null
        drawn = key
      }
      if (pixels) {
        const levels = pngLevels(quality)
        ctx.putImageData(levels >= 256 ? pixels : posterize(pixels, levels), 0, 0)
      }
      const blob = await canvasBlob(canvas, type, quality)
      return blob && blob.size > 0 && blob.type === type ? { size: blob.size, data: blob } : null
    }

    try {
      const best = await searchUnderTarget({
        width: originalWidth, height: originalHeight, target, encode, signal: options.signal, onStep: options.onStep,
      })
      if (best.data.size > target) throw new TargetTooSmallError()
      return {
        blob: best.data, width: best.width, height: best.height, quality: best.quality, originalWidth, originalHeight,
      }
    } catch (error) {
      if (error instanceof TargetTooSmallError && !canEncode(options.format ?? 'jpg')) {
        throw new Error(t(`Browser ini belum bisa membuat berkas ${(options.format ?? 'jpg').toUpperCase()}. Pilih format lain.`, `This browser cannot create ${(options.format ?? 'jpg').toUpperCase()} files yet. Choose another format.`))
      }
      throw error
    } finally {
      canvas.width = 0
      canvas.height = 0
      pixels = null
    }
  })
}

/** Nama keluaran dengan ekstensi sesuai format hasil. */
export function outputName(name: string, format: OutputFormat = 'jpg') {
  const base = name.replace(/\.[^./\\]+$/, '') || t('foto', 'photo')
  return `${base}-${t('kompres', 'compressed')}.${format}`
}
