import { useEffect, useState, useSyncExternalStore } from 'react'
import { Download, Share2, X } from 'lucide-react'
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

  return (
    <section aria-label="Hasil terakhir" className={cx('z-30 rounded-2xl bg-surface p-3 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.5)] ring-1 ring-line', className)}>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{name}</p>
          <p className="text-xs text-muted">Hasil terakhir · {formatBytes(blob.size)}</p>
        </div>
        {canShareFile(blob, name) && (
          <button type="button" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-3.5 text-sm font-medium text-on-ink"
            onClick={() => {
              setError('')
              shareFile(blob, name).catch(() => setError('Berkas belum bisa dibagikan. Kirim dari folder Unduhan.'))
            }}>
            <Share2 className="size-4" strokeWidth={1.8} /> Bagikan
          </button>
        )}
        <button type="button" aria-label="Unduh lagi" title="Unduh lagi" onClick={() => downloadBlob(blob, name)}
          className="grid size-10 place-items-center rounded-xl text-ink-soft ring-1 ring-line hover:bg-sunken">
          <Download className="size-4" strokeWidth={1.8} />
        </button>
        <button type="button" aria-label="Tutup hasil" onClick={() => rememberResult(null)}
          className="grid size-8 place-items-center rounded-full text-muted hover:bg-sunken">
          <X className="size-4" />
        </button>
      </div>
      {error && <p role="status" className="mt-2 text-xs text-loss">{error}</p>}
    </section>
  )
}
