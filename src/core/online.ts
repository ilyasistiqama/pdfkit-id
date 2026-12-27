import { useSyncExternalStore } from 'react'
import { t } from '../i18n'

const subscribe = (listener: () => void) => {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true)

const reason = (error: unknown) => (error instanceof Error ? `${error.name} ${error.message}` : String(error ?? ''))

/** Berkas program gagal dimuat: sedang luring, atau situs sudah diperbarui dan berkas lama sudah dihapus. */
export const isLoadFailure = (error: unknown) =>
  /dynamically imported module|importing a module script|error loading dynamically|unable to preload/i.test(reason(error))

/** Mesin besar (OCR, kunci PDF) diunduh saat pertama dipakai, jadi kegagalannya perlu alasan yang jelas. */
export class EngineError extends Error {}

/** `cause` membedakan unduhan yang gagal dari perangkat yang tidak sanggup menjalankan mesinnya. */
export function engineError(cause?: unknown) {
  const text = reason(cause)
  const incapable = !/fetch|network|importscripts/i.test(text) && /memory|webassembly|wasm|compileerror/i.test(text)
  const message = !navigator.onLine
    ? t('Alat ini perlu internet saat pertama kali dipakai. Sambungkan internet, lalu coba lagi.', 'This tool needs the internet the first time you use it. Connect, then try again.')
    : incapable
      ? t('Browser ini belum sanggup menjalankan alatnya. Tutup tab lain, atau coba browser versi terbaru.', 'This browser could not run the tool. Close other tabs, or try an up-to-date browser.')
      : t('Komponen alat ini gagal diunduh. Periksa internet Anda, lalu coba lagi.', 'Part of this tool failed to download. Check your internet connection and try again.')
  return new EngineError(message, { cause })
}

/** Kegagalan memuat mesin dijelaskan apa adanya; galat lain memakai pesan alatnya sendiri. */
export const explain = (error: unknown, message: string) =>
  error instanceof EngineError ? error.message : isLoadFailure(error) ? engineError(error).message : message
