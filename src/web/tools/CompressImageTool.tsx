import { useEffect, useRef, useState } from 'react'
import { LOCALE, plural, t } from '../../i18n'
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
  ['jpg', 'JPG', t('Paling umum diterima formulir dan situs.', 'Accepted by most forms and websites.')],
  ['jpeg', 'JPEG', t('Sama dengan JPG, hanya nama ekstensinya .jpeg.', 'Same as JPG, only the file name ends in .jpeg.')],
  ['webp', 'WebP', t('Lebih kecil dari JPG pada kualitas yang sama, tetapi tidak semua situs menerimanya.', 'Smaller than JPG at the same quality, but not every website accepts it.')],
  ['png', 'PNG', t('Mempertahankan transparansi. Untuk foto, target kecil membuat warna disederhanakan atau resolusi dikecilkan.', 'Keeps transparency. For photos, a small target means fewer colors or a lower resolution.')],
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
          if (result.blob.size > target) throw new Error(t('Hasil melebihi target.', 'The result is larger than the target.'))
          const url = URL.createObjectURL(result.blob)
          urls.current.push(url)
          next.push({ file, name, result, url })
        } catch (cause) {
          if (controller.signal.aborted) throw cause
          next.push({ file, name, error: cause instanceof Error ? cause.message : t('Gagal mengompres foto ini.', 'This photo could not be compressed.') })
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
        label={files.length ? t('Tambah foto lagi', 'Add more photos') : t('Pilih foto', 'Choose photo')}
        hint={files.length ? undefined : t(`Bisa beberapa sekaligus. Juga menerima JFIF, ${PHOTO_HINT.replace('JPG/JPEG, ', '')}.`, `You can choose several at once. JFIF, ${PHOTO_HINT.replace('JPG/JPEG, ', '')} also work.`)}
        onFiles={(next) => { if (busy) return; setFiles((current) => [...current, ...next]); reset() }}
      />
      <FileList files={files} onRemove={(index) => { if (busy) return; setFiles((current) => current.filter((_, i) => i !== index)); reset() }} />

      <fieldset disabled={busy} className="space-y-3 disabled:opacity-60">
        <Field label={t('Format hasil', 'Result format')}>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-sunken p-1">
            {FORMATS.map(([value, label]) => {
              const disabled = value === 'webp' && !webpOk
              return (
                <button key={value} type="button" aria-pressed={format === value} disabled={disabled}
                  title={disabled ? t('Browser ini belum bisa membuat WebP', 'This browser cannot create WebP yet') : undefined}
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
          <Field label={t('Ukuran maksimum per foto', 'Maximum size per photo')}>
            <input className={inputClass} type="number" min="2" step="any" inputMode="decimal" value={targetValue}
              onChange={(event) => { setTargetValue(event.target.value); reset() }} />
          </Field>
          <Field label={t('Satuan', 'Unit')}>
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
          {t('Kualitas dibuat setinggi mungkin. Resolusi hanya dikecilkan bila targetnya sangat kecil. Foto yang dikompres ulang tidak lagi membawa data EXIF seperti lokasi GPS. JPG/JPEG tidak mendukung transparansi, jadi latar transparan menjadi putih.', 'Quality is kept as high as possible. The resolution is only reduced if the target is very small. Compressed photos no longer carry EXIF data such as GPS location. JPG/JPEG has no transparency, so transparent backgrounds become white.')}
        </p>
      </fieldset>

      {invalidTarget && <Status tone="info">{t('Masukkan ukuran minimal 2 KB.', 'Enter at least 2 KB.')}</Status>}
      {busy && <Progress value={progress.done} total={progress.total} unit={t('foto', plural(progress.total, 'photo'))} />}
      <ActionButton busy={busy} disabled={!files.length || invalidTarget} onClick={() => void run()} busyLabel={t('Mengompres…', 'Compressing…')}>
        {t('Kompres ', 'Compress ')}{files.length > 1 ? t(`${files.length} foto`, `${files.length} ${plural(files.length, 'photo')}`) : t('foto', 'photo')}{t(' ke ', ' to ')}{format.toUpperCase()}
      </ActionButton>
      {busy && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">{t('Batalkan', 'Cancel')}</button>}

      {items.length > 0 && !busy && (
        <section className="space-y-3 rounded-2xl bg-surface p-4 ring-1 ring-line/70">
          {done.length > 0 && allFit && !failed.length && (
            <Status tone="ok">
              {t('Semua foto memenuhi batas ', 'Every photo meets the limit ')}{formatTarget(target)} ({target.toLocaleString(LOCALE)}{t(' byte).', ' bytes).')}
            </Status>
          )}
          {failed.length > 0 && <Status tone="error">{failed.length}{t(' foto gagal diproses. Lihat keterangan di bawah.', ` ${plural(failed.length, 'photo')} could not be processed. See the notes below.`)}</Status>}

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
                      {item.result.quality === null ? t(' · berkas asli sudah memenuhi', ' · the original already meets')
                        : format !== 'png' ? t(` · kualitas ${Math.round(item.result.quality * 100)}%`, ` · quality ${Math.round(item.result.quality * 100)}%`)
                        : item.result.quality >= 0.95 ? t(' · tanpa kehilangan kualitas', ' · no quality lost') : t(' · warna disederhanakan', ' · fewer colors')}
                      {item.result.quality !== null && item.result.width < item.result.originalWidth && t(' · resolusi dikecilkan', ' · lower resolution')}
                    </p>
                  ) : <p className="text-xs text-loss">{item.error}</p>}
                </div>
                {item.result && (
                  <button type="button" className="shrink-0 rounded-lg bg-gold-soft px-3 py-1.5 text-xs font-semibold text-gold"
                    onClick={() => { downloadBlob(item.result!.blob, item.name); trackDownload('compress-image') }}>
                    {t('Unduh', 'Download')}
                  </button>
                )}
              </li>
            ))}
          </ul>

          {done.length > 1 && (
            <button type="button" className="rounded-xl bg-gold-soft px-4 py-2 text-sm font-semibold text-gold"
              onClick={() => void downloadAll(done.map((item) => ({ name: item.name, blob: item.result!.blob })), 'compress-image', t('foto-kompres.zip', 'compressed-photos.zip'))}>
              {t('Unduh semua (ZIP)', 'Download all (ZIP)')}
            </button>
          )}
        </section>
      )}
    </ToolBody>
  )
}

function formatTarget(bytes: number) {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toLocaleString(LOCALE)} MB` : `${(bytes / 1000).toLocaleString(LOCALE)} KB`
}
