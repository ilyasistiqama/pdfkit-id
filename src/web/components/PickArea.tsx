import { useState, type DragEvent, type ReactNode } from 'react'
import { FileUp, Loader2, ShieldCheck } from 'lucide-react'
import { t } from '../../i18n'
import { cx } from '../ui'

/** Isi area pilih berkas. Bentuknya tombol sungguhan supaya jelas harus ditekan. */
export function PickContent({ label, hint, loading, compact }: { label: string; hint?: ReactNode; loading?: boolean; compact?: boolean }) {
  const Icon = loading ? Loader2 : FileUp
  return (
    <>
      <span className={cx('inline-flex max-w-full items-center justify-center gap-2.5 rounded-2xl text-center font-medium transition',
        compact ? 'min-h-12 bg-gold-soft px-5 py-2 text-base text-gold group-hover:bg-gold/20'
          : 'min-h-15 w-full bg-ink px-6 py-3 text-lg text-on-ink group-hover:opacity-90 sm:w-auto sm:min-w-64')}>
        <Icon className={cx('size-5 shrink-0', loading && 'animate-spin')} strokeWidth={1.9} />
        {label}
      </span>
      <span className="text-sm text-muted pointer-coarse:hidden">{t('atau seret ke kotak ini', 'or drop it in this box')}</span>
      {hint && <span className="text-sm leading-relaxed text-muted">{hint}</span>}
    </>
  )
}

export function PrivacyLine({ className }: { className?: string }) {
  return (
    <p className={cx('flex items-start gap-2 text-sm leading-relaxed text-muted', className)}>
      <ShieldCheck className="mt-0.5 size-4.5 shrink-0 text-ok" strokeWidth={1.8} aria-hidden />
      {t('Diproses di perangkat Anda, tidak dikirim ke server.', 'Processed on your device, not sent to a server.')}
    </p>
  )
}

export const pickAreaClass = (over: boolean, compact?: boolean) =>
  cx('group flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-3xl border-2 border-dashed text-center transition',
    compact ? 'p-4' : 'p-5 sm:py-9',
    over ? 'border-gold bg-gold-soft' : 'border-gold/35 bg-surface hover:border-gold/70')

/** Penanda saat berkas sedang diseret di atas area. */
export function useDropArea(onFiles: (files: FileList) => void) {
  const [over, setOver] = useState(false)
  return {
    over,
    handlers: {
      onDragOver: (event: DragEvent) => { event.preventDefault(); setOver(true) },
      onDragLeave: () => setOver(false),
      onDrop: (event: DragEvent) => { event.preventDefault(); setOver(false); onFiles(event.dataTransfer.files) },
    },
  }
}
