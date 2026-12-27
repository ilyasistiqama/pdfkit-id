import { t } from '../i18n'
import { trackDownload } from '../site/analytics'
import { rememberResult } from './lastResult'

export type OutputFile = { name: string; blob: Blob }

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Unduh satu berkas hasil dan sediakan untuk tombol Bagikan. */
export function downloadBlob(blob: Blob, name: string) {
  saveBlob(blob, name)
  rememberResult({ blob, name })
}

const asFile = (blob: Blob, name: string) => new File([blob], name, { type: blob.type })

/** Lembar berbagi bawaan perangkat; browser menentukan sendiri jenis berkas yang boleh dikirim. */
export function canShareFile(blob: Blob, name: string) {
  try {
    return typeof navigator.share === 'function' && navigator.canShare?.({ files: [asFile(blob, name)] }) === true
  } catch {
    return false
  }
}

/** `false` bila pengguna menutup lembar berbagi. */
export async function shareFile(blob: Blob, name: string) {
  try {
    await navigator.share({ files: [asFile(blob, name)] })
    return true
  } catch (error) {
    if ((error as { name?: string } | null)?.name === 'AbortError') return false
    throw error
  }
}

/**
 * Unduh banyak berkas sebagai satu ZIP. Browser memblokir beberapa unduhan
 * otomatis dalam satu klik, jadi ZIP adalah cara yang paling andal.
 */
export async function downloadAll(files: OutputFile[], kind: string, zipName = t('hasil.zip', 'result.zip')) {
  if (files.length === 1) {
    downloadBlob(files[0].blob, files[0].name)
  } else {
    const { zipFiles } = await import('./zip')
    downloadBlob(await zipFiles(files), zipName)
  }
  trackDownload(kind)
}

export const pdfBlob = (bytes: Uint8Array) =>
  new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })

export const bytesToBlob = (bytes: Uint8Array, type: string) =>
  new Blob([new Uint8Array(bytes)], { type })

export const formatBytes = (size: number) => {
  if (!Number.isFinite(size) || size <= 0) return '0 KB'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

/** data:image/png;base64,... → Blob, tanpa fetch agar tetap jalan di semua browser. */
export function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',')
  const type = /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? 'application/octet-stream'
  const binary = atob(dataUrl.slice(comma + 1))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type })
}

/** Unduh tanda tangan tersimpan sebagai PNG transparan, siap diimpor ulang. */
export function downloadSignaturePng(dataUrl: string, number: number) {
  saveBlob(dataUrlToBlob(dataUrl), `${t('tanda-tangan', 'signature')}-${number}.png`)
  trackDownload('export-signature')
}
