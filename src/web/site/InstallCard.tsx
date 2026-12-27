import { Download, Share, SquarePlus } from 'lucide-react'
import { t } from '../../i18n'
import { installApp, useInstallState } from '../install'
import { btnPrimary } from '../ui'

/** Ajakan memasang PWA. Tidak tampil bila sudah terpasang atau browser tidak mendukung. */
export function InstallCard() {
  const state = useInstallState()
  if (state === 'none') return null
  return (
    <section aria-labelledby="install-title" className="mx-auto w-full max-w-6xl px-5 pt-14">
      <div className="flex flex-col gap-5 rounded-3xl bg-gold-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-xl">
          <h2 id="install-title" className="font-serif text-2xl tracking-tight">{t('Pasang UrusPDF di perangkat ini', 'Install UrusPDF on this device')}</h2>
          {state === 'ready' ? (
            <p className="mt-1.5 leading-relaxed text-ink-soft">
              {t('Ikonnya muncul di layar utama seperti aplikasi lain, dan sebagian besar alat tetap bisa dipakai tanpa internet.', 'Its icon appears on your home screen like any other app, and most tools keep working without internet.')}
            </p>
          ) : (
            <ol className="mt-2 space-y-2 leading-relaxed text-ink-soft">
              <li className="flex items-center gap-2.5"><Share className="size-5 shrink-0 text-gold" aria-hidden />{t(' 1. Tekan tombol Bagikan di browser.', ' 1. Tap the Share button in your browser.')}</li>
              <li className="flex items-center gap-2.5"><SquarePlus className="size-5 shrink-0 text-gold" aria-hidden />{t(' 2. Pilih “Tambah ke Layar Utama”.', ' 2. Choose “Add to Home Screen”.')}</li>
            </ol>
          )}
        </div>
        {state === 'ready' && (
          <button type="button" onClick={() => void installApp()} className={btnPrimary}>
            <Download className="size-5" strokeWidth={1.8} />{t(' Pasang aplikasi', ' Install app')}
          </button>
        )}
      </div>
    </section>
  )
}

/** Versi ringkas untuk kepala halaman. */
export function InstallButton() {
  if (useInstallState() !== 'ready') return null
  return (
    <button type="button" onClick={() => void installApp()}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-gold-soft px-4 text-sm font-medium text-gold transition hover:bg-gold/20">
      <Download className="size-4" strokeWidth={2} />{t(' Pasang', ' Install')}
    </button>
  )
}
