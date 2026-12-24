import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cornerNames, type Corner } from '../../core/geometry'
import { cx } from '../ui'

export type InitialsOptions = { corner: Corner; width: number; skipSigned: boolean }

/** Tempel gambar terpilih sebagai paraf di seluruh dokumen. */
export function InitialsPanel({ pages, busy, onApply }: { pages: number; busy: boolean; onApply: (options: InitialsOptions) => void }) {
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<InitialsOptions>({ corner: 'kanan-bawah', width: 0.1, skipSigned: false })
  return (
    <div className="mt-3 rounded-xl bg-sunken/70">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-medium">
        Paraf semua halaman <ChevronDown className={cx('size-4 text-muted transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-2.5 px-3 pb-3">
          <p className="text-[0.7rem] leading-relaxed text-muted">Gambar yang dipilih di atas dipakai sebagai paraf. Setelah ditempel, geser salah satunya dan halaman lain ikut menyesuaikan.</p>
          <select aria-label="Posisi paraf" value={options.corner} onChange={(event) => setOptions({ ...options, corner: event.target.value as Corner })}
            className="h-10 w-full rounded-xl bg-surface px-3 text-sm ring-1 ring-line">
            {(Object.keys(cornerNames) as Corner[]).map((corner) => <option key={corner} value={corner}>{cornerNames[corner]}</option>)}
          </select>
          <label className="block text-xs font-medium text-muted">
            Lebar paraf: {Math.round(options.width * 100)}% halaman
            <input type="range" min={5} max={30} value={Math.round(options.width * 100)} onChange={(event) => setOptions({ ...options, width: Number(event.target.value) / 100 })}
              className="mt-1 w-full accent-[var(--gold)]" />
          </label>
          <label className="flex items-center gap-2 text-xs text-ink-soft">
            <input type="checkbox" checked={options.skipSigned} onChange={(event) => setOptions({ ...options, skipSigned: event.target.checked })} className="accent-[var(--gold)]" />
            Lewati halaman yang sudah ditandatangani
          </label>
          <button type="button" disabled={busy} onClick={() => onApply(options)} className="h-10 w-full rounded-xl bg-ink text-sm font-medium text-on-ink disabled:opacity-40">
            {busy ? 'Menempel paraf…' : `Tempel paraf di ${pages} halaman`}
          </button>
        </div>
      )}
    </div>
  )
}
