import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { degrees, PDFDocument, PDFName, PDFString, StandardFonts } from 'pdf-lib'

vi.mock('@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url', () => ({
  default: path.resolve('node_modules/@neslinesli93/qpdf-wasm/dist/qpdf.wasm'),
}))

import { commonMargins, contentMargins, cropBoxFor, cropPdf } from './cropPdf'
import { countFlattenable, flattenPdf } from './flattenPdf'
import { addPageNumbers, numberLabel, type PageNumberOptions } from './pageNumbers'
import { lockPdf, lockState, unlockPdf } from './pdfLock'

const open = { allowPrint: true, allowCopy: true, allowEdit: true }

async function simplePdf(pages = 1) {
  const doc = await PDFDocument.create()
  for (let index = 0; index < pages; index++) doc.addPage([400, 600]).drawText(`Halaman asli ${index + 1}`, { x: 40, y: 300 })
  return doc.save()
}

async function readItems(bytes: Uint8Array, password?: string) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = getDocument({ data: bytes.slice(), password, verbosity: 0 })
  const doc = await task.promise
  const pages = []
  for (let number = 1; number <= doc.numPages; number++) {
    const page = await doc.getPage(number)
    const viewport = page.getViewport({ scale: 1 })
    const { items } = await page.getTextContent()
    pages.push(items.flatMap((item) => {
      if (!('str' in item) || !item.str.trim()) return []
      const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5])
      return [{ text: item.str, x, y, width: viewport.width, height: viewport.height }]
    }))
  }
  await task.destroy()
  return pages
}

// Perhitungan berat; server build lebih lambat daripada laptop.
vi.setConfig({ testTimeout: 30_000 })

describe('kunci dan buka kunci PDF', () => {
  it('mengunci dengan kata sandi lalu membukanya kembali', async () => {
    const locked = await lockPdf(await simplePdf(), { password: 'Kopi susu é 123', ...open })
    expect(await lockState(locked)).toBe('terkunci')
    await expect(readItems(locked)).rejects.toThrow(/password/i)
    expect((await readItems(locked, 'Kopi susu é 123'))[0][0].text).toBe('Halaman asli 1')
    await expect(unlockPdf(locked, 'salah')).rejects.toThrow(/Kata sandi salah/)
    const unlocked = await unlockPdf(locked, 'Kopi susu é 123')
    expect(await lockState(unlocked)).toBe('terbuka')
    expect((await PDFDocument.load(unlocked)).getPageCount()).toBe(1)
  })

  it('menerima kata sandi yang mirip argumen perintah', async () => {
    for (const password of ['--decrypt', '@berkas', '-- ', '=']) {
      const locked = await lockPdf(await simplePdf(), { password, ...open, allowCopy: false })
      expect(await lockState(await unlockPdf(locked, password))).toBe('terbuka')
    }
  })

  it('tidak mengunci ganda dan menolak berkas yang tidak terkunci atau rusak', async () => {
    const plain = await simplePdf()
    const locked = await lockPdf(plain, { password: 'a', ...open })
    await expect(lockPdf(locked, { password: 'b', ...open })).rejects.toThrow(/sudah terkunci/)
    await expect(unlockPdf(plain, 'a')).rejects.toThrow(/tidak memakai kata sandi/)
    await expect(unlockPdf(new TextEncoder().encode('bukan pdf'), 'a')).rejects.toThrow()
    await expect(lockPdf(new TextEncoder().encode('bukan pdf'), { password: 'a', ...open })).rejects.toThrow()
  })

  it('meminta kata sandi pemilik untuk PDF yang hanya dibatasi', async () => {
    const { INPUT, OUTPUT, runQpdf } = await import('./qpdf')
    const bytes = await runQpdf(await simplePdf(), [INPUT, OUTPUT, '--encrypt', '--user-password=', '--owner-password=pemilik', '--bits=256', '--modify=none', '--'])
    expect(await lockState(bytes!)).toBe('dibatasi')
    await expect(unlockPdf(bytes!, '')).rejects.toThrow(/dibatasi pemiliknya/)
    await expect(unlockPdf(bytes!, 'tebakan')).rejects.toThrow(/dibatasi pemiliknya/)
    expect(await lockState(await unlockPdf(bytes!, 'pemilik'))).toBe('terbuka')
  })
})

describe('ratakan PDF', () => {
  it('menyatukan isian formulir dan mempertahankan tautan', async () => {
    const doc = await PDFDocument.create()
    const page = doc.addPage([400, 600])
    const field = doc.getForm().createTextField('nama')
    field.addToPage(page, { x: 40, y: 400, width: 200, height: 24 })
    field.setText('Budi Santoso')
    const box = doc.getForm().createCheckBox('setuju')
    box.addToPage(page, { x: 40, y: 350, width: 16, height: 16 })
    box.check()
    page.node.addAnnot(doc.context.register(doc.context.obj({
      Type: 'Annot', Subtype: 'Link', Rect: [10, 10, 90, 30], A: { S: 'URI', URI: PDFString.of('https://contoh.id/') },
    })))
    const bytes = await doc.save()
    expect(await countFlattenable(bytes)).toEqual({ fields: 2, notes: 0 })

    const flat = await flattenPdf(bytes)
    expect(await countFlattenable(flat)).toEqual({ fields: 0, notes: 0 })
    const annots = (await PDFDocument.load(flat)).getPage(0).node.Annots()
    expect(annots?.size()).toBe(1)
    expect((await readItems(flat))[0].map(({ text }) => text).join(' ')).toContain('Budi Santoso')
  })
})

