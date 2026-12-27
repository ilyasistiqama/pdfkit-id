import { CELL_GAP, rowText, type TextRunBox } from './pdfText'

/** Semua koordinat dalam poin dari kiri atas halaman yang terlihat. */
export type WordRun = TextRunBox & { bold?: boolean; italic?: boolean; url?: string }
export type Rule = { x0: number; x1: number; y0: number; y1: number }
export type WordRow = { runs: WordRun[]; x: number; right: number; y: number; size: number }

export type WordTextBlock = {
  kind: 'paragraph'
  rows: WordRow[]
  align: 'left' | 'center' | 'right' | 'justify'
  /** jarak antarbaris dalam paragraf */
  pitch: number
  top: number
  bottom: number
  /** posisi mulai tiap kolom setelah tab */
  tabs: number[]
  ruleBelow?: boolean
}
export type WordCell = { rows: WordRow[]; span: number }
export type WordTableBlock = {
  kind: 'table'
  columns: number[]
  rows: { cells: WordCell[]; height: number }[]
  bordered: boolean
  x: number
  top: number
  bottom: number
}
export type WordBlock = WordTextBlock | WordTableBlock

const toRow = (runs: WordRun[]): WordRow => {
  const sorted = [...runs].sort((a, b) => a.x - b.x)
  // Garis dasar mengikuti teks terbesar agar pangkat kecil tidak menggeser barisnya.
  const main = sorted.reduce((best, run) => (run.size > best.size ? run : best))
  return { runs: sorted, x: sorted[0].x, right: Math.max(...sorted.map(({ right }) => right)), y: main.y, size: main.size }
}

export function visualRows(runs: WordRun[]): WordRow[] {
  const sorted = runs.filter(({ text }) => text.trim()).sort((a, b) => a.y - b.y || a.x - b.x)
  const groups: WordRun[][] = []
  for (const run of sorted) {
    const group = groups.at(-1)
    if (group && Math.abs(run.y - group[0].y) <= Math.max(run.size, group[0].size) * 0.45) group.push(run)
    else groups.push([run])
  }
  return groups.map(toRow)
}

export function splitCells(row: WordRow): WordRow[] {
  const cells: WordRun[][] = [[row.runs[0]]]
  row.runs.slice(1).forEach((run, index) => {
    const previous = row.runs[index]
    if (run.x - previous.right > run.size * CELL_GAP) cells.push([run])
    else cells[cells.length - 1].push(run)
  })
  return cells.map(toRow)
}

/** Pisahkan tata letak dua kolom; teks selebar halaman di atas dan bawahnya tetap berurutan. */
export function columnFlows(runs: WordRun[], width: number): { runs: WordRun[]; column: 0 | 1 | 2 }[] {
  const body = runs.filter(({ text }) => text.trim())
  let best: { from: number; to: number; x: number; score: number } | null = null
  for (let x = width * 0.35; x <= width * 0.65; x += width * 0.01) {
    const breaks = [-Infinity, ...body.filter((run) => run.x < x && run.right > x).map(({ y }) => y).sort((a, b) => a - b), Infinity]
    for (let index = 1; index < breaks.length; index++) {
      const from = breaks[index - 1]
      const to = breaks[index]
      const band = body.filter(({ y }) => y > from && y < to)
      const sides = [band.filter((run) => run.right <= x), band.filter((run) => run.x >= x)]
      const rows = sides.map(visualRows)
      if (Math.min(rows[0].length, rows[1].length) < 6) continue
      // Kolom prosa berisi baris panjang di kedua sisi; tabel dan formulir tidak.
      const long = rows.map((side) => side.filter((row) => row.right - row.x > width * 0.27).length / side.length)
      if (Math.min(...long) < 0.6) continue
      const gutter = Math.min(...sides[1].map((run) => run.x)) - Math.max(...sides[0].map((run) => run.right))
      if (gutter < width * 0.015) continue
      const score = rows[0].length + rows[1].length
      if (!best || score > best.score) best = { from, to, x, score }
    }
  }
  if (!best) return [{ runs: body, column: 0 }]
  const { from, to, x } = best
  const above = body.filter(({ y }) => y <= from)
  const band = body.filter(({ y }) => y > from && y < to)
  const below = body.filter(({ y }) => y >= to)
  return ([
    { runs: above, column: 0 }, { runs: band.filter((run) => run.right <= x), column: 1 },
    { runs: band.filter((run) => run.x >= x), column: 2 }, { runs: below, column: 0 },
  ] as const).filter((flow) => flow.runs.length)
}

