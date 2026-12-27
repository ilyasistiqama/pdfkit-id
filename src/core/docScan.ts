export type Point = { x: number; y: number }
/** kiri atas, kanan atas, kanan bawah, kiri bawah */
export type Quad = [Point, Point, Point, Point]
type Pixels = { data: Uint8ClampedArray; width: number; height: number }

const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
export const quadArea = (quad: Point[]) =>
  Math.abs(quad.reduce((sum, point, index) => {
    const next = quad[(index + 1) % quad.length]
    return sum + point.x * next.y - next.x * point.y
  }, 0)) / 2

/** Sudut harus membentuk segi empat cembung, supaya perspektifnya bisa diluruskan. */
export function isConvex(quad: Quad) {
  const turns = quad.map((point, index) => cross(point, quad[(index + 1) % 4], quad[(index + 2) % 4]))
  return turns.every((turn) => turn > 0) || turns.every((turn) => turn < 0)
}

export function orderQuad(points: Point[]): Quad {
  const center = { x: points.reduce((sum, { x }) => sum + x, 0) / 4, y: points.reduce((sum, { y }) => sum + y, 0) / 4 }
  const around = [...points].sort((a, b) => Math.atan2(a.y - center.y, a.x - center.x) - Math.atan2(b.y - center.y, b.x - center.x))
  const first = around.reduce((best, point, index) => (point.x + point.y < around[best].x + around[best].y ? index : best), 0)
  return [0, 1, 2, 3].map((offset) => around[(first + offset) % 4]) as Quad
}

function hull(points: Point[]) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  const half = (list: Point[]) => {
    const chain: Point[] = []
    for (const point of list) {
      while (chain.length > 1 && cross(chain[chain.length - 2], chain[chain.length - 1], point) <= 0) chain.pop()
      chain.push(point)
    }
    chain.pop()
    return chain
  }
  return [...half(sorted), ...half(sorted.reverse())]
}

/** Buang titik yang paling sedikit mengubah luas sampai tersisa empat sudut. */
function toQuad(outline: Point[]) {
  const points = [...outline]
  while (points.length > 4) {
    let weakest = 0
    let least = Infinity
    points.forEach((point, index) => {
      const loss = Math.abs(cross(points[(index + points.length - 1) % points.length], point, points[(index + 1) % points.length]))
      if (loss < least) {
        least = loss
        weakest = index
      }
    })
    points.splice(weakest, 1)
  }
  return points.length === 4 ? points : null
}

/** Garis terbaik (titik + arah) lewat sekumpulan titik tepi. */
function fitLine(points: Point[]) {
  const x = points.reduce((sum, point) => sum + point.x, 0) / points.length
  const y = points.reduce((sum, point) => sum + point.y, 0) / points.length
  let xx = 0
  let xy = 0
  let yy = 0
  for (const point of points) {
    xx += (point.x - x) ** 2
    xy += (point.x - x) * (point.y - y)
    yy += (point.y - y) ** 2
  }
  const angle = Math.atan2(2 * xy, xx - yy) / 2
  return { x, y, dx: Math.cos(angle), dy: Math.sin(angle) }
}

/**
 * Sudut kertas sering tumpul karena terlipat, membulat, atau terkena bayangan.
 * Perpotongan garis sisi lebih tepat daripada titik tepi yang terdekat.
 */
