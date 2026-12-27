import { useState } from 'react'
import { ChevronDown, HardDrive, ImageUp, PenLine, Plus, Trash2 } from 'lucide-react'
import { withCaption } from '../../core/image'
import type { SignatureImage } from '../../core/image'
import type { Signature } from '../../core/types'
import { SignaturePad } from './SignaturePad'
import { SignatureUpload } from './SignatureUpload'
import { SignatureDownload } from './SignatureDownload'
import { btnPrimary, cx } from '../ui'

interface Props {
  signatures: Signature[]
  selectedId: string | null
  activePage: number
  persist: boolean
  canPersist: boolean
  savedCopyNeedsReview: boolean
  onTogglePersist: (value: boolean) => void
  onSelect: (id: string) => void
  onAdd: (image: SignatureImage, place: boolean) => void
  onRemove: (id: string) => void
  onPlace: () => void
}

const TABS = [
  { id: 'draw', label: 'Gambar sendiri', icon: PenLine },
  { id: 'upload', label: 'Pakai foto', icon: ImageUp },
] as const

const today = () =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(),
  )

const captionInput = 'h-12 w-full rounded-xl bg-surface px-3.5 text-base outline-none ring-1 ring-line focus:ring-2 focus:ring-gold/60'

/** Kalau sudah ada tanda tangan, tawarkan itu dulu; membuat yang baru cukup lewat satu tombol. */
export function SignatureStudio(props: Props) {
  const [creating, setCreating] = useState(false)
  if (props.signatures.length && !creating) return <SavedSignatures {...props} onCreate={() => setCreating(true)} />
  return (
    <NewSignature
      activePage={props.activePage}
      onAdd={(image, place) => { setCreating(false); props.onAdd(image, place) }}
      onCancel={props.signatures.length ? () => setCreating(false) : undefined}
    />
  )
}

function NewSignature({ activePage, onAdd, onCancel }: Pick<Props, 'activePage' | 'onAdd'> & { onCancel?: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('draw')
  const [captionOpen, setCaptionOpen] = useState(false)
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [date, setDate] = useState(today)
  const [busy, setBusy] = useState(false)

  const save = (place: boolean) => async (image: SignatureImage) => {
    if (!name.trim() && !role.trim()) {
      onAdd(image, place)
      return
    }
    setBusy(true)
    try {
      onAdd(await withCaption(image, { name, role, date }), place)
    } finally {
      setBusy(false)
    }
  }

  const Source = tab === 'draw' ? SignaturePad : SignatureUpload
  return (
    <div aria-busy={busy}>
      <div className="mb-3 flex gap-1 rounded-xl bg-sunken p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-pressed={tab === id}
            className={cx('flex h-11 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-medium transition',
              tab === id ? 'bg-surface text-ink shadow-sm ring-1 ring-line' : 'text-ink-soft hover:text-ink')}>
            <Icon className="size-4.5" strokeWidth={1.8} />
            {label}
          </button>
        ))}
      </div>

      <Source saveLabel={`Tempel di halaman ${activePage}`} busy={busy} onSave={(image) => void save(true)(image)} onKeep={(image) => void save(false)(image)}>
        <div className="rounded-xl bg-sunken/70">
          <button type="button" onClick={() => setCaptionOpen((open) => !open)} aria-expanded={captionOpen}
            className="flex min-h-12 w-full items-center justify-between px-4 text-left text-sm font-medium">
            Tambah nama dan tanggal (opsional)
            <ChevronDown className={cx('size-5 text-muted transition', captionOpen && 'rotate-180')} strokeWidth={2} />
          </button>
          {captionOpen && (
            <div className="grid gap-3 px-4 pb-4">
              <label className="block">
                <span className="mb-1 block text-sm text-ink-soft">Nama</span>
                <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nama lengkap" className={captionInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-ink-soft">Jabatan atau keterangan</span>
                <input value={role} onChange={(event) => setRole(event.target.value)} placeholder="Contoh: Direktur" className={captionInput} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-ink-soft">Tanggal</span>
                <input value={date} onChange={(event) => setDate(event.target.value)} className={captionInput} />
              </label>
              <p className="text-sm leading-relaxed text-muted">Tulisan ini menyatu dengan gambar tanda tangan.</p>
            </div>
          )}
        </div>
      </Source>

      {onCancel && (
        <button type="button" onClick={onCancel} className="mt-1 h-11 w-full rounded-xl text-sm font-medium text-ink-soft hover:bg-sunken">
          Batal
        </button>
      )}
      <p className="mt-3 text-sm leading-relaxed text-muted">Pakai tanda tangan milik Anda, atau yang sudah diizinkan pemiliknya.</p>
    </div>
  )
}

