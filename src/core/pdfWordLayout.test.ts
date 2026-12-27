import { describe, expect, it } from 'vitest'
import { rowText } from './pdfText'
import { ruledTables, wordSegments, type Rule, type WordRun, type WordTextBlock } from './pdfWordLayout'

const run = (text: string, x: number, y: number, right = x + text.length * 5): WordRun => ({ text, x, right, y, size: 10, font: 'f' })
const texts = (block: WordTextBlock) => block.rows.map(rowText).join(' ')
const line = (x0: number, x1: number, y0: number, y1: number): Rule => ({ x0, x1, y0, y1 })

describe('tata letak PDF ke Word', () => {
  it('menyatukan baris penuh menjadi paragraf dan memisahkan paragraf berikutnya', () => {
    const { segments } = wordSegments([
      run('baris pertama yang penuh sampai tepi', 50, 100, 545), run('baris kedua yang juga penuh sampai tepi', 50, 114, 545), run('lalu selesai.', 50, 128),
      run('Paragraf baru dimulai di sini', 50, 150, 545),
    ], [], 595)
    const blocks = segments[0].columns[0].blocks as WordTextBlock[]
    expect(blocks.map((block) => block.rows.length)).toEqual([3, 1])
    expect(texts(blocks[0])).toMatch(/tepi lalu selesai\.$/)
    expect(blocks[0].align).toBe('justify')
  })

  it('memisahkan butir daftar walau barisnya penuh', () => {
    const { segments } = wordSegments([run('1. butir satu penuh', 50, 100, 545), run('2. butir dua penuh', 50, 114, 545)], [], 595)
    expect(segments[0].columns[0].blocks).toHaveLength(2)
  })

  it('membaca tabel bergaris termasuk sel gabungan', () => {
    const rules = [line(50, 350, 100, 100.5), line(50, 350, 120, 120.5), line(50, 350, 140, 140.5),
      line(50, 50.5, 100, 140), line(150, 150.5, 120, 140), line(350, 350.5, 100, 140)]
    const { tables } = ruledTables(rules, [run('Judul', 180, 113), run('Kiri', 60, 133), run('Kanan', 160, 133)])
    expect(tables).toHaveLength(1)
    expect(tables[0].rows.map(({ cells }) => cells.map(({ span }) => span))).toEqual([[2], [1, 1]])
    expect(tables[0].rows[1].cells.map((cell) => rowText(cell.rows[0]))).toEqual(['Kiri', 'Kanan'])
  })

  it('memisahkan dua kolom dan menjaga judul serta penutup di luarnya', () => {
    const rows = Array.from({ length: 8 }, (_, index) => [run('kolom kiri', 50, 100 + index * 14, 285), run('kolom kanan', 310, 100 + index * 14, 545)]).flat()
    const { segments } = wordSegments([run('Judul selebar halaman', 50, 70, 545), ...rows, run('Penutup selebar halaman', 50, 240, 545)], [], 595)
    expect(segments.map(({ columns }) => columns.length)).toEqual([1, 2, 1])
    expect(texts(segments[1].columns[1].blocks[0] as WordTextBlock)).toContain('kolom kanan')
  })

  it('tabel tanpa garis dikenali, pasangan label dan isi tidak', () => {
    const table = [['No', 'Nama', 'Nilai'], ['1', 'Ani', '90'], ['2', 'Budi', '85']].flatMap((cells, row) => cells.map((cell, column) => run(cell, 50 + column * 150, 100 + row * 16)))
    expect(wordSegments(table, [], 595).segments[0].columns[0].blocks[0].kind).toBe('table')
    const pairs = ['Nama', 'Alamat', 'Kota'].flatMap((label, row) => [run(label, 50, 100 + row * 16), run('isi', 200, 100 + row * 16)])
    expect(wordSegments(pairs, [], 595).segments[0].columns[0].blocks.every(({ kind }) => kind === 'paragraph')).toBe(true)
  })
})
