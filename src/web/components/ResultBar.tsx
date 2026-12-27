import { useEffect, useState, useSyncExternalStore } from 'react'
import { Download, Share2, X } from 'lucide-react'
import { t } from '../../i18n'
import { canShareFile, downloadBlob, formatBytes, shareFile } from '../../core/download'
import { onResultChange, readResult, rememberResult } from '../../core/lastResult'
import { cx } from '../ui'

/** Muncul setelah unduhan: kirim hasil lewat WhatsApp, email, dan lainnya, atau unduh lagi. */
export function ResultBar({ className }: { className?: string }) {
  const result = useSyncExternalStore(onResultChange, readResult, () => null)
  const [error, setError] = useState('')
  useEffect(() => () => rememberResult(null), [])
  useEffect(() => setError(''), [result])
  if (!result) return null
  const { blob, name } = result
  const shareable = canShareFile(blob, name)

  return (
    <section aria-label={t('Hasil terakhir', 'Latest result')} className={cx('z-30 animate-enter rounded-2xl bg-surface p-4 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)] ring-1 ring-ok/40', className)}>
      <div className="flex items-start gap-3">
        <svg viewBox="0 0 24 24" className="animate-tick mt-0.5 size-6 shrink-0" aria-hidden>
          <circle cx="12" cy="12" r="11" className="fill-ok" />
          <path d="M7 12.5l3.4 3.4L17 9" pathLength={1} className="fill-none stroke-surface" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{t('Selesai, sudah diunduh', 'Done, your file is downloaded')}</p>
          <p className="truncate text-sm text-muted">{name} · {formatBytes(blob.size)}</p>
        </div>
        <button type="button" aria-label={t('Tutup hasil', 'Close result')} onClick={() => rememberResult(null)}
          className="-mt-1.5 -mr-1.5 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken">
          <X className="size-5" />
        </button>
      </div>
      <div className="mt-3 flex gap-2">
        {shareable && (
          <button type="button" className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-ink px-4 font-medium text-on-ink"
            onClick={() => {
              setError('')
              shareFile(blob, name).catch(() => setError(t('Berkas belum bisa dibagikan. Kirim dari folder Unduhan.', 'This file could not be shared. Send it from your Downloads folder.')))
            }}>
            <Share2 className="size-5" strokeWidth={1.8} />{t(' Bagikan', ' Share')}
          </button>
        )}
        <button type="button" onClick={() => downloadBlob(blob, name)}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-medium text-ink-soft ring-1 ring-line hover:bg-sunken">
          <Download className="size-5" strokeWidth={1.8} />{t(' Unduh lagi', ' Download again')}
        </button>
      </div>
      {error && <p role="status" className="mt-2 text-sm text-loss">{error}</p>}
    </section>
  )
}