function refineQuad(quad: Point[], border: Point[], reach: number): Point[] {
  const lines = quad.map((a, index) => {
    const b = quad[(index + 1) % 4]
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const near = (distance: number) => border.filter((point) => {
      const along = ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / (length * length)
      return along > 0.12 && along < 0.88 && Math.abs(cross(a, b, point)) / length < distance
    })
    let points = near(reach)
    if (points.length < 8) return { ...a, dx: (b.x - a.x) / length, dy: (b.y - a.y) / length }
    let line = fitLine(points)
    // Putaran kedua membuang titik yang bukan bagian sisi, mis. jari di tepi kertas.
    points = points.filter((point) => Math.abs((point.x - line.x) * line.dy - (point.y - line.y) * line.dx) < reach / 3)
    if (points.length >= 8) line = fitLine(points)
    return line
  })
  return quad.map((corner, index) => {
    const p = lines[(index + 3) % 4]
    const q = lines[index]
    const divisor = p.dx * q.dy - p.dy * q.dx
    if (Math.abs(divisor) < 0.2) return corner
    const t = ((q.x - p.x) * q.dy - (q.y - p.y) * q.dx) / divisor
    const point = { x: p.x + t * p.dx, y: p.y + t * p.dy }
    return Math.hypot(point.x - corner.x, point.y - corner.y) < reach * 3 ? point : corner
  })
}

function blur(source: Float32Array, width: number, height: number, radius: number) {
  const pass = (input: Float32Array, length: number, lines: number, step: number, jump: number) => {
    const output = new Float32Array(input.length)
    for (let line = 0; line < lines; line++) {
      for (let index = 0; index < length; index++) {
        let sum = 0
        for (let offset = -radius; offset <= radius; offset++) {
          sum += input[line * jump + Math.min(length - 1, Math.max(0, index + offset)) * step]
        }
        output[line * jump + index * step] = sum / (radius * 2 + 1)
      }
    }
    return output
  }
  return pass(pass(source, width, height, 1, width), height, width, width, 1)
}

function otsu(values: Float32Array) {
  const histogram = new Uint32Array(256)
  for (const value of values) histogram[Math.max(0, Math.min(255, Math.round(value)))]++
  const total = values.length
  const sum = histogram.reduce((all, count, value) => all + count * value, 0)
  let below = 0
  let belowSum = 0
  let best = 0
  let threshold = 127
  for (let value = 0; value < 256; value++) {
    below += histogram[value]
    belowSum += histogram[value] * value
    if (!below || below === total) continue
    const difference = belowSum / below - (sum - belowSum) / (total - below)
    const variance = below * (total - below) * difference * difference
    if (variance > best) {
      best = variance
      threshold = value
    }
  }
  return threshold
}

/** Segi empat terbaik dari gugus piksel dalam `mask`; kertas harus besar dan mengisi segi empatnya. */
function bestQuad(mask: Uint8Array, width: number, height: number) {
  const seen = new Uint8Array(mask.length)
  const stack = new Int32Array(mask.length)
  let best: { quad: Point[]; score: number } | null = null
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue
    let top = 0
    let count = 0
    stack[top++] = start
    seen[start] = 1
    const left = new Int32Array(height).fill(width)
    const right = new Int32Array(height).fill(-1)
    const upper = new Int32Array(width).fill(height)
    const lower = new Int32Array(width).fill(-1)
    while (top) {
      const index = stack[--top]
      count++
      const x = index % width
      const y = (index - x) / width
      if (x < left[y]) left[y] = x
      if (x > right[y]) right[y] = x
      if (y < upper[x]) upper[x] = y
      if (y > lower[x]) lower[x] = y
      for (const next of [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1, index - width, index + width]) {
        if (next >= 0 && next < mask.length && mask[next] && !seen[next]) {
          seen[next] = 1
          stack[top++] = next
        }
      }
    }
    if (count < mask.length * 0.1) continue
    const outline: Point[] = []
    for (let y = 0; y < height; y++) if (right[y] >= 0) outline.push({ x: left[y], y }, { x: right[y] + 1, y: y + 1 }, { x: left[y], y: y + 1 }, { x: right[y] + 1, y })
    const shell = hull(outline)
    const rough = toQuad(shell)
    if (!rough) continue
    const border: Point[] = []
    for (let y = 0; y < height; y++) if (right[y] >= 0) border.push({ x: left[y], y: y + 0.5 }, { x: right[y] + 1, y: y + 0.5 })
    for (let x = 0; x < width; x++) if (lower[x] >= 0) border.push({ x: x + 0.5, y: upper[x] }, { x: x + 0.5, y: lower[x] + 1 })
    const quad = refineQuad(rough, border, Math.max(width, height) * 0.03)
    const area = quadArea(quad)
    const share = area / mask.length
    // Seluruh bidang foto berarti tepinya tidak ditemukan, bukan kertas.
    if (share < 0.15 || share > 0.97 || count / area < 0.72 || area / quadArea(shell) < 0.88) continue
    const score = share * (count / area) * (area / quadArea(shell))
    if (!best || score > best.score) best = { quad, score }
  }
  return best
}

