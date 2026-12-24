import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { commonMargins, contentMargins, cropPdf, MIN_REMAINING, NO_MARGINS, type Margins } from '../../core/cropPdf'
import { downloadBlob, pdfBlob } from '../../core/download'
import { renderPdfCanvas } from '../../core/pdfCanvas'
import { baseName } from '../../core/pdfOps'
import { trackDownload } from '../../site/analytics'
import { PdfToolPreview, useToolPdf } from './PdfToolPreview'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, Choice, DropZone, Field, NumberInput, PickedFile, Status, ToolBody, inputClass } from './ToolUi'
import { cx } from '../ui'

type Side = keyof Margins
const SIDES: Record<Side, { label: string; handle: string }> = {
  top: { label: 'Atas', handle: 'inset-x-0 top-0 h-6 -translate-y-1/2 cursor-ns-resize' },
  bottom: { label: 'Bawah', handle: 'inset-x-0 bottom-0 h-6 translate-y-1/2 cursor-ns-resize' },
  left: { label: 'Kiri', handle: 'inset-y-0 left-0 w-6 -translate-x-1/2 cursor-ew-resize' },
  right: { label: 'Kanan', handle: 'inset-y-0 right-0 w-6 translate-x-1/2 cursor-ew-resize' },
}
const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