function SavedSignatures({ signatures, selectedId, activePage, persist, canPersist, savedCopyNeedsReview, onTogglePersist, onSelect, onRemove, onPlace, onCreate }:
  Omit<Props, 'onAdd'> & { onCreate: () => void }) {
  return (
    <div>
      {signatures.length > 1 && <p className="mb-2 text-sm text-ink-soft">Pilih tanda tangan yang mau ditempel.</p>}
      <ul className="grid grid-cols-2 gap-3">
        {signatures.map((signature, index) => (
          <li key={signature.id} className="relative">
            <button type="button" onClick={() => onSelect(signature.id)} aria-label="Pilih tanda tangan" aria-pressed={selectedId === signature.id}
              className={cx('checker grid h-20 w-full place-items-center rounded-xl p-2 transition',
                selectedId === signature.id ? 'ring-2 ring-ink' : 'ring-1 ring-line hover:ring-gold')}>
              <img src={signature.dataUrl} alt="Tanda tangan tersimpan" className="max-h-full max-w-full" />
            </button>
            <button type="button" onClick={() => onRemove(signature.id)} aria-label="Hapus tanda tangan tersimpan"
              className="absolute -top-2 -right-2 grid size-8 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition hover:text-loss">
              <Trash2 className="size-4" strokeWidth={1.8} />
            </button>
            <SignatureDownload dataUrl={signature.dataUrl} number={index + 1} className="-left-2" />
          </li>
        ))}
        <li>
          <button type="button" onClick={onCreate}
            className="flex h-20 w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gold/35 text-sm font-medium text-gold transition hover:bg-gold-soft">
            <Plus className="size-5" strokeWidth={2} /> Buat baru
          </button>
        </li>
      </ul>

      <button type="button" onClick={onPlace} disabled={!selectedId} className={cx(btnPrimary, 'mt-4 w-full')}>
        Tempel di halaman {activePage}
      </button>

      {canPersist && (
        <button type="button" onClick={() => onTogglePersist(!persist)} aria-pressed={persist}
          className={cx('mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium transition',
            persist ? 'bg-gold-soft text-gold' : 'text-ink-soft hover:bg-sunken')}>
          <HardDrive className="size-4.5" strokeWidth={1.8} />
          {persist ? 'Tersimpan di browser' : 'Simpan di browser'}
        </button>
      )}
      {!persist && <p className="mt-2 text-sm leading-relaxed text-muted">Tanda tangan ini hilang saat halaman ditutup. Tekan ikon unduh pada gambarnya kalau ingin dipakai lagi lain waktu.</p>}
      {savedCopyNeedsReview && (
        <div className="mt-3 rounded-xl bg-gold-soft p-3.5 text-sm leading-relaxed text-ink-soft">
          Ada salinan dari versi atau pengaturan lama. Unduh gambarnya dulu bila ingin menyimpannya sendiri.
          <button type="button" onClick={() => onTogglePersist(false)} className="mt-1 block min-h-10 font-medium text-loss hover:underline">
            Hapus salinan lama dari browser
          </button>
        </div>
      )}
    </div>
  )
}