/**
 * Cari kertas pada foto kecil (sisi panjang sekitar 400 piksel). Hasil berupa
 * pecahan 0..1 dari ukuran foto, atau `null` bila tidak ada tepi yang meyakinkan.
 */
export function detectPaper({ data, width, height }: Pixels): Quad | null {
  const luma = new Float32Array(width * height)
  const paperness = new Float32Array(width * height)
  for (let index = 0; index < luma.length; index++) {
    const [r, g, b] = [data[index * 4], data[index * 4 + 1], data[index * 4 + 2]]
    luma[index] = 0.299 * r + 0.587 * g + 0.114 * b
    // Kertas terang dan nyaris tanpa warna, meja kayu terang biasanya berwarna.
    paperness[index] = Math.max(0, luma[index] - 1.4 * (Math.max(r, g, b) - Math.min(r, g, b)))
  }
  const smoothLuma = blur(luma, width, height, 2)
  const candidates = [smoothLuma, blur(paperness, width, height, 2)].map((channel) => {
    const threshold = otsu(channel)
    return Uint8Array.from(channel, (value) => Number(value > threshold))
  })
  // Kertas putih di meja putih: bidang di antara garis tepi yang tipis.
  const edges = new Float32Array(luma.length)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x
      edges[index] = Math.hypot(smoothLuma[index + 1] - smoothLuma[index - 1], smoothLuma[index + width] - smoothLuma[index - width])
    }
  }
  const strong = [...edges].sort((a, b) => a - b)[Math.floor(edges.length * 0.9)]
  candidates.push(Uint8Array.from(edges, (value) => Number(value < Math.max(3, strong))))

  let best: { quad: Point[]; score: number } | null = null
  for (const mask of candidates) {
    const found = bestQuad(mask, width, height)
    if (found && (!best || found.score > best.score * 1.1)) best = found
  }
  if (!best) return null
  const quad = orderQuad(best.quad.map(({ x, y }) => ({ x: Math.max(0, Math.min(1, x / width)), y: Math.max(0, Math.min(1, y / height)) })))
  return isConvex(quad) ? quad : null
}

/** Koefisien yang memetakan persegi satuan (u, v) ke segi empat pada foto. */
export function unitToQuad([a, b, c, d]: Quad) {
  const dx1 = b.x - c.x
  const dx2 = d.x - c.x
  const dx3 = a.x - b.x + c.x - d.x
  const dy1 = b.y - c.y
  const dy2 = d.y - c.y
  const dy3 = a.y - b.y + c.y - d.y
  const divisor = dx1 * dy2 - dx2 * dy1
  const g = (dx3 * dy2 - dx2 * dy3) / divisor
  const h = (dx1 * dy3 - dx3 * dy1) / divisor
  return (u: number, v: number): Point => {
    const w = g * u + h * v + 1
    return {
      x: ((b.x - a.x + g * b.x) * u + (d.x - a.x + h * d.x) * v + a.x) / w,
      y: ((b.y - a.y + g * b.y) * u + (d.y - a.y + h * d.y) * v + a.y) / w,
    }
  }
}

export type ScanFilter = 'clean' | 'original' | 'black-white'

