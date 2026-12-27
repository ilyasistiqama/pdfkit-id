import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { plural, t } from '../../i18n'
import { cornerNames, type Corner } from '../../core/geometry'
import { cx } from '../ui'

export type InitialsOptions = { corner: Corner; width: number; skipSigned: boolean }

/** Tempel gambar terpilih sebagai paraf di seluruh dokumen. */
export function InitialsPanel({ pages, busy, onApply }: { pages: number; busy: boolean; onApply: (options: InitialsOptions) => void }) {
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<InitialsOptions>({ corner: 'bottom-right', width: 0.1, skipSigned: false })
  return (
    <div className="mt-4 rounded-xl bg-sunken/70">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-12 w-full items-center justify-between px-4 text-sm font-medium">
        {t('Paraf semua halaman ', 'Initial every page ')}<ChevronDown className={cx('size-5 text-muted transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-3.5 px-4 pb-4">
          <p className="text-sm leading-relaxed text-ink-soft">{t('Tanda tangan yang dipilih di atas dipasang kecil di setiap halaman. Geser satu, yang lain ikut pindah.', 'The signature selected above is placed in a small size on every page. Move one and the others follow.')}</p>
          <select aria-label={t('Posisi paraf', 'Initials position')} value={options.corner} onChange={(event) => setOptions({ ...options, corner: event.target.value as Corner })}
            className="h-12 w-full rounded-xl bg-surface px-3.5 text-base ring-1 ring-line">
            {(Object.keys(cornerNames) as Corner[]).map((corner) => <option key={corner} value={corner}>{cornerNames[corner]}</option>)}
          </select>
          <label className="block text-sm text-ink-soft">
            {t('Ukuran paraf: ', 'Initials size: ')}{Math.round(options.width * 100)}{t('% lebar halaman', '% of page width')}
            <input type="range" min={5} max={30} value={Math.round(options.width * 100)} onChange={(event) => setOptions({ ...options, width: Number(event.target.value) / 100 })}
              className="mt-1 w-full accent-[var(--gold)]" />
          </label>
          <label className="flex min-h-10 items-center gap-2.5 text-sm text-ink-soft">
            <input type="checkbox" checked={options.skipSigned} onChange={(event) => setOptions({ ...options, skipSigned: event.target.checked })} className="size-5 accent-[var(--gold)]" />
            {t('Lewati halaman yang sudah ditandatangani', 'Skip pages that are already signed')}
          </label>
          <button type="button" disabled={busy} onClick={() => onApply(options)} className="min-h-12 w-full rounded-xl bg-ink font-medium text-on-ink disabled:opacity-40">
            {busy ? t('Menempel paraf…', 'Placing initials…') : t(`Tempel paraf di ${pages} halaman`, `Place initials on ${pages} ${plural(pages, 'page')}`)}
          </button>
        </div>
      )}
    </div>
  )
}