const cluster = (values: number[], tolerance: number) => {
  const result: number[] = []
  for (const value of [...values].sort((a, b) => a - b)) {
    if (!result.length || value - result[result.length - 1] > tolerance) result.push(value)
  }
  return result
}

/** Tabel dari garis yang benar-benar tergambar di halaman. */
export function ruledTables(rules: Rule[], runs: WordRun[]): { tables: WordTableBlock[]; used: Set<WordRun>; usedRules: Set<Rule> } {
  const horizontal = rules.filter((rule) => rule.y1 - rule.y0 < 3 && rule.x1 - rule.x0 > 12)
  const vertical = rules.filter((rule) => rule.x1 - rule.x0 < 3 && rule.y1 - rule.y0 > 6)
  const tables: WordTableBlock[] = []
  const used = new Set<WordRun>()
  const usedRules = new Set<Rule>()
  // Ribuan garis berarti peta atau gambar teknik, bukan tabel.
  if (horizontal.length + vertical.length > 3000) return { tables, used, usedRules }
  const touches = (a: Rule, b: Rule) => a.x0 - 3 <= b.x1 && b.x0 - 3 <= a.x1 && a.y0 - 3 <= b.y1 && b.y0 - 3 <= a.y1

  const remaining = new Set([...horizontal, ...vertical])
  for (const seed of [...remaining]) {
    if (!remaining.delete(seed)) continue
    const group = [seed]
    for (let index = 0; index < group.length; index++) {
      for (const rule of [...remaining]) {
        if (touches(group[index], rule)) {
          remaining.delete(rule)
          group.push(rule)
        }
      }
    }
    const lines = group.filter((rule) => horizontal.includes(rule))
    const posts = group.filter((rule) => vertical.includes(rule))
    const ys = cluster(lines.map(({ y0, y1 }) => (y0 + y1) / 2), 4)
    const xs = cluster(posts.map(({ x0, x1 }) => (x0 + x1) / 2), 4)
    if (xs.length < 3 || ys.length < 2) continue
    const inside = runs.filter((run) => !used.has(run) && run.text.trim() &&
      (run.x + run.right) / 2 > xs[0] && (run.x + run.right) / 2 < xs[xs.length - 1] &&
      run.y - run.size * 0.35 > ys[0] && run.y - run.size * 0.35 < ys[ys.length - 1])
    if (!inside.length) continue

    const rows = ys.slice(1).map((bottom, index) => {
      const top = ys[index]
      const middle = (top + bottom) / 2
      const cells: WordCell[] = []
      let start = 0
      for (let column = 0; column < xs.length - 1; column++) {
        const edge = xs[column + 1]
        const closed = column === xs.length - 2 || posts.some((post) => Math.abs((post.x0 + post.x1) / 2 - edge) < 4 && post.y0 < middle && post.y1 > middle)
        if (!closed) continue
        const content = inside.filter((run) => {
          const x = (run.x + run.right) / 2
          const y = run.y - run.size * 0.35
          return x > xs[start] && x < edge && y > top && y < bottom
        })
        content.forEach((run) => used.add(run))
        cells.push({ rows: visualRows(content), span: column - start + 1 })
        start = column + 1
      }
      return { cells, height: bottom - top }
    })
    group.forEach((rule) => usedRules.add(rule))
    tables.push({
      kind: 'table', bordered: true, rows, x: xs[0], top: ys[0], bottom: ys[ys.length - 1],
      columns: xs.slice(1).map((x, index) => x - xs[index]),
    })
  }
  return { tables, used, usedRules }
}

