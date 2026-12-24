import { useState } from 'react'
import { CalendarDays, Plus, Type } from 'lucide-react'
import { markColors, symbolShapes, textMark } from '../../core/marks'
import type { Mark, MarkColor, SymbolKind } from '../../core/types'
import { cx } from '../ui'

export type MarkSettings = { color: MarkColor; bold: boolean; size: number }

interface Props {
  settings: MarkSettings
  onSettings: (settings: MarkSettings) => void
  /** tanda yang sedang dipilih di halaman */
  selected: Mark | null
  armed: Mark | null
  onArm: (mark: Mark | null) => void
  onEditText: (text: string) => void
  onEditStart: () => void
  onEditEnd: () => void
  onDeselect: () => void
}

const today = () => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date())
const symbols = Object.keys(symbolShapes) as SymbolKind[]

export function MarkPanel({ settings, onSettings, selected, armed, onArm, onEditText, onEditStart, onEditEnd, onDeselect }: Props) {
  const [draft, setDraft] = useState('')
  const editing = selected?.kind === 'teks'
  const text = editing ? selected.text : draft

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-1.5 text-xs font-medium text-muted">Tanda cepat</p>
        <div className="grid grid-cols-3 gap-2">
          {symbols.map((kind) => {
            const { label, path, stroke } = symbolShapes[kind]
            const active = armed?.kind === kind
            return (
              <button key={kind} type="button" aria-pressed={active}
                onClick={() => onArm(active ? null : { kind, color: settings.color })}
                className={cx('flex h-12 items-center justify-center gap-2 rounded-xl text-sm font-medium transition',
                  active ? 'bg-ink text-on-ink' : 'bg-sunken text-ink-soft hover:text-ink')}>
                <svg viewBox="0 0 100 100" className="size-4" aria-hidden>
                  <path d={path} stroke={stroke ? 'currentColor' : 'none'} strokeWidth={stroke} strokeLinecap="round" fill={stroke ? 'none' : 'currentColor'} />
                </svg>
                {label}
              </button>
            )
          })}
        </div>
        <p className="mt-1.5 text-[0.7rem] leading-relaxed text-muted">Pilih tanda, lalu ketuk setiap kotak yang perlu diisi.</p>
      </div>

      <div>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-muted">{editing ? 'Ubah teks terpilih' : 'Teks baru'}</span>
          <textarea value={text} rows={2} placeholder="Contoh: Budi Santoso" aria-label="Isi teks"
            onFocus={() => { if (editing) onEditStart() }} onBlur={onEditEnd}
            onChange={(event) => editing ? onEditText(event.target.value) : setDraft(event.target.value)}
            className="w-full rounded-xl bg-sunken px-3 py-2 text-sm outline-none ring-1 ring-transparent focus:bg-surface focus:ring-gold/60" />
        </label>
        <div className="mt-2 flex gap-2">
          {editing ? (
            <button type="button" onClick={onDeselect} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-sunken text-sm font-medium text-ink-soft">
              <Plus className="size-4" /> Teks baru
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setDraft(today())} className="flex h-10 items-center gap-1.5 rounded-xl bg-sunken px-3 text-sm font-medium text-ink-soft">
                <CalendarDays className="size-4" strokeWidth={1.8} /> Hari ini
              </button>
              <button type="button" disabled={!draft.trim()} onClick={() => onArm(textMark(draft.trimEnd(), settings.color, settings.bold))}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gold-soft text-sm font-semibold text-gold disabled:opacity-40">
                <Type className="size-4" strokeWidth={2} /> Taruh teks
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(markColors) as MarkColor[]).map((color) => (
          <button key={color} type="button" aria-label={`Warna ${markColors[color].label.toLowerCase()}`} aria-pressed={settings.color === color}
            onClick={() => onSettings({ ...settings, color })}
            className={cx('size-7 rounded-full ring-offset-2 ring-offset-surface transition', settings.color === color ? 'ring-2 ring-ink' : 'ring-1 ring-line')}
            style={{ backgroundColor: markColors[color].hex }} />
        ))}
        <button type="button" aria-pressed={settings.bold} onClick={() => onSettings({ ...settings, bold: !settings.bold })}
          className={cx('ml-auto h-8 rounded-lg px-3 text-sm font-bold', settings.bold ? 'bg-ink text-on-ink' : 'bg-sunken text-ink-soft')}>
          Tebal
        </button>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-muted">Ukuran: {Math.round(settings.size)} pt</span>
        <input type="range" min={6} max={48} value={Math.round(settings.size)} aria-label="Ukuran teks dan tanda"
          onChange={(event) => onSettings({ ...settings, size: Number(event.target.value) })} className="w-full accent-[var(--gold)]" />
      </label>
    </div>
  )
}
