import { describe, expect, it, vi } from 'vitest'
import { detectPaper, enhanceScan, isConvex, orderQuad, straighten, unitToQuad, type Point, type Quad } from './docScan'

const inside = (quad: Quad, x: number, y: number) => {
  const signs = quad.map((a, index) => {
    const b = quad[(index + 1) % 4]
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0
  })
  return signs.every(Boolean) || signs.every((sign) => !sign)
}

/** Foto buatan: kertas di atas meja, dengan bayangan, derau, dan baris tulisan. */
function photo(quad: Quad, table: number[], paper: number[], { shadow = 0, text = true } = {}) {
  const width = 300
  const height = 400
  const data = new Uint8ClampedArray(width * height * 4)
  let seed = 5
  const noise = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 - 0.5) * 10
  const map = unitToQuad(quad)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const base = inside(quad, x / width, y / height) ? paper : table
      const dim = 1 - shadow * (x / width)
      const grain = noise()
      data.set([...base.map((value) => value * dim + grain), 255], (y * width + x) * 4)
    }
  }
  if (text) {
    for (let line = 0; line < 14; line++) {
      for (let u = 0.12; u < 0.85; u += 0.002) {
        if (Math.floor(u * 40) % 5 === 0) continue
        const { x, y } = map(u, 0.12 + line * 0.055)
        data.set([25, 25, 30, 255], (Math.floor(y * height) * width + Math.floor(x * width)) * 4)
      }
    }
  }
  return { data, width, height }
}

const expectNear = (found: Quad | null, expected: Quad, tolerance = 0.025) => {
  expect(found).not.toBeNull()
  found!.forEach((point, index) => {
    expect(Math.hypot(point.x - expected[index].x, point.y - expected[index].y)).toBeLessThan(tolerance)
  })
}

const tilted: Quad = [{ x: 0.2, y: 0.15 }, { x: 0.82, y: 0.1 }, { x: 0.9, y: 0.86 }, { x: 0.12, y: 0.9 }]

// Perhitungan berat; server build lebih lambat daripada laptop.
vi.setConfig({ testTimeout: 30_000 })

describe('deteksi tepi kertas', () => {
  it('menemukan kertas di meja gelap, kayu terang, dan saat ada bayangan', () => {
    expectNear(detectPaper(photo(tilted, [60, 50, 45], [235, 232, 225])), tilted)
    expectNear(detectPaper(photo(tilted, [205, 165, 115], [240, 238, 232])), tilted)
    expectNear(detectPaper(photo(tilted, [70, 60, 50], [235, 232, 225], { shadow: 0.35 })), tilted)
  })

  it('tidak mengarang tepi pada bidang polos', () => {
    const plain: Quad = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]
    expect(detectPaper(photo(plain, [235, 235, 235], [235, 235, 235], { text: false }))).toBeNull()
  })

  it('mengurutkan sudut dan mengenali bentuk yang tidak bisa diluruskan', () => {
    const shuffled = [tilted[2], tilted[0], tilted[3], tilted[1]]
    expect(orderQuad(shuffled)).toEqual(tilted)
    expect(isConvex(tilted)).toBe(true)
    expect(isConvex([tilted[0], tilted[2], tilted[1], tilted[3]])).toBe(false)
  })
})

describe('meluruskan dan membersihkan scan', () => {
  it('memetakan keempat sudut dengan tepat', () => {
    const map = unitToQuad(tilted)
    const corners: Point[] = [map(0, 0), map(1, 0), map(1, 1), map(0, 1)]
    corners.forEach((point, index) => {
      expect(point.x).toBeCloseTo(tilted[index].x)
      expect(point.y).toBeCloseTo(tilted[index].y)
    })
  })

  it('hasil lurus hanya berisi kertas dan bayangannya hilang', () => {
    const page = straighten(photo(tilted, [60, 50, 45], [235, 232, 225], { shadow: 0.35 }), tilted)
    const at = (u: number, v: number) => page.data[(Math.floor(v * page.height) * page.width + Math.floor(u * page.width)) * 4]
    expect(at(0.03, 0.04)).toBeGreaterThan(at(0.97, 0.04) + 30)
    enhanceScan(page, 'bersih')
    for (const [u, v] of [[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]]) expect(at(u, v)).toBeGreaterThan(228)
    enhanceScan(page, 'hitam-putih')
    expect(new Set(page.data.filter((_, index) => index % 4 === 0))).toEqual(new Set([0, 255]))
  })
})
