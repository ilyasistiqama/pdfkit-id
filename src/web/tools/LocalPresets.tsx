import { useState } from 'react'
import { t } from '../../i18n'
import { canPersistSensitiveData } from '../signatureStore'
import { inputClass, Status } from './ToolUi'

type Preset<T> = { name: string; settings: T }

const limit = 20
const sessionPresets = new Map<string, string>()

function readPresets<T>(key: string, parse: (value: unknown) => T | null): Preset<T>[] {
  try {
    const data: unknown = JSON.parse(sessionPresets.get(key) ?? localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(data)) return []
    return data.flatMap((item) => {
      if (!item || typeof item.name !== 'string' || !item.name.trim()) return []
      const settings = parse(item.settings)
      return settings ? [{ name: item.name, settings }] : []
    }).slice(0, limit)
  } catch {
    return []
  }
}

export function LocalPresets<T>({ storageKey, label, settings, parse, onApply }: {
  storageKey: string
  label: string
  settings: T
  parse: (value: unknown) => T | null
  onApply: (settings: T) => void
}) {
  const [presets, setPresets] = useState(() => readPresets(storageKey, parse))
  const [name, setName] = useState('')
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  const existing = presets.find((preset) => preset.name === selected)
  const persistent = canPersistSensitiveData()

  const write = (items: Preset<T>[]) => {
    try {
      const serialized = JSON.stringify(items)
      if (persistent) localStorage.setItem(storageKey, serialized)
      sessionPresets.set(storageKey, serialized)
      setPresets(items)
      setError('')
      return true
    } catch {
      setError(t('Pengaturan tidak bisa disimpan di browser ini.', 'The settings could not be saved in this browser.'))
      return false
    }
  }

  const save = () => {
    const title = name.trim()
    if (!title) return
    if (presets.some((preset) => preset.name === title)) {
      setError(t('Nama ini sudah dipakai. Gunakan nama lain.', 'This name is already used. Choose another one.'))
      return
    }
    if (presets.length >= limit) {
      setError(t(`Maksimal ${limit} pengaturan tersimpan. Hapus satu untuk menyimpan yang baru.`, `You can save up to ${limit} settings. Delete one to save a new one.`))
      return
    }
    if (write([...presets, { name: title, settings }])) {
      setSelected(title)
      setName('')
    }
  }

  return (
    <div className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70">
      <p className="text-sm font-medium">{label} {persistent ? t('di browser ini', 'in this browser') : t('selama tab ini terbuka', 'while this tab is open')}</p>
      <div className="flex flex-wrap gap-2">
        <select aria-label={t(`${label} tersimpan`, `Saved ${label.toLowerCase()}`)} className={`${inputClass} min-w-40 flex-1`} value={selected}
          onChange={(event) => setSelected(event.target.value)}>
          <option value="">{t(`Pilih ${label.toLowerCase()} tersimpan`, `Choose saved ${label.toLowerCase()}`)}</option>
          {presets.map((preset) => <option key={preset.name}>{preset.name}</option>)}
        </select>
        <button type="button" className="rounded-xl bg-sunken px-3 text-sm disabled:opacity-40" disabled={!existing}
          onClick={() => existing && onApply(existing.settings)}>{t('Terapkan', 'Apply')}</button>
        <button type="button" className="rounded-xl px-3 text-sm text-loss disabled:opacity-40" disabled={!existing}
          onClick={() => { if (write(presets.filter((preset) => preset.name !== selected))) setSelected('') }}>{t('Hapus', 'Delete')}</button>
      </div>
      <div className="flex gap-2">
        <input className={inputClass} aria-label={t(`Nama ${label.toLowerCase()}`, `${label} name`)} placeholder={t(`Nama ${label.toLowerCase()}`, `${label} name`)}
          value={name} onChange={(event) => { setName(event.target.value); setError('') }} maxLength={60} />
        <button type="button" className="shrink-0 rounded-xl bg-gold-soft px-3 text-sm font-medium text-gold disabled:opacity-40"
          disabled={!name.trim()} onClick={save}>{t('Simpan ', 'Save ')}{label.toLowerCase()}</button>
      </div>
      {error && <Status tone="error">{error}</Status>}
    </div>
  )
}