/** Tabel tanpa garis: sedikitnya tiga baris beruntun dengan tiga kolom yang sejajar. */
function alignedTable(rows: WordRow[], right: number): WordTableBlock | null {
  const split = rows.map(splitCells)
  const size = Math.max(...rows.map((row) => row.size))
  const starts = cluster(split.flatMap((cells) => cells.map(({ x }) => x)), size * 1.2)
  if (starts.length < 3 || starts.length > 12) return null
  const column = (cell: WordRow) => starts.findLastIndex((start) => cell.x >= start - 1)
  if (split.some((cells) => new Set(cells.map(column)).size !== cells.length)) return null
  // Kolom yang hanya muncul sekali menandakan teks acak, bukan tabel.
  if (starts.some((_, index) => split.filter((cells) => cells.some((cell) => column(cell) === index)).length < 2)) return null
  const edges = [...starts, Math.max(right, ...rows.map((row) => row.right))]
  return {
    kind: 'table', bordered: false, x: starts[0], top: rows[0].y - rows[0].size, bottom: rows[rows.length - 1].y + rows[rows.length - 1].size * 0.25,
    columns: starts.map((start, index) => edges[index + 1] - start),
    rows: split.map((cells, index) => ({
      height: index + 1 < rows.length ? rows[index + 1].y - rows[index].y : rows[index].size * 1.3,
      cells: starts.map((_, position) => ({ span: 1, rows: cells.filter((cell) => column(cell) === position) })),
    })),
  }
}

const LIST_START = /^(?:[•●○▪■◦‣–—*-]|\(?\d{1,3}[.)]|\(?[a-zA-Z][.)])\s/

function paragraphs(rows: WordRow[], left: number, right: number): WordTextBlock[] {
  const width = right - left
  const blocks: WordTextBlock[] = []
  const alignOf = (row: WordRow): WordTextBlock['align'] => {
    const before = row.x - left
    const after = right - row.right
    if (before > width * 0.06 && Math.abs(before - after) < width * 0.03) return 'center'
    if (before > width * 0.4 && after < width * 0.015) return 'right'
    return 'left'
  }
  for (const row of rows) {
    const block = blocks.at(-1)
    const previous = block?.rows.at(-1)
    const cells = splitCells(row)
    const align = cells.length > 1 ? 'left' : alignOf(row)
    const pitch = previous ? row.y - previous.y : 0
    const text = rowText(row)
    const word = (row.right - row.x) * (text.split(/\s/)[0].length / Math.max(1, text.length))
    const continues = block && previous && align === 'left' && block.align === 'left' && !block.tabs.length && cells.length === 1 &&
      Math.abs(row.size - previous.size) < previous.size * 0.08 && pitch > 0 && pitch < row.size * 2.1 &&
      (block.rows.length < 2 || Math.abs(pitch - block.pitch) < row.size * 0.25) &&
      !LIST_START.test(text) &&
      // Baris sebelumnya memang penuh: kata berikutnya tidak akan muat di sana.
      previous.right + word + row.size * 0.25 > right - width * 0.02 &&
      (block.rows.length < 2 ? Math.abs(row.x - previous.x) < Math.max(width * 0.12, row.size * 4) : Math.abs(row.x - previous.x) < row.size * 0.5)
    if (continues) {
      block.rows.push(row)
      if (block.rows.length === 2) block.pitch = pitch
      block.bottom = row.y + row.size * 0.25
      continue
    }
    blocks.push({ kind: 'paragraph', rows: [row], align, pitch: row.size * 1.2, top: row.y - row.size, bottom: row.y + row.size * 0.25, tabs: cells.slice(1).map(({ x }) => x) })
  }
  for (const block of blocks) {
    if (block.align !== 'left' || block.rows.length < 3) continue
    const ends = block.rows.slice(0, -1).map((row) => row.right)
    if (Math.max(...ends) - Math.min(...ends) < block.rows[0].size * 0.3) block.align = 'justify'
  }
  return blocks
}

/** Potongan halaman dari atas ke bawah: satu kolom, atau sepasang kolom yang berdampingan. */
export type WordSegment = { columns: { blocks: WordBlock[]; left: number; right: number }[] }

