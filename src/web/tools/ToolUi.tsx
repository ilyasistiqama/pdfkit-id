import { useRef, useState, type ReactNode } from 'react'
import { Loader2, X } from 'lucide-react'
import { plural, t } from '../../i18n'
import { formatBytes } from '../../core/download'
import { PickContent, pickAreaClass, useDropArea } from '../components/PickArea'
import { btnPrimary, cx } from '../ui'

/** Ruang kerja alat. Kop halaman dirender terpisah agar bisa diprerender statis. */
export function ToolBody({ children }: { children: ReactNode }) {
  return <div className="mt-6 space-y-5">{children}</div>
}

interface DropZoneProps {
  accept: string
  multiple?: boolean
  onFiles: (files: File[]) => void
  label: string
  hint?: string
  compact?: boolean
}

export function DropZone({ accept, multiple, onFiles, label, hint, compact }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const take = (list: FileList | null) => {
    if (list?.length) onFiles([...list])
  }
  const { over, handlers } = useDropArea(take)

  return (
    <div
      {...handlers}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          inputRef.current?.click()
        }
      }}
      className={pickAreaClass(over, compact)}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(event) => {
          take(event.target.files)
          event.target.value = ''
        }}
      />
      <PickContent label={label} hint={hint} compact={compact} />
    </div>
  )
}

export function FileList({
  files,
  onRemove,
  onMove,
}: {
  files: File[]
  onRemove: (index: number) => void
  onMove?: (from: number, to: number) => void
}) {
  if (!files.length) return null
  return (
    <ul className="space-y-1.5">
      {files.map((file, index) => (
        <li
          key={`${file.name}-${index}`}
          className="animate-enter flex items-center gap-2 rounded-xl bg-surface px-3 py-2 ring-1 ring-line/70"
        >
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-sunken text-xs font-semibold text-muted tabular-nums">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink">{file.name}</span>
            <span className="block text-xs text-muted">{formatBytes(file.size)}</span>
          </span>
          {onMove && (
            <span className="flex gap-1">
              <button
                type="button"
                onClick={() => onMove(index, index - 1)}
                disabled={index === 0}
                aria-label={t(`Naikkan ${file.name}`, `Move ${file.name} up`)}
                className="grid size-10 place-items-center rounded-full text-lg text-ink-soft transition hover:bg-sunken disabled:opacity-25"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => onMove(index, index + 1)}
                disabled={index === files.length - 1}
                aria-label={t(`Turunkan ${file.name}`, `Move ${file.name} down`)}
                className="grid size-10 place-items-center rounded-full text-lg text-ink-soft transition hover:bg-sunken disabled:opacity-25"
              >
                ↓
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={() => onRemove(index)}
            aria-label={t(`Hapus ${file.name}`, `Remove ${file.name}`)}
            className="grid size-10 shrink-0 place-items-center rounded-full text-muted transition hover:bg-sunken hover:text-loss"
          >
            <X className="size-4.5" strokeWidth={2} />
          </button>
        </li>
      ))}
    </ul>
  )
}

export function ActionButton({
  busy,
  disabled,
  onClick,
  children,
  busyLabel,
}: {
  busy: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
  busyLabel?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy || disabled}
      className={cx(btnPrimary, 'w-full', busy && 'busy-sheen')}
    >
      {busy && <Loader2 className="size-5 animate-spin" />}
      {busy ? (busyLabel ?? t('Memproses…', 'Processing…')) : children}
    </button>
  )
}

export function Status({ tone, children }: { tone: 'error' | 'ok' | 'info'; children: ReactNode }) {
  return (
    <p
      role="status"
      className={cx(
        'rounded-xl px-4 py-3 text-sm leading-relaxed',
        tone === 'error' && 'bg-loss/10 text-loss',
        tone === 'ok' && 'bg-ok/10 text-ok',
        tone === 'info' && 'bg-sunken text-ink-soft',
      )}
    >
      {children}
    </p>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-ink-soft">{label}</span>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

export const inputClass =
  'h-12 w-full rounded-xl bg-surface px-3.5 text-base outline-none ring-1 ring-line focus:ring-2 focus:ring-gold/60'

export function Progress({ value, total, unit = t('halaman', plural(total, 'page')) }: { value: number; total: number; unit?: string }) {
  if (!total) return null
  const percent = Math.round((value / total) * 100)
  return (
    <div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
        <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-muted tabular-nums">
        {value} / {total} {unit}
      </p>
    </div>
  )
}

export function PickedFile({ file, detail, disabled, onChange }: { file: File; detail?: string; disabled?: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">{file.name}</p>
        <p className="text-xs text-muted">{detail ? `${detail} · ` : ''}{formatBytes(file.size)}</p>
      </div>
      <button type="button" disabled={disabled} onClick={onChange} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline disabled:opacity-40">{t('Ganti berkas', 'Change file')}</button>
    </div>
  )
}

/** Pilihan singkat berbentuk tombol sejajar. */
export function Choice<T extends string>({ value, options, onChange, disabled }: {
  value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; disabled?: boolean
}) {
  return (
    <div className="flex gap-1 rounded-xl bg-sunken p-1">
      {options.map(([key, label]) => (
        <button key={key} type="button" disabled={disabled} aria-pressed={value === key} onClick={() => onChange(key)}
          className={cx('min-h-11 flex-1 rounded-lg px-1.5 text-sm disabled:opacity-40', value === key ? 'bg-surface font-medium text-ink ring-1 ring-line' : 'text-muted')}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** Kolom angka yang boleh dikosongkan sementara saat mengetik; nilainya baru dipakai bila sah. */
export function NumberInput({ value, min, max, step, onChange }: {
  value: number; min: number; max: number; step?: number; onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <input type="number" inputMode="decimal" min={min} max={max} step={step} value={draft ?? value} className={inputClass}
      onBlur={() => setDraft(null)}
      onChange={(event) => {
        setDraft(event.target.value)
        const next = event.target.valueAsNumber
        if (Number.isFinite(next)) onChange(Math.max(min, Math.min(max, next)))
      }} />
  )
}