export default function CropPdfTool() {
  const { selected, opening, error: openError, open, clear } = useToolPdf()
  const [page, setPage] = useState(1)
  const [margins, setMargins] = useState<Margins>(NO_MARGINS)
  const [scope, setScope] = useState<'semua' | 'ini'>('semua')
  const [ratio, setRatio] = useState<number | null>(null)
  const [busy, setBusy] = useState<'cari' | 'simpan' | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const drag = useRef<Side | null>(null)
  const job = useRef<AbortController | null>(null)
  useEffect(() => () => job.current?.abort(), [])
  const total = selected?.session.doc.numPages ?? 0
  const cropped = Object.values(margins).some((value) => value > 0.001)

  const setSide = (side: Side, value: number) => {
    setMessage('')
    setMargins((current) => ({ ...current, [side]: Math.max(0, Math.min(1 - MIN_REMAINING - current[OPPOSITE[side]], value)) }))
  }

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const y = (event.clientY - box.top) / box.height
    setSide(drag.current, drag.current === 'top' ? y : drag.current === 'bottom' ? 1 - y : drag.current === 'left' ? x : 1 - x)
  }

  const detect = async () => {
    if (!selected || job.current) return
    const controller = new AbortController()
    job.current = controller
    setBusy('cari')
    setError('')
    setMessage('')
    try {
      const { doc } = selected.session
      const found: Margins[] = []
      const pages = scope === 'ini' ? [page] : Array.from({ length: total }, (_, index) => index + 1)
      for (const number of pages) {
        const { canvas } = await renderPdfCanvas(await doc.getPage(number), 700, controller.signal)
        const image = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height)
        const result = image && contentMargins(image)
        if (result) found.push(result)
        canvas.width = 0
        canvas.height = 0
      }
      if (!found.length) setMessage('Halaman ini kosong, jadi tidak ada margin yang bisa dikenali.')
      else {
        const next = commonMargins(found)
        setMargins(next)
        setMessage(Object.values(next).some((value) => value > 0.005)
          ? scope === 'ini' ? 'Margin halaman ini sudah dikenali.' : 'Potongan disetel ke batas yang aman untuk isi semua halaman.'
          : 'Isi halaman sudah sampai ke tepi. Tidak ada margin kosong yang bisa dipotong.')
      }
    } catch {
      if (!controller.signal.aborted) setError('Margin belum bisa dikenali. Atur garisnya secara manual.')
    } finally {
      job.current = null
      setBusy(null)
    }
  }

  const save = async () => {
    if (!selected || !cropped) return
    setBusy('simpan')
    setError('')
    try {
      if (!await confirmSignedPdfChange(selected.file)) return
      const targets = scope === 'ini' ? [page - 1] : Array.from({ length: total }, (_, index) => index)
      const output = await cropPdf(selected.bytes, new Map(targets.map((index) => [index, margins])))
      downloadBlob(pdfBlob(output), `${baseName(selected.file.name)}-dipotong.pdf`)
      trackDownload('potong-margin-pdf')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'PDF belum bisa dipotong.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label="Pilih PDF" onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">Membuka PDF…</Status>}
      {selected && (
        <>
          <PickedFile file={selected.file} detail={`${total} halaman`} disabled={!!busy} onChange={() => { clear(); setPage(1); setMargins(NO_MARGINS); setMessage(''); setError('') }} />
          <SignedPdfNotice source={selected.file} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Halaman yang dilihat">
              <select className={inputClass} value={page} onChange={(event) => setPage(Number(event.target.value))}>
                {Array.from({ length: total }, (_, index) => <option key={index} value={index + 1}>Halaman {index + 1}</option>)}
              </select>
            </Field>
            <div>
              <p className="mb-1 text-xs font-medium text-muted">Terapkan ke</p>
              <Choice value={scope} options={[['semua', 'Semua halaman'], ['ini', 'Halaman ini']]} onChange={setScope} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!!busy} onClick={() => void detect()} className="h-10 rounded-xl bg-gold-soft px-4 text-sm font-semibold text-gold disabled:opacity-40">
              {busy === 'cari' ? 'Mencari margin…' : 'Kenali margin otomatis'}
            </button>
            <button type="button" disabled={!cropped} onClick={() => { setMargins(NO_MARGINS); setMessage('') }} className="h-10 rounded-xl px-4 text-sm text-ink-soft ring-1 ring-line disabled:opacity-40">Atur ulang</button>
          </div>
          {message && <Status tone="info">{message}</Status>}
          <div aria-label="Area potong" className="relative mx-auto w-full max-w-xl select-none bg-white ring-1 ring-line"
            style={ratio ? { maxWidth: `min(100%, 36rem, ${ratio * 70}dvh)` } : undefined}
            onPointerMove={move} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
            <PdfToolPreview key={page} doc={selected.session.doc} number={page} onRatio={setRatio} />
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/45"
              style={{ clipPath: `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${margins.left * 100}% ${margins.top * 100}%, ${100 - margins.right * 100}% ${margins.top * 100}%, ${100 - margins.right * 100}% ${100 - margins.bottom * 100}%, ${margins.left * 100}% ${100 - margins.bottom * 100}%, ${margins.left * 100}% ${margins.top * 100}%)` }} />
            <div className="absolute overflow-visible outline-2 outline-gold"
              style={{ top: `${margins.top * 100}%`, left: `${margins.left * 100}%`, right: `${margins.right * 100}%`, bottom: `${margins.bottom * 100}%` }}>
              {(Object.keys(SIDES) as Side[]).map((side) => (
                <div key={side} role="presentation" data-crop={side} className={cx('absolute touch-none', SIDES[side].handle)}
                  onPointerDown={(event) => {
                    event.preventDefault()
                    drag.current = side
                    event.currentTarget.parentElement?.parentElement?.setPointerCapture(event.pointerId)
                  }}>
                  <span className={cx('absolute top-1/2 left-1/2 -translate-1/2 rounded-full bg-gold ring-2 ring-surface', side === 'top' || side === 'bottom' ? 'h-2 w-9' : 'h-9 w-2')} />
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(Object.keys(SIDES) as Side[]).map((side) => (
              <Field key={side} label={`${SIDES[side].label} (%)`}>
                <NumberInput min={0} max={90} step={0.5} value={Number((margins[side] * 100).toFixed(1))} onChange={(value) => setSide(side, value / 100)} />
              </Field>
            ))}
          </div>
          <Status tone="info">Bagian yang dipotong hanya disembunyikan dan masih tersimpan di dalam berkas. Untuk data rahasia, gunakan Sensor PDF.</Status>
          <ActionButton busy={busy === 'simpan'} busyLabel="Memotong…" disabled={!cropped || busy === 'cari'} onClick={() => void save()}>Potong dan unduh PDF</ActionButton>
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
