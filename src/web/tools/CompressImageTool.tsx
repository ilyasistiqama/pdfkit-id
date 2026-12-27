import { useEffect, useRef, useState } from 'react'
import { canEncode, compressImageToTarget, MIN_TARGET, outputName, type CompressedImage, type OutputFormat } from '../../core/compressImage'
import { downloadAll, downloadBlob, formatBytes } from '../../core/download'
import { PHOTO_ACCEPT, PHOTO_HINT } from '../../core/photoInput'
import { trackDownload } from '../../site/analytics'
import { cx } from '../ui'
import { ActionButton, DropZone, Field, FileList, Progress, Status, ToolBody, inputClass } from './ToolUi'

/** 1 KB = 1.000 byte: hasil juga lolos bila penerima memakai 1 KB = 1.024 byte. */
const units = { KB: 1000, MB: 1_000_000 }
const QUICK = [
  ['100', 'KB'], ['200', 'KB'], ['300', 'KB'], ['500', 'KB'], ['1', 'MB'], ['2', 'MB'],
] as const

const FORMATS: Array<[OutputFormat, string, string]> = [
  ['jpg', 'JPG', 'Paling umum diterima formulir dan situs.'],
  ['jpeg', 'JPEG', 'Sama dengan JPG, hanya nama ekstensinya .jpeg.'],
  ['webp', 'WebP', 'Lebih kecil dari JPG pada kualitas yang sama, tetapi tidak semua situs menerimanya.'],
  ['png', 'PNG', 'Mempertahankan transparansi. Untuk foto, target kecil membuat warna disederhanakan atau resolusi dikecilkan.'],
]

type Item = { file: File; name: string; result?: CompressedImage; url?: string; error?: string }

