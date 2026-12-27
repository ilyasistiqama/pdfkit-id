import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { t } from '../../i18n'
import type { SignatureImage } from '../../core/image'
import { markColors } from '../../core/marks'
import { makeTextStamp, stampPresets } from '../../core/stamp'
import type { MarkColor, Signature } from '../../core/types'
import { SignatureUpload } from './SignatureUpload'
import { cx, btnPrimary } from '../ui'
import { SaveActions } from './SaveActions'

/** ukuran nyata di kertas */
export type StampSettings = { widthMm: number; opacity: number }

interface Props {
  stamps: Signature[]
  selectedId: string | null
  activePage: number
  settings: StampSettings
  onSettings: (settings: StampSettings) => void
  onSelect: (id: string) => void
  onAdd: (image: SignatureImage, place: boolean) => void
  onRemove: (id: string) => void
  onPlace: () => void
}

const stampInput = 'h-12 w-full rounded-xl bg-sunken px-3.5 text-base outline-none focus:ring-2 focus:ring-gold/60'

export function StampPanel(props: Props) {
  const [creating, setCreating] = useState(false)
  if (props.stamps.length && !creating) return <SavedStamps {...props} onCreate={() => setCreating(true)} />
  return (
    <NewStamp
      activePage={props.activePage}
      onAdd={(image, place) => { setCreating(false); props.onAdd(image, place) }}
      onCancel={props.stamps.length ? () => setCreating(false) : undefined}
    />
  )
}

function NewStamp({ activePage, onAdd, onCancel }: Pick<Props, 'activePage' | 'onAdd'> & { onCancel?: () => void }) {
  const [tab, setTab] = useState<'text' | 'image'>('text')
  const [title, setTitle] = useState(t('LUNAS', 'PAID'))
  const [note, setNote] = useState('')
  const [color, setColor] = useState<MarkColor>('red')
  const place = t(`Tempel di halaman ${activePage}`, `Place on page ${activePage}`)

  return (
    <div>
      <div className="mb-3 flex gap-1 rounded-xl bg-sunken p-1">
        {([['text', t('Buat tulisan', 'Type a stamp')], ['image', t('Pakai foto', 'Use a photo')]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
            className={cx('h-11 flex-1 rounded-lg text-sm font-medium', tab === id ? 'bg-surface text-ink shadow-sm ring-1 ring-line' : 'text-ink-soft')}>{label}</button>
        ))}
      </div>

      {tab === 'image' ? <SignatureUpload noun={t('stempel', 'stamp')} saveLabel={place} onSave={(image) => onAdd(image, true)} /> : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {stampPresets.map((preset) => (
              <button key={preset} type="button" aria-pressed={title === preset} onClick={() => setTitle(preset)}
                className={cx('h-10 rounded-full px-3.5 text-sm font-medium', title === preset ? 'bg-ink text-on-ink' : 'bg-sunken text-ink-soft')}>{preset}</button>
            ))}
          </div>
          <input value={title} maxLength={24} aria-label={t('Tulisan stempel', 'Stamp text')} onChange={(event) => setTitle(event.target.value)} className={stampInput} />
          <input value={note} maxLength={40} aria-label={t('Keterangan stempel', 'Stamp note')} placeholder={t('Baris kedua, misalnya tanggal', 'Second line, such as a date')} onChange={(event) => setNote(event.target.value)} className={stampInput} />
          <div className="flex items-center gap-2.5" role="group" aria-label={t('Warna stempel', 'Stamp color')}>
            {(Object.keys(markColors) as MarkColor[]).map((item) => (
              <button key={item} type="button" aria-label={t(`Stempel ${markColors[item].label.toLowerCase()}`, `${markColors[item].label} stamp`)} aria-pressed={color === item} onClick={() => setColor(item)}
                className={cx('size-9 rounded-full ring-offset-2 ring-offset-surface', color === item ? 'ring-2 ring-ink' : 'ring-1 ring-line')}
                style={{ backgroundColor: markColors[item].hex }} />
            ))}
          </div>
          <SaveActions label={place} disabled={!title.trim()} onSave={() => onAdd(makeTextStamp({ title, note, color }), true)} />
        </div>
      )}

      {onCancel && (
        <button type="button" onClick={onCancel} className="mt-1 h-11 w-full rounded-xl text-sm font-medium text-ink-soft hover:bg-sunken">{t('Batal', 'Cancel')}</button>
      )}
      <p className="mt-3 text-sm leading-relaxed text-muted">{t('Pakai stempel milik Anda, atau yang sudah diizinkan pemiliknya.', 'Use your own stamp, or one its owner has allowed you to use.')}</p>
    </div>
  )
}

function SavedStamps({ stamps, selectedId, activePage, settings, onSettings, onSelect, onRemove, onPlace, onCreate }: Omit<Props, 'onAdd'> & { onCreate: () => void }) {
  return (
    <div>
      <ul className="grid grid-cols-2 gap-3">
        {stamps.map((stamp) => (
          <li key={stamp.id} className="relative">
            <button type="button" aria-label={t('Pilih stempel', 'Choose stamp')} aria-pressed={selectedId === stamp.id} onClick={() => onSelect(stamp.id)}
              className={cx('checker flex h-20 w-full items-center justify-center rounded-xl p-2', selectedId === stamp.id ? 'ring-2 ring-ink' : 'ring-1 ring-line')}>
              <img src={stamp.dataUrl} alt={t('Stempel tersimpan', 'Saved stamp')} className="max-h-full max-w-full" />
            </button>
            <button type="button" onClick={() => onRemove(stamp.id)} aria-label={t('Hapus stempel tersimpan', 'Delete saved stamp')}
              className="absolute -top-2 -right-2 grid size-8 place-items-center rounded-full bg-surface text-muted ring-1 ring-line hover:text-loss">
              <Trash2 className="size-4" strokeWidth={1.8} />
            </button>
          </li>
        ))}
        <li>
          <button type="button" onClick={onCreate}
            className="flex h-20 w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gold/35 text-sm font-medium text-gold hover:bg-gold-soft">
            <Plus className="size-5" strokeWidth={2} />{t(' Buat baru', ' Create new')}
          </button>
        </li>
      </ul>

      <button type="button" onClick={onPlace} disabled={!selectedId} className={cx(btnPrimary, 'mt-4 w-full')}>
        {t('Tempel di halaman ', 'Place on page ')}{activePage}
      </button>

      <label className="mt-4 block text-sm text-ink-soft">
        {t('Lebar di kertas: ', 'Width on paper: ')}{Math.round(settings.widthMm)} mm
        <input type="range" min={15} max={100} value={Math.round(settings.widthMm)} aria-label={t('Lebar stempel', 'Stamp width')}
          onChange={(event) => onSettings({ ...settings, widthMm: Number(event.target.value) })} className="mt-1 w-full accent-[var(--gold)]" />
      </label>
      <label className="mt-3 block text-sm text-ink-soft">
        {t('Kepekatan tinta: ', 'Ink strength: ')}{Math.round(settings.opacity * 100)}%
        <input type="range" min={20} max={100} step={5} value={Math.round(settings.opacity * 100)} aria-label={t('Kepekatan stempel', 'Stamp strength')}
          onChange={(event) => onSettings({ ...settings, opacity: Number(event.target.value) / 100 })} className="mt-1 w-full accent-[var(--gold)]" />
      </label>
    </div>
  )
}