/** Luruskan kertas. `quad` memakai pecahan 0..1. */
export function straighten(source: Pixels, quad: Quad, maxEdge = 2200): Pixels {
  const corners = quad.map(({ x, y }) => ({ x: x * source.width, y: y * source.height })) as Quad
  const span = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
  let width = Math.max(span(corners[0], corners[1]), span(corners[3], corners[2]))
  let height = Math.max(span(corners[0], corners[3]), span(corners[1], corners[2]))
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  width = Math.max(1, Math.round(width * scale))
  height = Math.max(1, Math.round(height * scale))
  const map = unitToQuad(corners)
  const output = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const point = map((x + 0.5) / width, (y + 0.5) / height)
      const sx = Math.max(0, Math.min(source.width - 1.001, point.x - 0.5))
      const sy = Math.max(0, Math.min(source.height - 1.001, point.y - 0.5))
      const x0 = Math.floor(sx)
      const y0 = Math.floor(sy)
      const fx = sx - x0
      const fy = sy - y0
      const at = (y0 * source.width + x0) * 4
      const right = x0 + 1 < source.width ? 4 : 0
      const down = y0 + 1 < source.height ? source.width * 4 : 0
      const target = (y * width + x) * 4
      for (let channel = 0; channel < 3; channel++) {
        const upper = source.data[at + channel] * (1 - fx) + source.data[at + right + channel] * fx
        const lower = source.data[at + down + channel] * (1 - fx) + source.data[at + down + right + channel] * fx
        output[target + channel] = upper * (1 - fy) + lower * fy
      }
      output[target + 3] = 255
    }
  }
  return { data: output, width, height }
}

/** Ratakan bayangan dengan membagi tiap piksel dengan terang kertas di sekitarnya. */
export function enhanceScan({ data, width, height }: Pixels, filter: ScanFilter) {
  if (filter === 'original') return
  const cell = Math.max(8, Math.round(Math.max(width, height) / 48))
  const columns = Math.ceil(width / cell)
  const rows = Math.ceil(height / cell)
  const paper = new Float32Array(columns * rows)
  const samples: number[] = []
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      samples.length = 0
      for (let y = row * cell; y < Math.min(height, (row + 1) * cell); y += 2) {
        for (let x = column * cell; x < Math.min(width, (column + 1) * cell); x += 2) {
          const at = (y * width + x) * 4
          samples.push(0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2])
        }
      }
      samples.sort((a, b) => a - b)
      paper[row * columns + column] = samples[Math.floor(samples.length * 0.85)] ?? 255
    }
  }
  // Sel yang tertutup foto atau blok hitam meminjam terang kertas dari sekitarnya.
  const typical = [...paper].sort((a, b) => a - b)[Math.floor(paper.length * 0.6)]
  const light = blur(paper.map((value) => Math.max(value, typical * 0.45)), columns, rows, 1)
  for (let y = 0; y < height; y++) {
    const gy = Math.max(0, Math.min(rows - 1.001, y / cell - 0.5))
    const row = Math.floor(gy)
    const below = Math.min(rows - 1, row + 1)
    for (let x = 0; x < width; x++) {
      const gx = Math.max(0, Math.min(columns - 1.001, x / cell - 0.5))
      const column = Math.floor(gx)
      const beside = Math.min(columns - 1, column + 1)
      const fx = gx - column
      const fy = gy - row
      const white = (light[row * columns + column] * (1 - fx) + light[row * columns + beside] * fx) * (1 - fy) +
        (light[below * columns + column] * (1 - fx) + light[below * columns + beside] * fx) * fy
      const at = (y * width + x) * 4
      const gain = 255 / Math.max(40, white)
      if (filter === 'black-white') {
        const value = (0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2]) * gain
        data[at] = data[at + 1] = data[at + 2] = value < 178 ? 0 : 255
        continue
      }
      for (let channel = 0; channel < 3; channel++) {
        // Titik putih ditarik sedikit agar serat kertas hilang dan tinta tetap pekat.
        data[at + channel] = (data[at + channel] * gain - 22) * 1.17
      }
    }
  }
}
