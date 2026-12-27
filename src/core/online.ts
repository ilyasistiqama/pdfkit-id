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

/** Mesin besar (OCR, kunci PDF) diunduh saat pertama dipakai, jadi kegagalannya perlu alasan yang jelas. */
export class EngineError extends Error {}

export const engineError = () =>
  new EngineError(navigator.onLine
    ? t('Komponen alat ini gagal diunduh. Periksa internet Anda, lalu coba lagi.', 'Part of this tool failed to download. Check your internet connection and try again.')
    : t('Alat ini perlu internet saat pertama kali dipakai. Sambungkan internet, lalu coba lagi.', 'This tool needs the internet the first time you use it. Connect, then try again.'))

/** Kegagalan mengunduh mesin dijelaskan apa adanya; galat lain memakai pesan alatnya sendiri. */
export const explain = (error: unknown, message: string) => (error instanceof EngineError ? error.message : message)
