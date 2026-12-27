import { WifiOff } from 'lucide-react'
import { useOnline } from '../../core/online'
import { t } from '../../i18n'

/** Pemberitahuan singkat di bawah kepala halaman saat koneksi terputus. */
export function OfflineNotice() {
  if (useOnline()) return null
  return (
    <p role="status" className="border-b border-line bg-gold-soft px-5 py-2.5 text-center text-sm text-ink-soft">
      <WifiOff className="mr-2 inline size-4 text-gold" aria-hidden />
      {t('Tidak ada internet. Alat yang sudah tersimpan tetap bisa dipakai.', 'You are offline. Saved tools still work.')}
    </p>
  )
}
