import { useState } from 'react'
import { CalendarDays, Plus, Type } from 'lucide-react'
import { LOCALE, t } from '../../i18n'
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

const today = () => new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long' }).format(new Date())
const symbols = Object.keys(symbolShapes) as SymbolKind[]

export function MarkPanel({ settings, onSettings, selected, armed, onArm, onEditText, onEditStart, onEditEnd, onDeselect }: Props) {
  const [draft, setDraft] = useState('')
  const editing = selected?.kind === 'text'
  const text = editing ? selected.text : draft

  return (
    <div className="space-y-4">
      <div>
        <div className="grid grid-cols-3 gap-2">
          {symbols.map((kind) => {
            const { label, path, stroke } = symbolShapes[kind]
            const active = armed?.kind === kind
            return (
              <button key={kind} type="button" aria-pressed={active}
                onClick={() => onArm(active ? null : { kind, color: settings.color })}
                className={cx('flex h-13 items-center justify-center gap-2 rounded-xl text-sm font-medium transition',
                  active ? 'bg-ink text-on-ink' : 'bg-sunken text-ink-soft hover:text-ink')}>
                <svg viewBox="0 0 100 100" className="size-4" aria-hidden>
                  <path d={path} stroke={stroke ? 'currentColor' : 'none'} strokeWidth={stroke} strokeLinecap="round" fill={stroke ? 'none' : 'currentColor'} />
                </svg>
                {label}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t('Pilih tandanya, lalu tekan setiap kotak di halaman yang mau diisi.', 'Choose a mark, then tap every box on the page you want to fill.')}</p>
      </div>

      <div>
        <label className="block">
          <span className="mb-1 block text-sm text-ink-soft">{editing ? t('Ubah tulisan yang dipilih', 'Edit the selected text') : t('Tulisan', 'Text')}</span>
          <textarea value={text} rows={2} placeholder={t('Contoh: Budi Santoso', 'Example: Jane Smith')} aria-label={t('Isi teks', 'Text to add')}
            onFocus={() => { if (editing) onEditStart() }} onBlur={onEditEnd}
            onChange={(event) => editing ? onEditText(event.target.value) : setDraft(event.target.value)}
            className="w-full rounded-xl bg-sunken px-3.5 py-2.5 text-base outline-none ring-1 ring-transparent focus:bg-surface focus:ring-2 focus:ring-gold/60" />
        </label>
        <div className="mt-2 flex gap-2">
          {editing ? (
            <button type="button" onClick={onDeselect} className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-sunken font-medium text-ink-soft">
              <Plus className="size-4.5" />{t(' Tulisan baru', ' New text')}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setDraft(today())} className="flex h-12 items-center gap-1.5 rounded-xl bg-sunken px-4 text-sm font-medium text-ink-soft">
                <CalendarDays className="size-4" strokeWidth={1.8} />{t(' Hari ini', ' Today')}
              </button>
              <button type="button" disabled={!draft.trim()} onClick={() => onArm(textMark(draft.trimEnd(), settings.color, settings.bold))}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-ink font-medium text-on-ink disabled:opacity-40">
                <Type className="size-4.5" strokeWidth={2} />{t(' Taruh teks', ' Place text')}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {(Object.keys(markColors) as MarkColor[]).map((color) => (
          <button key={color} type="button" aria-label={t(`Warna ${markColors[color].label.toLowerCase()}`, markColors[color].label)} aria-pressed={settings.color === color}
            onClick={() => onSettings({ ...settings, color })}
            className={cx('size-9 rounded-full ring-offset-2 ring-offset-surface transition', settings.color === color ? 'ring-2 ring-ink' : 'ring-1 ring-line')}
            style={{ backgroundColor: markColors[color].hex }} />
        ))}
        <button type="button" aria-pressed={settings.bold} onClick={() => onSettings({ ...settings, bold: !settings.bold })}
          className={cx('ml-auto h-10 rounded-lg px-4 text-sm font-bold', settings.bold ? 'bg-ink text-on-ink' : 'bg-sunken text-ink-soft')}>
          {t('Tebal', 'Bold')}
        </button>
      </div>
      <label className="block">
        <span className="mb-1 block text-sm text-ink-soft">{t('Ukuran: ', 'Size: ')}{Math.round(settings.size)}</span>
        <input type="range" min={6} max={48} value={Math.round(settings.size)} aria-label={t('Ukuran teks dan tanda', 'Text and mark size')}
          onChange={(event) => onSettings({ ...settings, size: Number(event.target.value) })} className="w-full accent-[var(--gold)]" />
      </label>
    </div>
  )
}
