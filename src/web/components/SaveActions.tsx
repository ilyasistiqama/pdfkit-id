import { Loader2 } from 'lucide-react'
import { t } from '../../i18n'
import { btnPrimary, cx } from '../ui'

interface Props {
  label: string
  disabled?: boolean
  busy?: boolean
  onSave: () => void
  onKeep?: () => void
}

/** Satu tombol utama, ditambah pilihan menyimpan tanpa menempel. */
export function SaveActions({ label, disabled, busy, onSave, onKeep }: Props) {
  return (
    <div className="mt-3">
      <button type="button" onClick={onSave} disabled={disabled || busy} className={cx(btnPrimary, 'w-full')}>
        {busy && <Loader2 className="size-5 animate-spin" />}
        {label}
      </button>
      {onKeep && (
        <button type="button" onClick={onKeep} disabled={disabled || busy}
          className="mt-1 h-11 w-full rounded-xl text-sm font-medium text-gold transition hover:bg-gold-soft disabled:opacity-40">
          {t('Simpan dulu, tempel nanti', 'Save now, place later')}
        </button>
      )}
    </div>
  )
}
