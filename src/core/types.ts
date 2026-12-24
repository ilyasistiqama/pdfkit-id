import type { SignRect } from './geometry'

export type Signature = {
  id: string
  dataUrl: string
  /** lebar / tinggi */
  aspect: number
  /** kosong = tanda tangan atau paraf */
  kind?: 'stempel'
}

export type MarkColor = 'hitam' | 'biru' | 'merah'
export type SymbolKind = 'centang' | 'silang' | 'titik'

/** Teks atau simbol yang digambar sebagai vektor, bukan gambar. */
export type Mark =
  | {
      kind: 'teks'
      text: string
      color: MarkColor
      bold: boolean
      /** lebar baris terpanjang pada ukuran huruf 1 */
      unit: number
    }
  | { kind: SymbolKind; color: MarkColor }

export type Placement = {
  id: string
  /** kosong bila yang ditempel adalah `mark` */
  signatureId: string
  /** 0-based */
  pageIndex: number
  rect: SignRect
  mark?: Mark
  /** 0..1, dipakai stempel */
  opacity?: number
  /** penempatan dengan grup yang sama digeser dan diubah ukurannya bersama */
  group?: string
}

export type Caption = {
  name: string
  role: string
  date: string
}