describe('nomor halaman', () => {
  const options: PageNumberOptions = { position: 'bawah-tengah', format: 'lengkap', start: 1, firstPage: 1, size: 11, margin: 28, color: 'hitam' }

  it('menyusun label sesuai format', () => {
    expect(numberLabel('angka', 3, 9)).toBe('3')
    expect(numberLabel('dari', 3, 9)).toBe('3 / 9')
    expect(numberLabel('lengkap', 3, 9)).toBe('Halaman 3 dari 9')
  })

  it('melewati sampul dan menghitung nomor terakhir yang benar', async () => {
    const pages = await readItems(await addPageNumbers(await simplePdf(4), { ...options, firstPage: 2 }))
    expect(pages.map((items) => items.map(({ text }) => text).filter((text) => /dari/.test(text)).join())).toEqual([
      '', 'Halaman 1 dari 3', 'Halaman 2 dari 3', 'Halaman 3 dari 3',
    ])
  })

  it('tetap di posisi yang terlihat pada halaman berputar dan ber-CropBox', async () => {
    const doc = await PDFDocument.create()
    for (const angle of [0, 90, 180, 270]) {
      const page = doc.addPage([600, 800])
      page.setCropBox(50, 70, 400, 500)
      page.setRotation(degrees(angle))
    }
    const pages = await readItems(await addPageNumbers(await doc.save(), { ...options, position: 'bawah-kanan', format: 'angka' }))
    const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica)
    for (const [index, [item]] of pages.entries()) {
      const right = item.x + font.widthOfTextAtSize(String(index + 1), 11)
      expect(right).toBeCloseTo(item.width - 28, 0)
      expect(item.y).toBeCloseTo(item.height - 28, 0)
    }
  })

  it('menolak halaman awal di luar jangkauan', async () => {
    await expect(addPageNumbers(await simplePdf(2), { ...options, firstPage: 3 })).rejects.toThrow(/antara 1 dan 2/)
  })
})

describe('potong margin', () => {
  it('memetakan sisi yang terlihat ke halaman yang diputar', () => {
    const area = { x: 10, y: 20, width: 400, height: 600 }
    const margins = { top: 0.1, right: 0, bottom: 0, left: 0 }
    expect(cropBoxFor(area, 0, margins)).toEqual({ x: 10, y: 20, width: 400, height: 540 })
    // Halaman diputar 90° searah jarum jam: sisi atas yang terlihat adalah sisi kiri halaman asli.
    expect(cropBoxFor(area, 90, margins)).toEqual({ x: 50, y: 20, width: 360, height: 600 })
    expect(cropBoxFor(area, 180, margins)).toEqual({ x: 10, y: 80, width: 400, height: 540 })
    expect(cropBoxFor(area, 270, margins)).toEqual({ x: 10, y: 20, width: 360, height: 600 })
  })

  it('hanya mengubah halaman yang dipilih dan menolak sisa yang terlalu kecil', async () => {
    const bytes = await simplePdf(2)
    const cropped = await PDFDocument.load(await cropPdf(bytes, new Map([[1, { top: 0.1, right: 0.25, bottom: 0.1, left: 0.25 }]])))
    expect(cropped.getPage(0).getCropBox()).toMatchObject({ width: 400, height: 600 })
    const box = cropped.getPage(1).getCropBox()
    expect([box.x, box.y, box.width, box.height].map(Math.round)).toEqual([100, 60, 200, 480])
    expect(cropped.getPage(1).node.get(PDFName.of('MediaBox'))).toBeDefined()
    await expect(cropPdf(bytes, new Map([[0, { top: 0.6, right: 0, bottom: 0.5, left: 0 }]]))).rejects.toThrow(/terlalu kecil/)
  })

  it('mendeteksi batas isi dan mengabaikan bintik tunggal', () => {
    const width = 100
    const height = 200
    const data = new Uint8ClampedArray(width * height * 4).fill(250)
    const ink = (x: number, y: number) => data.set([10, 10, 10, 255], (y * width + x) * 4)
    for (let y = 40; y < 160; y++) for (let x = 20; x < 90; x++) ink(x, y)
    ink(3, 5)
    const margins = contentMargins({ data, width, height }, 0)!
    expect(margins.left).toBeCloseTo(0.2)
    expect(margins.right).toBeCloseTo(0.1)
    expect(margins.top).toBeCloseTo(0.2)
    expect(margins.bottom).toBeCloseTo(0.2)
    expect(contentMargins({ data: new Uint8ClampedArray(400).fill(255), width: 10, height: 10 })).toBeNull()
    expect(commonMargins([margins, { top: 0.3, right: 0, bottom: 0.1, left: 0.25 }])).toEqual({ top: 0.2, right: 0, bottom: 0.1, left: 0.2 })
  })
})
