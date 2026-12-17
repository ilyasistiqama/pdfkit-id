import { describe, expect, it } from 'vitest'
import { initialLongSide, MAX_PIXELS, MIN_TARGET, outputName, pngLevels, Q_MAX, searchUnderTarget, TargetTooSmallError } from './compressImage'

/** Model kasar ukuran JPEG: header tetap + bit per piksel yang naik tajam mendekati kualitas 1. */
function fakeEncoder(options: { header?: number; detail?: number; noise?: number; failAbove?: number } = {}) {
  const { header = 620, detail = 1, noise = 0, failAbove = Infinity } = options
  let calls = 0
  const encode = async (width: number, height: number, quality: number) => {
    calls++
    if (width * height > failAbove) return null
    const bpp = detail * (0.15 + 3.5 * quality ** 3)
    // Derau deterministik agar ukuran tidak monoton terhadap kualitas.
    const jitter = noise ? 1 + noise * Math.sin(quality * 977 + width * 13 + height * 7) : 1
    const size = Math.round(header + ((width * height * bpp) / 8) * jitter)
    return { size, data: { width, height, quality, size } }
  }
  return { encode, calls: () => calls }
}

describe('searchUnderTarget', () => {
  const photos = [
    [4000, 3000], [3000, 4000], [12000, 9000], [1920, 1080], [640, 480], [300, 300], [50, 2000], [1, 1], [8000, 1],
  ] as const
  const targets = [MIN_TARGET, 5_000, 20_000, 100_000, 200_000, 500_000, 1_000_000, 5_000_000]

  it('hasil selalu <= target untuk semua kombinasi ukuran foto, target, dan derau', async () => {
    for (const [width, height] of photos) {
      for (const target of targets) {
        for (const options of [{}, { noise: 0.2 }, { detail: 4, noise: 0.35 }, { failAbove: 2_000_000 }]) {
          const { encode } = fakeEncoder(options)
          const result = await searchUnderTarget({ width, height, target, encode })
          expect(result.size, `${width}x${height} → ${target}`).toBeLessThanOrEqual(target)
          expect(result.width).toBeGreaterThanOrEqual(1)
          expect(result.height).toBeGreaterThanOrEqual(1)
          expect(result.width).toBeLessThanOrEqual(width)
          expect(result.height).toBeLessThanOrEqual(height)
        }
      }
    }
  })

  it('mempertahankan resolusi asli bila kualitas wajar sudah muat', async () => {
    const { encode } = fakeEncoder()
    const result = await searchUnderTarget({ width: 1600, height: 1200, target: 500_000, encode })
    expect([result.width, result.height]).toEqual([1600, 1200])
    expect(result.quality).toBeGreaterThanOrEqual(0.5)
  })

  it('memperkecil resolusi sebelum kualitas turun di bawah 0,5', async () => {
    const { encode } = fakeEncoder()
    const result = await searchUnderTarget({ width: 4000, height: 3000, target: 100_000, encode })
    expect(result.width).toBeLessThan(4000)
    expect(result.quality).toBeGreaterThanOrEqual(0.5)
    expect(result.width / result.height).toBeCloseTo(4 / 3, 1)
  })

  it('memaksimalkan pemakaian target, tidak membuang kualitas', async () => {
    const { encode } = fakeEncoder()
    const target = 300_000
    const result = await searchUnderTarget({ width: 1600, height: 1200, target, encode })
    expect(result.size).toBeGreaterThan(target * 0.85)
  })

  it('jumlah encode tetap wajar untuk foto raksasa dan target kecil', async () => {
    const { encode, calls } = fakeEncoder({ detail: 6 })
    await searchUnderTarget({ width: 12000, height: 9000, target: MIN_TARGET, encode })
    expect(calls()).toBeLessThan(80)
  })

  it('membatasi jumlah piksel awal agar kanvas aman di perangkat mobile', () => {
    const long = initialLongSide(12000, 9000)
    expect(long * Math.round((long * 9000) / 12000)).toBeLessThanOrEqual(MAX_PIXELS + long)
    expect(initialLongSide(800, 600)).toBe(800)
  })

  it('menolak target di bawah batas minimum dan target tidak valid', async () => {
    const { encode } = fakeEncoder()
    for (const target of [0, 500, MIN_TARGET - 1, Number.NaN, -1]) {
      await expect(searchUnderTarget({ width: 100, height: 100, target, encode })).rejects.toBeInstanceOf(TargetTooSmallError)
    }
  })

  it('gagal dengan pesan jelas bila encoder tidak pernah berhasil', async () => {
    await expect(searchUnderTarget({ width: 100, height: 100, target: 10_000, encode: async () => null }))
      .rejects.toBeInstanceOf(TargetTooSmallError)
  })

  it('bisa dibatalkan', async () => {
    const controller = new AbortController()
    controller.abort()
    const { encode } = fakeEncoder()
    await expect(searchUnderTarget({ width: 100, height: 100, target: 10_000, encode, signal: controller.signal }))
      .rejects.toThrow()
  })
})

describe('outputName', () => {
  it('mengganti ekstensi sesuai format hasil', () => {
    expect(outputName('pas foto.JPEG')).toBe('pas foto-kompres.jpg')
    expect(outputName('scan.png', 'jpeg')).toBe('scan-kompres.jpeg')
    expect(outputName('foto.jfif', 'webp')).toBe('foto-kompres.webp')
    expect(outputName('tanpa-ekstensi', 'png')).toBe('tanpa-ekstensi-kompres.png')
    expect(outputName('.jpg')).toBe('foto-kompres.jpg')
  })
})

describe('pngLevels', () => {
  it('kualitas tertinggi berarti lossless, lalu tingkat warna turun bertahap', () => {
    expect(pngLevels(Q_MAX)).toBe(256)
    expect(pngLevels(0.5)).toBeGreaterThan(pngLevels(0.2))
    expect(pngLevels(0.05)).toBeLessThanOrEqual(3)
    for (let q = 0.05; q < Q_MAX; q += 0.01) {
      expect(pngLevels(q)).toBeGreaterThanOrEqual(2)
      expect(pngLevels(q)).toBeLessThanOrEqual(255)
    }
  })
})
