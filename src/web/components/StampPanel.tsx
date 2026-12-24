import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { SignatureImage } from '../../core/image'
import { markColors } from '../../core/marks'
import { makeTextStamp, stampPresets } from '../../core/stamp'
import type { MarkColor, Signature } from '../../core/types'
import { SignatureUpload } from './SignatureUpload'
import { cx } from '../ui'

/** ukuran nyata di kertas */
export type StampSettings = { widthMm: number; opacity: number }

interface Props {
  stamps: Signature[]
  selectedId: string | null
  activePage: number
  settings: StampSettings
  onSettings: (settings: StampSettings) => void
  onSelect: (id: string) => void
  onAdd: (image: SignatureImage) => void
  onRemove: (id: string) => void
  onPlace: () => void
}

export function StampPanel({ stamps, selectedId, activePage, settings, onSettings, onSelect, onAdd, onRemove, onPlace }: Props) {
  const [tab, setTab] = useState<'teks' | 'gambar'>('teks')
  const [title, setTitle] = useState('LUNAS')
  const [note, setNote] = useState('')
  const [color, setColor] = useState<MarkColor>('merah')

  return (
    <div>
      <p className="mb-3 text-xs leading-relaxed text-muted">Gunakan stempel milik Anda atau yang pemakaiannya sudah diizinkan.</p>
      <div className="mb-3 flex gap-1 rounded-xl bg-sunken p-1">
        {([['teks', 'Stempel teks'], ['gambar', 'Dari gambar']] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
            className={cx('h-9 flex-1 rounded-lg text-sm font-medium', tab === id ? 'bg-surface text-ink ring-1 ring-line/70' : 'text-muted')}>{label}</button>
        ))}
      </div>

      {tab === 'gambar' ? <SignatureUpload noun="stempel" onSave={onAdd} /> : (
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {stampPresets.map((preset) => (
              <button key={preset} type="button" aria-pressed={title === preset} onClick={() => setTitle(preset)}
                className={cx('rounded-full px-2.5 py-1 text-[0.7rem] font-semibold', title === preset ? 'bg-ink text-on-ink' : 'bg-sunken text-ink-soft')}>{preset}</button>
            ))}
          </div>
          <input value={title} maxLength={24} aria-label="Tulisan stempel" onChange={(event) => setTitle(event.target.value)}
            className="h-10 w-full rounded-xl bg-sunken px-3 text-sm outline-none focus:ring-1 focus:ring-gold/60" />
          <input value={note} maxLength={40} aria-label="Keterangan stempel" placeholder="Keterangan, mis. tanggal (opsional)" onChange={(event) => setNote(event.target.value)}
            className="h-10 w-full rounded-xl bg-sunken px-3 text-sm outline-none focus:ring-1 focus:ring-gold/60" />
          <div className="flex items-center gap-2">
            {(Object.keys(markColors) as MarkColor[]).map((item) => (
              <button key={item} type="button" aria-label={`Stempel ${markColors[item].label.toLowerCase()}`} aria-pressed={color === item} onClick={() => setColor(item)}
                className={cx('size-7 rounded-full ring-offset-2 ring-offset-surface', color === item ? 'ring-2 ring-ink' : 'ring-1 ring-line')}
                style={{ backgroundColor: markColors[item].hex }} />
            ))}
            <button type="button" disabled={!title.trim()} onClick={() => onAdd(makeTextStamp({ title, note, color }))}
              className="ml-auto h-10 rounded-xl bg-ink px-4 text-sm font-medium text-on-ink disabled:opacity-40">Buat stempel</button>
          </div>
        </div>
      )}

      {stamps.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          <ul className="grid grid-cols-2 gap-2">
            {stamps.map((stamp) => (
              <li key={stamp.id} className="relative">
                <button type="button" aria-label="Pilih stempel" aria-pressed={selectedId === stamp.id} onClick={() => onSelect(stamp.id)}
                  className={cx('checker grid h-16 w-full place-items-center rounded-xl p-1.5', selectedId === stamp.id ? 'ring-2 ring-ink' : 'ring-1 ring-line')}>
                  <img src={stamp.dataUrl} alt="Stempel tersimpan" className="max-h-full max-w-full" />
                </button>
                <button type="button" onClick={() => onRemove(stamp.id)} aria-label="Hapus stempel tersimpan"
                  className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-surface text-muted ring-1 ring-line hover:text-loss">
                  <Trash2 className="size-3.5" strokeWidth={1.8} />
                </button>
              </li>
            ))}
          </ul>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-medium text-muted">Lebar di kertas: {Math.round(settings.widthMm)} mm</span>
            <input type="range" min={15} max={100} value={Math.round(settings.widthMm)} aria-label="Lebar stempel"
              onChange={(event) => onSettings({ ...settings, widthMm: Number(event.target.value) })} className="w-full accent-[var(--gold)]" />
          </label>
          <label className="mt-2 block">
            <span className="mb-1 block text-xs font-medium text-muted">Kepekatan tinta: {Math.round(settings.opacity * 100)}%</span>
            <input type="range" min={20} max={100} step={5} value={Math.round(settings.opacity * 100)} aria-label="Kepekatan stempel"
              onChange={(event) => onSettings({ ...settings, opacity: Number(event.target.value) / 100 })} className="w-full accent-[var(--gold)]" />
          </label>
          <button type="button" onClick={onPlace} disabled={!selectedId}
            className="mt-3 h-11 w-full rounded-xl bg-gold-soft text-sm font-semibold text-gold disabled:opacity-40">
            Tempel stempel di halaman {activePage}
          </button>
        </div>
      )}
    </div>
  )
}
