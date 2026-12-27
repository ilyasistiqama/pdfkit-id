import { useRef, useState, type ReactNode } from 'react'
import { ImageUp, Loader2 } from 'lucide-react'
import { t } from '../../i18n'
import { fileToSignature } from '../../core/image'
import type { SignatureImage } from '../../core/image'
import { PHOTO_ACCEPT } from '../../core/photoInput'
import { cx } from '../ui'
import { SaveActions } from './SaveActions'

interface Props {
  onSave: (image: SignatureImage) => void
  onKeep?: (image: SignatureImage) => void
  saveLabel?: string
  busy?: boolean
  children?: ReactNode
  /** kata benda yang dipakai di label */
  noun?: string
}

export function SignatureUpload({ onSave, onKeep, busy, noun = t('tanda tangan', 'signature'), saveLabel = t(`Simpan ${noun}`, `Save ${noun}`), children }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<SignatureImage | null>(null)
  const [dropBackground, setDropBackground] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const [over, setOver] = useState(false)
  const request = useRef(0)

  const process = async (nextFile: File, drop: boolean) => {
    const job = ++request.current
    setProcessing(true)
    setPreview(null)
    setError('')
    try {
      const image = await fileToSignature(nextFile, drop)
      if (request.current !== job) return
      if (!image) {
        setPreview(null)
        setError(t('Gambarnya kosong. Coba file lain atau matikan "Hapus latar putih".', 'The image is empty. Try another file or turn off "Remove white background".'))
      } else {
        setPreview(image)
      }
    } catch (error) {
      if (request.current === job) setError(error instanceof Error ? error.message : t('Gambar gagal dibaca.', 'The image could not be read.'))
    } finally {
      if (request.current === job) setProcessing(false)
    }
  }

  const accept = (nextFile: File | undefined) => {
    if (!nextFile) return
    setFile(nextFile)
    void process(nextFile, dropBackground)
  }

  const toggleBackground = () => {
    const next = !dropBackground
    setDropBackground(next)
    if (file) void process(file, next)
  }

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          accept(e.dataTransfer.files[0])
        }}
        className={cx(
          'flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed p-4 text-center transition',
          over ? 'border-gold bg-gold-soft' : 'border-gold/35 bg-sunken/60 hover:border-gold/70',
        )}
      >
        <input
          type="file"
          accept={PHOTO_ACCEPT}
          className="hidden"
          onChange={(e) => {
            accept(e.target.files?.[0])
            e.target.value = ''
          }}
        />
         {processing ? (
          <Loader2 className="size-6 animate-spin text-gold" />
        ) : (
          <ImageUp className="size-6 text-gold" strokeWidth={1.6} />
        )}
        <span className="text-base font-medium">{t('Pilih foto ', 'Choose photo ')}{noun}</span>
        <span className="text-sm text-muted">{t('Foto di kertas putih, atau gambar PNG', 'A photo on white paper, or a PNG image')}</span>
      </label>

      <button
        type="button"
        onClick={toggleBackground}
        aria-pressed={dropBackground}
        className="mt-3 flex w-full items-start gap-3 rounded-xl bg-sunken px-3 py-2.5 text-left transition hover:bg-sunken/70"
      >
        <span
          className={cx(
            'mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition',
            dropBackground ? 'bg-ink' : 'bg-line',
          )}
        >
          <span
            className={cx(
              'size-4 rounded-full bg-surface shadow-sm transition',
              dropBackground && 'translate-x-4',
            )}
          />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium text-ink">{t('Hapus latar putih', 'Remove white background')}</span>
          <span className="block text-xs text-muted">
            {t('Berguna untuk foto atau scan ', 'Useful for a photo or scan of your ')}{noun}{t(' di kertas.', ' on paper.')}
          </span>
        </span>
      </button>

      {error && <p className="mt-2 text-xs text-loss">{error}</p>}

      {preview && (
        <div className="mt-3">
          <div className="checker flex h-24 items-center justify-center rounded-xl p-2 ring-1 ring-line">
            <img src={preview.dataUrl} alt={t(`Pratinjau ${noun}`, `Preview of ${noun}`)} className="max-h-full max-w-full" />
          </div>
          {children && <div className="mt-3">{children}</div>}
          <SaveActions label={saveLabel} busy={busy} onSave={() => onSave(preview)} onKeep={onKeep && (() => onKeep(preview))} />
        </div>
      )}
    </div>
  )
}
