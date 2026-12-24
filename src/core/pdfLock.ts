import { INPUT, OUTPUT, runQpdf } from './qpdf'

export type LockOptions = {
  password: string
  allowPrint: boolean
  allowCopy: boolean
  allowEdit: boolean
}

export type LockState =
  /** tidak dienkripsi */
  | 'terbuka'
  /** perlu kata sandi untuk dibuka */
  | 'terkunci'
  /** bisa dibuka siapa saja, tetapi pemiliknya membatasi penyuntingan */
  | 'dibatasi'

export class PdfLockError extends Error {
  readonly reason: 'sudah-terkunci' | 'tidak-terkunci' | 'sandi-salah' | 'rusak'
  constructor(reason: PdfLockError['reason'], message: string) {
    super(message)
    this.reason = reason
  }
}

const damaged = () => new PdfLockError('rusak', 'PDF tidak bisa dibaca. Berkas mungkin rusak atau bukan PDF.')

type Encryption = { encrypted: boolean; ownerpasswordmatched: boolean }

/** Informasi enkripsi, atau `null` bila kata sandinya belum tepat atau berkas rusak. */
async function inspect(bytes: Uint8Array, password = ''): Promise<Encryption | null> {
  const report = await runQpdf(bytes, [`--password=${password}`, '--json', '--json-key=encrypt', INPUT, OUTPUT])
  return report && (JSON.parse(new TextDecoder().decode(report)) as { encrypt: Encryption }).encrypt
}

/** Kamus trailer tidak pernah dienkripsi, jadi penandanya bisa dicari langsung. */
function mentionsEncryption(bytes: Uint8Array) {
  const mark = [47, 69, 110, 99, 114, 121, 112, 116] // "/Encrypt"
  for (let at = bytes.indexOf(47); at >= 0; at = bytes.indexOf(47, at + 1)) {
    if (mark.every((code, offset) => bytes[at + offset] === code)) return true
  }
  return false
}

export async function lockState(bytes: Uint8Array): Promise<LockState> {
  const info = await inspect(bytes)
  if (info) return info.encrypted ? 'dibatasi' : 'terbuka'
  if (mentionsEncryption(bytes)) return 'terkunci'
  throw damaged()
}

const randomPassword = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, '0')).join('')

/** Kunci dengan AES-256. Kata sandi pemilik dibuat acak hanya bila ada izin yang dibatasi. */
export async function lockPdf(bytes: Uint8Array, options: LockOptions): Promise<Uint8Array> {
  if (!options.password) throw new Error('Isi kata sandi dulu.')
  if (await lockState(bytes) !== 'terbuka') {
    throw new PdfLockError('sudah-terkunci', 'PDF ini sudah terkunci atau dibatasi. Buka kuncinya dulu, lalu pasang kata sandi baru.')
  }
  const restricted = !options.allowPrint || !options.allowCopy || !options.allowEdit
  const result = await runQpdf(bytes, [
    INPUT, OUTPUT, '--encrypt',
    `--user-password=${options.password}`,
    `--owner-password=${restricted ? randomPassword() : options.password}`,
    '--bits=256',
    `--print=${options.allowPrint ? 'full' : 'none'}`,
    `--extract=${options.allowCopy ? 'y' : 'n'}`,
    `--modify=${options.allowEdit ? 'all' : 'none'}`,
    '--',
  ])
  if (!result) throw damaged()
  return result
}

/**
 * Buat salinan tanpa kata sandi. PDF yang hanya "dibatasi" pemiliknya meminta
 * kata sandi pemilik: pembatasan itu tidak dilewati diam-diam.
 */
export async function unlockPdf(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const state = await lockState(bytes)
  if (state === 'terbuka') throw new PdfLockError('tidak-terkunci', 'PDF ini tidak memakai kata sandi.')
  if (state === 'dibatasi') {
    if (!password || !(await inspect(bytes, password))?.ownerpasswordmatched) {
      throw new PdfLockError('sandi-salah', 'PDF ini dibatasi pemiliknya. Masukkan kata sandi pemilik untuk melepas batasannya.')
    }
  }
  const result = await runQpdf(bytes, [`--password=${password}`, '--decrypt', INPUT, OUTPUT])
  if (!result) {
    throw new PdfLockError('sandi-salah', 'Kata sandi salah. Periksa huruf besar, huruf kecil, dan angkanya.')
  }
  return result
}
