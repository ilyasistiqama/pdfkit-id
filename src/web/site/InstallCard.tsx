import { Download, Share, SquarePlus } from 'lucide-react'
import { installApp, useInstallState } from '../install'
import { btnPrimary } from '../ui'

/** Ajakan memasang PWA. Tidak tampil bila sudah terpasang atau browser tidak mendukung. */
export function InstallCard() {
  const state = useInstallState()
  if (state === 'tidak') return null
  return (
    <section aria-labelledby="pasang-judul" className="mx-auto w-full max-w-6xl px-5 pt-14">
      <div className="flex flex-col gap-5 rounded-3xl bg-gold-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-xl">
          <h2 id="pasang-judul" className="font-serif text-2xl tracking-tight">Pasang UrusPDF di perangkat ini</h2>
          {state === 'siap' ? (
            <p className="mt-1.5 leading-relaxed text-ink-soft">
              Ikonnya muncul di layar utama seperti aplikasi lain, dan sebagian besar alat tetap bisa dipakai tanpa internet.
            </p>
          ) : (
            <ol className="mt-2 space-y-2 leading-relaxed text-ink-soft">
              <li className="flex items-center gap-2.5"><Share className="size-5 shrink-0 text-gold" aria-hidden /> 1. Tekan tombol Bagikan di browser.</li>
              <li className="flex items-center gap-2.5"><SquarePlus className="size-5 shrink-0 text-gold" aria-hidden /> 2. Pilih “Tambah ke Layar Utama”.</li>
            </ol>
          )}
        </div>
        {state === 'siap' && (
          <button type="button" onClick={() => void installApp()} className={btnPrimary}>
            <Download className="size-5" strokeWidth={1.8} /> Pasang aplikasi
          </button>
        )}
      </div>
    </section>
  )
}

/** Versi ringkas untuk kepala halaman. */
export function InstallButton() {
  if (useInstallState() !== 'siap') return null
  return (
    <button type="button" onClick={() => void installApp()}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-gold-soft px-4 text-sm font-medium text-gold transition hover:bg-gold/20">
      <Download className="size-4" strokeWidth={2} /> Pasang
    </button>
  )
}
