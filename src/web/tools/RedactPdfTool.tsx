import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { plural, t } from '../../i18n'
import { downloadBlob, pdfBlob } from '../../core/download'
import type { Redaction } from '../../core/redactPdf'
import { trackDownload } from '../../site/analytics'
import { PdfToolPreview, useToolPdf } from './PdfToolPreview'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, DropZone, Field, Status, ToolBody, inputClass } from './ToolUi'

type Point = { x: number; y: number }

function rectangle(start: Point, end: Point): Redaction {
  return { left: Math.min(start.x, end.x), top: Math.min(start.y, end.y), right: Math.max(start.x, end.x), bottom: Math.max(start.y, end.y) }
}

export default function RedactPdfTool() {
  const { selected, opening, error: openError, open, clear } = useToolPdf()
  const [page, setPage] = useState(1)
  const [previewRatio, setPreviewRatio] = useState<number | null>(null)
  const [areas, setAreas] = useState<Record<number, Redaction[]>>({})
  const [draft, setDraft] = useState<Redaction | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const start = useRef<Point | null>(null)
  const job = useRef<AbortController | null>(null)
  useEffect(() => () => job.current?.abort(), [])

  const count = Object.values(areas).reduce((total, list) => total + list.length, 0)
  const current = areas[page] ?? []
  const total = selected?.session.doc.numPages ?? 0

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)),
      y: Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)),
    }
  }

  const changePage = (number: number) => {
    start.current = null
    setDraft(null)
    setPreviewRatio(null)
    setPage(number)
  }

  const save = async () => {
    if (!selected || !count || job.current) return
    const controller = new AbortController()
    job.current = controller
    setBusy(true)
    setError('')
    setSaved(false)
    try {
      if (!await confirmSignedPdfChange(selected.file, controller.signal)) return
      const { redactPdf } = await import('../../core/redactPdf')
      const data = await redactPdf(selected.session.doc, areas, controller.signal,
        (page, total) => setProgress(t(`Menyensor halaman ${page}/${total}…`, `Redacting page ${page}/${total}…`)))
      controller.signal.throwIfAborted()
      downloadBlob(pdfBlob(data), `${selected.file.name.replace(/\.pdf$/i, '')}-${t('disensor', 'redacted')}.pdf`)
      trackDownload('redact-pdf')
      setSaved(true)
    } catch {
      if (!controller.signal.aborted) setError(t('PDF yang disensor belum bisa dibuat.', 'The redacted PDF could not be created.'))
    } finally {
      job.current = null
      setBusy(false)
      setProgress('')
    }
  }

  return (
    <ToolBody>
      {!selected && !opening && <DropZone accept="application/pdf,.pdf" label={t('Pilih PDF yang akan disensor', 'Choose a PDF to redact')} onFiles={(files) => void open(files)} />}
      {opening && <Status tone="info">{t('Membuka PDF…', 'Opening PDF…')}</Status>}
      {selected && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 truncate text-sm font-medium">{selected.file.name}</p>
            <button type="button" disabled={busy} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline"
              onClick={() => { clear(); changePage(1); setAreas({}); setSaved(false); setError('') }}>{t('Ganti PDF', 'Change PDF')}</button>
          </div>
          <SignedPdfNotice source={selected.file} />
          <div className="flex items-end gap-2">
            <div className="max-w-60 flex-1">
              <Field label={t('Halaman', 'Page')}>
                <select value={page} disabled={busy} className={inputClass} onChange={(event) => changePage(Number(event.target.value))}>
                  {Array.from({ length: total }, (_, index) => (
                    <option key={index} value={index + 1}>{t('Halaman ', 'Page ')}{index + 1}{areas[index + 1]?.length ? t(` · ${areas[index + 1].length} area`, ` · ${areas[index + 1].length} ${plural(areas[index + 1].length, 'area')}`) : ''}</option>
                  ))}
                </select>
              </Field>
            </div>
            <button type="button" disabled={busy || !current.length} className="min-h-10 rounded-xl px-3 text-sm text-gold ring-1 ring-line disabled:opacity-40"
              onClick={() => { setAreas((previous) => ({ ...previous, [page]: previous[page].slice(0, -1) })); setSaved(false) }}>
              {t('Urungkan area terakhir', 'Undo last area')}
            </button>
          </div>
          <p className="text-sm text-muted">{t('Tarik kotak untuk menutup data. Pastikan seluruh teks atau gambar sensitif tertutup.', 'Drag a box over the information. Make sure all sensitive text or images are covered.')}</p>
          <div aria-label={t('Area pemilihan sensor', 'Redaction area')} className="relative mx-auto w-full max-w-2xl touch-none select-none overflow-hidden bg-surface ring-1 ring-line"
            style={previewRatio ? { maxWidth: `min(100%, 42rem, ${previewRatio * 70}dvh)` } : undefined}
            onPointerDown={(event) => {
              if (busy || event.button !== 0 || !event.currentTarget.querySelector('canvas[data-ready=true]')) return
              start.current = point(event)
              event.currentTarget.setPointerCapture(event.pointerId)
              setDraft(rectangle(start.current, start.current))
            }}
            onPointerMove={(event) => {
              if (start.current) setDraft(rectangle(start.current, point(event)))
            }}
            onPointerUp={(event) => {
              if (!start.current) return
              const area = rectangle(start.current, point(event))
              start.current = null
              setDraft(null)
              if (area.right - area.left < 0.003 || area.bottom - area.top < 0.003) return
              setAreas((previous) => ({ ...previous, [page]: [...(previous[page] ?? []), area] }))
              setSaved(false)
            }}
            onPointerCancel={() => { start.current = null; setDraft(null) }}>
            <PdfToolPreview key={page} doc={selected.session.doc} number={page} onRatio={setPreviewRatio} />
            {[...current, ...(draft ? [draft] : [])].map((area, index) => (
              <div key={index} aria-hidden className="pointer-events-none absolute bg-black"
                style={{ left: `${area.left * 100}%`, top: `${area.top * 100}%`, width: `${(area.right - area.left) * 100}%`,
                  height: `${(area.bottom - area.top) * 100}%` }} />
            ))}
          </div>
          <Status tone="info">
            {t('Hasil sensor berisi halaman gambar. Teks, tautan, dan formulir dari PDF sumber tidak ikut tersimpan.', 'The redacted result contains page images. Text, links, and forms from the source PDF are not saved in it.')}
          </Status>
          <ActionButton busy={busy} busyLabel={progress || t('Menyiapkan sensor…', 'Preparing redaction…')} disabled={!count} onClick={() => void save()}>
            {t('Unduh PDF disensor (', 'Download redacted PDF (')}{count}{t(' area)', ` ${plural(count, 'area')})`)}
          </ActionButton>
          {busy && <button type="button" onClick={() => job.current?.abort()} className="min-h-10 shrink-0 text-sm font-medium text-gold hover:underline">{t('Batalkan sensor', 'Stop redacting')}</button>}
          {saved && <Status tone="ok">{t('PDF yang sudah disensor berhasil dibuat.', 'The redacted PDF has been created.')}</Status>}
        </>
      )}
      {(error || openError) && <Status tone="error">{error || openError}</Status>}
    </ToolBody>
  )
}
