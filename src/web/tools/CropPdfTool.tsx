import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { pagesText, t } from '../../i18n'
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
  top: { label: t('Atas', 'Top'), handle: 'inset-x-0 top-0 h-6 -translate-y-1/2 cursor-ns-resize' },
  bottom: { label: t('Bawah', 'Bottom'), handle: 'inset-x-0 bottom-0 h-6 translate-y-1/2 cursor-ns-resize' },
  left: { label: t('Kiri', 'Left'), handle: 'inset-y-0 left-0 w-6 -translate-x-1/2 cursor-ew-resize' },
  right: { label: t('Kanan', 'Right'), handle: 'inset-y-0 right-0 w-6 translate-x-1/2 cursor-ew-resize' },
}
const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

export default function CropPdfTool() {
  const { selected, opening, error: openError, open, clear } = useToolPdf()
  const [page, setPage] = useState(1)
  const [margins, setMargins] = useState<Margins>(NO_MARGINS)
  const [scope, setScope] = useState<'all' | 'current'>('all')
  const [ratio, setRatio] = useState<number | null>(null)
  const [busy, setBusy] = useState<'detecting' | 'saving' | null>(null)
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
    setBusy('detecting')
    setError('')
    setMessage('')
    try {
      const { doc } = selected.session
      const found: Margins[] = []
      const pages = scope === 'current' ? [page] : Array.from({ length: total }, (_, index) => index + 1)
      for (const number of pages) {
        const { canvas } = await renderPdfCanvas(await doc.getPage(number), 700, controller.signal)
        const image = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height)
        const result = image && contentMargins(image)
        if (result) found.push(result)
        canvas.width = 0
        canvas.height = 0
      }
      if (!found.length) setMessage(t('Halaman ini kosong, jadi tidak ada margin yang bisa dikenali.', 'This page is empty, so there are no margins to detect.'))
      else {
        const next = commonMargins(found)
        setMargins(next)
        setMessage(Object.values(next).some((value) => value > 0.005)
          ? scope === 'current' ? t('Margin halaman ini sudah dikenali.', 'The margins of this page have been detected.') : t('Potongan disetel ke batas yang aman untuk isi semua halaman.', 'The crop is set to a limit that is safe for the content of every page.')
          : t('Isi halaman sudah sampai ke tepi. Tidak ada margin kosong yang bisa dipotong.', 'The content already reaches the edges. There are no empty margins to crop.'))
      }
    } catch {
      if (!controller.signal.aborted) setError(t('Margin belum bisa dikenali. Atur garisnya secara manual.', 'The margins could not be detected. Set the lines by hand.'))
    } finally {
      job.current = null
      setBusy(null)
    }
  }

  const save = async () => {
    if (!selected || !cropped) return
    setBusy('saving')
    setError('')
    try {
      if (!await confirmSignedPdfChange(selected.file)) return
      const targets = scope === 'current' ? [page - 1] : Array.from({ length: total }, (_, index) => index)
      const output = await cropPdf(selected.bytes, new Map(targets.map((index) => [index, margins])))
      downloadBlob(pdfBlob(output), `${baseName(selected.file.name)}-${t('dipotong', 'cropped')}.pdf`)
      trackDownload('crop-pdf')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('PDF belum bisa dipotong.', 'The PDF could not be cropped.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label={t('Pilih PDF', 'Choose PDF')} onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">{t('Membuka PDF…', 'Opening PDF…')}</Status>}
      {selected && (
        <>
          <PickedFile file={selected.file} detail={pagesText(total)} disabled={!!busy} onChange={() => { clear(); setPage(1); setMargins(NO_MARGINS); setMessage(''); setError('') }} />
          <SignedPdfNotice source={selected.file} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('Halaman yang dilihat', 'Page shown')}>
              <select className={inputClass} value={page} onChange={(event) => setPage(Number(event.target.value))}>
                {Array.from({ length: total }, (_, index) => <option key={index} value={index + 1}>{t('Halaman ', 'Page ')}{index + 1}</option>)}
              </select>
            </Field>
            <div>
              <p className="mb-1 text-xs font-medium text-muted">{t('Terapkan ke', 'Apply to')}</p>
              <Choice value={scope} options={[['all', t('Semua halaman', 'All pages')], ['current', t('Halaman ini', 'This page')]]} onChange={setScope} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!!busy} onClick={() => void detect()} className="h-10 rounded-xl bg-gold-soft px-4 text-sm font-semibold text-gold disabled:opacity-40">
              {busy === 'detecting' ? t('Mencari margin…', 'Looking for margins…') : t('Kenali margin otomatis', 'Detect margins automatically')}
            </button>
            <button type="button" disabled={!cropped} onClick={() => { setMargins(NO_MARGINS); setMessage('') }} className="h-10 rounded-xl px-4 text-sm text-ink-soft ring-1 ring-line disabled:opacity-40">{t('Atur ulang', 'Reset')}</button>
          </div>
          {message && <Status tone="info">{message}</Status>}
          <div aria-label={t('Area potong', 'Crop area')} className="relative mx-auto w-full max-w-xl select-none bg-white ring-1 ring-line"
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
          <Status tone="info">{t('Bagian yang dipotong hanya disembunyikan dan masih tersimpan di dalam berkas. Untuk data rahasia, gunakan Sensor PDF.', 'Cropped parts are only hidden and still stored in the file. For private information, use Redact PDF.')}</Status>
          <ActionButton busy={busy === 'saving'} busyLabel={t('Memotong…', 'Cropping…')} disabled={!cropped || busy === 'detecting'} onClick={() => void save()}>{t('Potong dan unduh PDF', 'Crop and download PDF')}</ActionButton>
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