export default function CompressImageTool() {
  const [files, setFiles] = useState<File[]>([])
  const [targetValue, setTargetValue] = useState('200')
  const [targetUnit, setTargetUnit] = useState<keyof typeof units>('KB')
  const [format, setFormat] = useState<OutputFormat>('jpg')
  const [webpOk] = useState(() => canEncode('webp'))
  const [busy, setBusy] = useState(false)
  const [items, setItems] = useState<Item[]>([])
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const job = useRef<AbortController | null>(null)

  const urls = useRef<string[]>([])
  const revoke = () => {
    for (const url of urls.current) URL.revokeObjectURL(url)
    urls.current = []
  }
  useEffect(() => () => { job.current?.abort(); revoke() }, [])

  const target = Math.floor(Number(targetValue.replace(',', '.')) * units[targetUnit])
  const invalidTarget = !Number.isSafeInteger(target) || target < MIN_TARGET

  const reset = () => {
    job.current?.abort()
    revoke()
    setItems([])
  }

  const run = async () => {
    if (!files.length || invalidTarget || job.current) return
    reset()
    const controller = new AbortController()
    job.current = controller
    setBusy(true)
    setProgress({ done: 0, total: files.length })
    const used = new Map<string, number>()
    const next: Item[] = []
    try {
      for (const [index, file] of files.entries()) {
        controller.signal.throwIfAborted()
        const base = outputName(file.name, format)
        const count = (used.get(base) ?? 0) + 1
        used.set(base, count)
        const name = count === 1 ? base : base.replace(/(\.[a-z]+)$/, `-${count}$1`)
        try {
          const result = await compressImageToTarget(file, target, { format, signal: controller.signal })
          if (result.blob.size > target) throw new Error('Hasil melebihi target.')
          const url = URL.createObjectURL(result.blob)
          urls.current.push(url)
          next.push({ file, name, result, url })
        } catch (cause) {
          if (controller.signal.aborted) throw cause
          next.push({ file, name, error: cause instanceof Error ? cause.message : 'Gagal mengompres foto ini.' })
        }
        setItems([...next])
        setProgress({ done: index + 1, total: files.length })
      }
    } catch {
      // dibatalkan
    } finally {
      if (job.current === controller) {
        job.current = null
        setBusy(false)
      }
    }
  }

  const done = items.filter((item) => item.result)
  const failed = items.filter((item) => item.error)
  const allFit = done.every((item) => item.result!.blob.size <= target)

  return (
    <ToolBody>
      <DropZone
        accept={PHOTO_ACCEPT}
        multiple
        compact={files.length > 0}
        label={files.length ? 'Tambah foto lagi' : 'Pilih foto'}
        hint={files.length ? undefined : `Bisa beberapa sekaligus. Juga menerima JFIF, ${PHOTO_HINT.replace('JPG/JPEG, ', '')}.`}
        onFiles={(next) => { if (busy) return; setFiles((current) => [...current, ...next]); reset() }}
      />
      <FileList files={files} onRemove={(index) => { if (busy) return; setFiles((current) => current.filter((_, i) => i !== index)); reset() }} />

      <fieldset disabled={busy} className="space-y-3 disabled:opacity-60">
        <Field label="Format hasil">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-sunken p-1">
            {FORMATS.map(([value, label]) => {
              const disabled = value === 'webp' && !webpOk
              return (
                <button key={value} type="button" aria-pressed={format === value} disabled={disabled}
                  title={disabled ? 'Browser ini belum bisa membuat WebP' : undefined}
                  onClick={() => { setFormat(value); reset() }}
                  className={format === value
                    ? 'rounded-lg bg-surface min-h-10 text-sm font-medium text-ink ring-1 ring-line'
                    : 'rounded-lg min-h-10 text-sm text-muted disabled:opacity-40'}>
                  {label}
                </button>
              )
            })}
          </div>
        </Field>
        <p className="text-xs text-muted">{FORMATS.find(([value]) => value === format)![2]}</p>
        <div className="grid grid-cols-[1fr_6rem] gap-2">
          <Field label="Ukuran maksimum per foto">
            <input className={inputClass} type="number" min="2" step="any" inputMode="decimal" value={targetValue}
              onChange={(event) => { setTargetValue(event.target.value); reset() }} />
          </Field>
          <Field label="Satuan">
            <select className={inputClass} value={targetUnit}
              onChange={(event) => { setTargetUnit(event.target.value as keyof typeof units); reset() }}>
              <option>KB</option><option>MB</option>
            </select>
          </Field>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK.map(([value, unit]) => {
            const active = targetValue === value && targetUnit === unit
            return (
              <button key={value + unit} type="button" aria-pressed={active}
                onClick={() => { setTargetValue(value); setTargetUnit(unit); reset() }}
                className={cx('min-h-10 rounded-full px-4 text-sm ring-1 transition',
                  active ? 'bg-gold-soft font-semibold text-gold ring-gold/50' : 'bg-surface text-ink-soft ring-line hover:ring-gold/60')}>
                {value} {unit}
              </button>
            )
          })}
        </div>
        <p className="text-xs text-muted">
          Kualitas dibuat setinggi mungkin. Resolusi hanya dikecilkan bila targetnya sangat kecil. Foto yang dikompres ulang
          tidak lagi membawa data EXIF seperti lokasi GPS. JPG/JPEG tidak mendukung transparansi, jadi latar transparan
          menjadi putih.
        </p>
      </fieldset>

      {invalidTarget && <Status tone="info">Masukkan ukuran minimal 2 KB.</Status>}
      {busy && <Progress value={progress.done} total={progress.total} unit="foto" />}
      <ActionButton busy={busy} disabled={!files.length || invalidTarget} onClick={() => void run()} busyLabel="Mengompres…">
        Kompres {files.length > 1 ? `${files.length} foto` : 'foto'} ke {format.toUpperCase()}
      </ActionButton>
      {busy && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">Batalkan</button>}

      {items.length > 0 && !busy && (
        <section className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70">
          {done.length > 0 && allFit && !failed.length && (
            <Status tone="ok">
              Semua foto memenuhi batas {formatTarget(target)} ({target.toLocaleString('id-ID')} byte).
            </Status>
          )}
          {failed.length > 0 && <Status tone="error">{failed.length} foto gagal diproses. Lihat keterangan di bawah.</Status>}

          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.name} className="flex items-center gap-3 rounded-xl bg-sunken/60 p-2.5">
                {item.url ? (
                  <img src={item.url} alt="" className="size-14 shrink-0 rounded-lg object-cover ring-1 ring-line" />
                ) : <span className="size-14 shrink-0 rounded-lg bg-sunken" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  {item.result ? (
                    <p className="text-xs text-muted tabular-nums" data-result-bytes={item.result.blob.size}>
                      {formatBytes(item.file.size)} → <span className="font-semibold text-ok">{formatBytes(item.result.blob.size)}</span>
                      {' · '}{item.result.width}×{item.result.height} px
                      {item.result.quality === null ? ' · berkas asli sudah memenuhi'
                        : format !== 'png' ? ` · kualitas ${Math.round(item.result.quality * 100)}%`
                        : item.result.quality >= 0.95 ? ' · tanpa kehilangan kualitas' : ' · warna disederhanakan'}
                      {item.result.quality !== null && item.result.width < item.result.originalWidth && ' · resolusi dikecilkan'}
                    </p>
                  ) : <p className="text-xs text-loss">{item.error}</p>}
                </div>
                {item.result && (
                  <button type="button" className="shrink-0 rounded-lg bg-gold-soft px-3 py-1.5 text-xs font-semibold text-gold"
                    onClick={() => { downloadBlob(item.result!.blob, item.name); trackDownload('kompres-jpg') }}>
                    Unduh
                  </button>
                )}
              </li>
            ))}
          </ul>

          {done.length > 1 && (
            <button type="button" className="rounded-xl bg-gold-soft px-4 py-2 text-sm font-semibold text-gold"
              onClick={() => void downloadAll(done.map((item) => ({ name: item.name, blob: item.result!.blob })), 'kompres-jpg', 'foto-kompres.zip')}>
              Unduh semua (ZIP)
            </button>
          )}
        </section>
      )}
    </ToolBody>
  )
}

function formatTarget(bytes: number) {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toLocaleString('id-ID')} MB` : `${(bytes / 1000).toLocaleString('id-ID')} KB`
}
