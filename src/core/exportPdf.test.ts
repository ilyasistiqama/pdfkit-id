import { describe, expect, it } from 'vitest'
import { PDFDict, PDFDocument, PDFHexString, PDFName, PDFRawStream, decodePDFRawStream, degrees } from 'pdf-lib'
import { batchSignPdf } from './batchSignPdf'
import { signPdf } from './exportPdf'
import { hasDigitalSignature } from './pdfSignatures'

const PNG_1X1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

describe('signPdf', () => {
  it('posisi dihitung dari CropBox (area yang tampil), bukan MediaBox', async () => {
    const source = await PDFDocument.create()
    const page = source.addPage([612, 792])
    page.setCropBox(100, 100, 200, 300)
    const bytes = await source.save()

    const output = await signPdf(
      bytes,
      [{ id: 'p', signatureId: 's', pageIndex: 0, rect: { x: 0, y: 0, w: 0.5, tilt: 0 } }],
      [{ id: 's', dataUrl: PNG_1X1, aspect: 2 }],
    )

    // Tanda tangan di pojok kiri-atas area tampil: lebar 100, tinggi 50 →
    // kiri-bawah gambar di (100, 100 + 300 - 50) = (100, 350).
    const doc = await PDFDocument.load(output)
    const contents = doc.getPages()[0].node.lookup(PDFName.of('Contents'))
    const streams = 'asArray' in (contents as object) ? (contents as never as { asArray(): unknown[] }).asArray() : [contents]
    const text = streams
      .map((ref) => doc.context.lookup(ref as never) as PDFRawStream)
      .map((stream) => new TextDecoder('latin1').decode(decodePDFRawStream(stream).decode()))
      .join('\n')
    expect(text).toMatch(/1 0 0 1 100 350 cm/)
  })
})

describe('batchSignPdf', () => {
  it('menempatkan paraf di semua halaman dan gambar utama hanya pada halaman terakhir', async () => {
    const source = await PDFDocument.create()
    source.addPage([612, 792])
    source.addPage([612, 792]).setRotation(degrees(90))
    const { bytes, primaryPage } = await batchSignPdf(await source.save(), 'Uji', {
      pageMode: 'last', position: 'kanan-bawah', width: 26,
      caption: { name: '', role: '', date: '' }, initials: true, initialsPosition: 'kiri-bawah', initialsWidth: 12,
    }, { id: 'main', dataUrl: PNG_1X1, aspect: 2 }, { id: 'initials', dataUrl: PNG_1X1, aspect: 2 })

    const doc = await PDFDocument.load(bytes)
    expect(primaryPage).toBe(2)
    expect(doc.getPages().map((page) => page.node.Resources()?.lookupMaybe(PDFName.of('XObject'), PDFDict)?.keys().length))
      .toEqual([1, 2])
    expect(doc.getPage(1).getRotation().angle).toBe(90)
  })
})

describe('hasDigitalSignature', () => {
  it('membedakan kolom tanda tangan kosong dari kolom yang memiliki data tanda tangan', async () => {
    const doc = await PDFDocument.create()
    doc.addPage()
    const field = doc.context.obj({ FT: 'Sig' })
    doc.getForm().acroForm.addField(doc.context.register(field))
    const save = () => doc.save({ updateFieldAppearances: false })
    expect(await hasDigitalSignature(await save())).toBe(false)

    field.set(PDFName.of('V'), doc.context.obj({ ByteRange: [0, 12, 24, 36], Contents: PDFHexString.of('CAFE') }))
    expect(await hasDigitalSignature(await save())).toBe(true)
  })
})

describe('teks, simbol, dan stempel bebas', () => {
  it('menulis teks asli yang bisa dicari di posisi yang terlihat, juga pada halaman berputar', async () => {
    const source = await PDFDocument.create()
    for (const angle of [0, 90, 180, 270]) source.addPage([600, 800]).setRotation(degrees(angle))
    const mark = { kind: 'teks' as const, text: 'Budi Santoso\n24 Desember 2026', color: 'biru' as const, bold: false, unit: 8 }
    const output = await signPdf(await source.save(), [0, 1, 2, 3].map((pageIndex) => ({
      id: `t${pageIndex}`, signatureId: '', pageIndex, rect: { x: 0.25, y: 0.5, w: 0.3, tilt: 0 }, mark,
    })), [])

    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const task = getDocument({ data: output.slice(), verbosity: 0 })
    const doc = await task.promise
    for (let number = 1; number <= 4; number++) {
      const page = await doc.getPage(number)
      const viewport = page.getViewport({ scale: 1 })
      const items = (await page.getTextContent()).items.filter((item) => 'str' in item && item.str.trim())
      expect(items.map((item) => 'str' in item && item.str)).toEqual(['Budi Santoso', '24 Desember 2026'])
      const [first, second] = items.map((item) => viewport.convertToViewportPoint(...(('transform' in item ? item.transform : []).slice(4) as [number, number])))
      const width = 0.3 * viewport.width
      expect(first[0]).toBeCloseTo(0.25 * viewport.width, 1)
      expect(first[1]).toBeCloseTo(0.5 * viewport.height + (width / 8) * 0.95, 1)
      expect(second[1] - first[1]).toBeCloseTo((width / 8) * 1.25, 1)
    }
    await task.destroy()
  })

  it('menggambar centang sebagai vektor dan stempel dengan transparansi', async () => {
    const source = await PDFDocument.create()
    source.addPage([600, 800])
    const output = await signPdf(await source.save(), [
      { id: 'c', signatureId: '', pageIndex: 0, rect: { x: 0.1, y: 0.1, w: 0.05, tilt: 0 }, mark: { kind: 'centang', color: 'hitam' } },
      { id: 's', signatureId: 'cap', pageIndex: 0, rect: { x: 0.5, y: 0.5, w: 0.2, tilt: 0 }, opacity: 0.6 },
    ], [{ id: 'cap', dataUrl: PNG_1X1, aspect: 1, kind: 'stempel' }])
    const resources = (await PDFDocument.load(output)).getPage(0).node.Resources()!
    const states = resources.lookup(PDFName.of('ExtGState'), PDFDict)
    const state = states.lookup(states.keys()[0], PDFDict)
    expect(state.get(PDFName.of('ca'))?.toString()).toBe('0.6')
    expect(state.get(PDFName.of('BM'))?.toString()).toBe('/Multiply')
    expect(resources.lookup(PDFName.of('XObject'), PDFDict).keys()).toHaveLength(1)
  })
})