export function wordSegments(runs: WordRun[], rules: Rule[], pageWidth: number): { segments: WordSegment[]; left: number; right: number } {
  const visible = runs.filter(({ text }) => text.trim())
  if (!visible.length) return { segments: [], left: 0, right: pageWidth }
  const { tables, used, usedRules } = ruledTables(rules, visible)
  const left = Math.min(...visible.map(({ x }) => x), ...tables.map(({ x }) => x))
  const right = Math.max(...visible.map((run) => run.right), pageWidth - Math.max(left, 28))
  const free = visible.filter((run) => !used.has(run))
  const flows = free.length ? columnFlows(free, pageWidth) : []
  const segments: WordSegment[] = []
  const pendingTables = [...tables].sort((a, b) => a.top - b.top)

  for (const [flowIndex, { runs: flow, column }] of flows.entries()) {
    const blocks: WordBlock[] = []
    const flowTop = Math.min(...flow.map(({ y }) => y))
    const flowBottom = flowIndex + 1 < flows.length
      ? Math.max(...flow.map(({ y }) => y)) : Infinity
    // Tabel ikut kolom tempatnya berada; tabel sebelum teks pertama ikut bagian teratas.
    const waiting = pendingTables.filter((table) => {
      const center = table.x + table.columns.reduce((sum, value) => sum + value, 0) / 2
      const inColumn = !column || (column === 1 ? center < pageWidth / 2 : center > pageWidth / 2)
      return inColumn && table.top < flowBottom && (flowIndex === 0 || column !== 0 || table.bottom > flowTop || flowIndex === flows.length - 1)
    })
    waiting.forEach((table) => pendingTables.splice(pendingTables.indexOf(table), 1))
    const flowLeft = column ? Math.min(...flow.map(({ x }) => x)) : left
    const flowRight = column ? Math.max(...flow.map((run) => run.right)) : Math.min(right, Math.max(...flow.map((run) => run.right), left + (right - left) * 0.9))
    let pending: WordRow[] = []
    const flushText = () => {
      blocks.push(...paragraphs(pending, flowLeft, flowRight))
      pending = []
    }
    const rows = visualRows(flow)
    for (let index = 0; index < rows.length; index++) {
      while (waiting.length && waiting[0].top < rows[index].y) {
        flushText()
        blocks.push(waiting.shift()!)
      }
      let end = index
      while (end < rows.length && splitCells(rows[end]).length >= 2 && !(waiting.length && waiting[0].top < rows[end].y) &&
        (end === index || rows[end].y - rows[end - 1].y < rows[end].size * 3.2)) end++
      const table = end - index >= 3 ? alignedTable(rows.slice(index, end), flowRight) : null
      if (table) {
        flushText()
        blocks.push(table)
        index = end - 1
      } else pending.push(rows[index])
    }
    flushText()
    blocks.push(...waiting)
    const part = { blocks, left: flowLeft, right: column ? flowRight : right }
    if (column === 2 && segments.length) segments[segments.length - 1].columns.push(part)
    else segments.push({ columns: [part] })
  }
  if (pendingTables.length) {
    if (segments.length) segments[segments.length - 1].columns.at(-1)!.blocks.push(...pendingTables)
    else segments.push({ columns: [{ blocks: pendingTables, left, right }] })
  }
  const blocks = segments.flatMap(({ columns }) => columns.flatMap((part) => part.blocks))

  // Garis lepas (mis. di bawah kop surat) menempel pada paragraf tepat di atasnya.
  for (const rule of rules) {
    if (usedRules.has(rule) || rule.y1 - rule.y0 > 5 || rule.x1 - rule.x0 < (right - left) * 0.6) continue
    const above = blocks.filter((block): block is WordTextBlock => block.kind === 'paragraph' && block.rows[block.rows.length - 1].y < rule.y1)
      .sort((a, b) => b.bottom - a.bottom)[0]
    if (above && rule.y0 - above.bottom < 40) above.ruleBelow = true
  }
  return { segments, left, right }
}
