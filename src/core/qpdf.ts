import createModule from '@neslinesli93/qpdf-wasm'
import { engineError } from './online'
import wasmUrl from '@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url'

type QpdfModule = {
  callMain: (args: string[]) => number
  FS: { writeFile: (path: string, data: Uint8Array) => void; readFile: (path: string) => Uint8Array }
}
type Factory = (options: Record<string, unknown>) => Promise<QpdfModule>

export const INPUT = '/input.pdf'
export const OUTPUT = '/output.pdf'

/**
 * Jalankan qpdf (WebAssembly) sekali di memori browser. Modul selalu dibuat
 * baru, jadi berkas dan kata sandi dari proses sebelumnya tidak tertinggal.
 * Hasil `null` berarti berkas gagal dibuka atau diproses.
 */
export async function runQpdf(bytes: Uint8Array, args: string[]): Promise<Uint8Array | null> {
  const qpdf = await (createModule as unknown as Factory)({ locateFile: () => wasmUrl, noInitialRun: true }).catch((error: unknown) => { throw engineError(error) })
  qpdf.FS.writeFile(INPUT, bytes)
  const code = qpdf.callMain(args)
  // Kode 3 berarti selesai dengan peringatan; hasilnya tetap bisa dipakai.
  if (code !== 0 && code !== 3) return null
  return qpdf.FS.readFile(OUTPUT)
}
