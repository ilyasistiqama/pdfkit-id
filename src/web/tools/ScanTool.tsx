import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, ChevronLeft, ChevronRight, RotateCw, Trash2, X } from 'lucide-react'
import { pagesText, plural, t } from '../../i18n'
import { isConvex, type Quad, type ScanFilter } from '../../core/docScan'
import { downloadBlob, pdfBlob } from '../../core/download'
import { newId } from '../../core/id'
import { imagesToPdf } from '../../core/pdfOps'
import { PHOTO_ACCEPT } from '../../core/photoInput'
import { FULL_PHOTO, renderScan, scanFromFile, scanFromVideo, type ScanSource } from '../../core/scanPage'
import { trackDownload } from '../../site/analytics'
import { ActionButton, Choice, DropZone, Status, ToolBody } from './ToolUi'
import { cx } from '../ui'

type Page = ScanSource & { id: string; sourceUrl: string; filter: ScanFilter; rotation: number; result: Blob | null; resultUrl: string; failed: boolean }

const CORNERS = [t('kiri atas', 'top left'), t('kanan atas', 'top right'), t('kanan bawah', 'bottom right'), t('kiri bawah', 'bottom left')]
const FILTERS = [['clean', t('Bersih', 'Clean')], ['original', t('Warna asli', 'Original color')], ['black-white', t('Hitam putih', 'Black and white')]] as const

function cameraMessage(error: unknown) {
  const name = (error as { name?: string } | null)?.name
  if (name === 'NotAllowedError') return t('Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau pilih foto dari galeri.', 'Camera access was denied. Allow the camera in your browser settings, or choose photos from your gallery.')
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return t('Kamera tidak ditemukan. Pilih foto dari galeri.', 'No camera found. Choose photos from your gallery.')
  if (name === 'NotReadableError') return t('Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi.', 'Another app is using the camera. Close that app and try again.')
  return t('Kamera belum bisa dibuka. Pilih foto dari galeri.', 'The camera could not be opened. Choose photos from your gallery.')
}

function CameraView({ count, onShot, onClose, onError }: { count: number; onShot: (source: ScanSource) => void; onClose: () => void; onError: (message: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const failed = useRef(onError)
  failed.current = onError

  useEffect(() => {
    let stream: MediaStream | null = null
    let current = true
    const stop = () => stream?.getTracks().forEach((track) => track.stop())
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error(t('kamera tidak didukung', 'camera not supported'))
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1440 } } })
        if (!current || !video.current) return stop()
        video.current.srcObject = stream
        await video.current.play()
        if (current) setReady(true)
      } catch (error) {
        stop()
        if (current) failed.current(cameraMessage(error))
      }
    })()
    return () => {
      current = false
      stop()
    }
  }, [])

  const shoot = async () => {
    if (!video.current || busy) return
    setBusy(true)
    try {
      onShot(await scanFromVideo(video.current))
    } catch (error) {
      onError(error instanceof Error ? error.message : t('Foto belum bisa diambil.', 'The photo could not be taken.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-label={t('Kamera', 'Camera')} className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-sm">{ready ? t('Usahakan keempat sudut kertas terlihat', 'Try to keep all four corners of the paper in view') : t('Membuka kamera…', 'Opening camera…')}</p>
        <button type="button" aria-label={t('Tutup kamera', 'Close camera')} onClick={onClose} className="grid size-10 place-items-center rounded-full bg-white/15"><X className="size-5" /></button>
      </div>
      <video ref={video} playsInline muted className="min-h-0 w-full flex-1 object-contain" />
      <div className="grid grid-cols-3 items-center px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <span className="text-sm">{count ? pagesText(count) : ''}</span>
        <button type="button" aria-label={t('Ambil foto', 'Take photo')} disabled={!ready || busy} onClick={() => void shoot()}
          className="mx-auto size-18 rounded-full border-4 border-white bg-white/30 active:bg-white disabled:opacity-40" />
        <button type="button" onClick={onClose} disabled={!count} className="justify-self-end rounded-full bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-40">{t('Selesai', 'Done')}</button>
      </div>
    </section>
  )
}

function CornerEditor({ page, onChange }: { page: Page; onChange: (quad: Quad) => void }) {
  const [draft, setDraft] = useState<Quad | null>(null)
  const area = useRef<HTMLDivElement>(null)
  const active = useRef<number | null>(null)
  const quad = draft ?? page.quad

  const moved = (index: number, x: number, y: number) => {
    const next = quad.map((point, position) => position === index ? { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) } : point) as Quad
    return isConvex(next) ? next : quad
  }
  const finish = () => {
    if (active.current === null) return
    active.current = null
    if (draft) onChange(draft)
    setDraft(null)
  }

  return (
    <div ref={area} className="relative mx-auto w-full touch-none select-none" style={{ maxWidth: `min(100%, ${page.ratio * 60}dvh)` }}
      onPointerMove={(event) => {
        const box = area.current?.getBoundingClientRect()
        if (active.current === null || !box) return
        setDraft(moved(active.current, (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height))
      }}
      onPointerUp={finish} onPointerCancel={finish}>
      <img src={page.sourceUrl} alt={t('Foto asli', 'Original photo')} draggable={false} className="block w-full rounded-lg" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-0 size-full">
        <path fillRule="evenodd" fill="rgb(0 0 0 / 0.45)" d={`M0 0H100V100H0Z M${quad.map(({ x, y }) => `${x * 100} ${y * 100}`).join(' L')}Z`} />
        <polygon points={quad.map(({ x, y }) => `${x * 100},${y * 100}`).join(' ')} fill="none" stroke="var(--gold)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      </svg>
      {quad.map((point, index) => (
        <button key={index} type="button" aria-label={t(`Sudut ${CORNERS[index]}`, `${CORNERS[index]} corner`)} data-corner={index}
          className="absolute grid size-11 -translate-1/2 cursor-move touch-none place-items-center"
          style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
          onPointerDown={(event) => {
            active.current = index
            area.current?.setPointerCapture(event.pointerId)
          }}
          onKeyDown={(event) => {
            const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[event.key]
            if (!step) return
            event.preventDefault()
            onChange(moved(index, point.x + step[0] * 0.005, point.y + step[1] * 0.005))
          }}>
          <span className="size-5 rounded-full bg-gold ring-3 ring-white" />
        </button>
      ))}
    </div>
  )
}

export default function ScanTool() {
  const [pages, setPages] = useState<Page[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [camera, setCamera] = useState(false)
  const [layout, setLayout] = useState<'a4' | 'auto'>('a4')
  const [reading, setReading] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const urls = useRef(new Set<string>())
  const versions = useRef(new Map<string, number>())
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), [])

  const makeUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob)
    urls.current.add(url)
    return url
  }
  const dropUrl = (url: string) => {
    if (url) URL.revokeObjectURL(url)
    urls.current.delete(url)
  }

  const process = async (page: Page) => {
    const version = (versions.current.get(page.id) ?? 0) + 1
    versions.current.set(page.id, version)
    let result: Blob | null = null
    try {
      result = await renderScan(page.blob, page.quad, page.filter, page.rotation)
    } catch {
      // Halaman ditandai gagal di bawah; halaman lain tetap berjalan.
    }
    // Hanya hasil dari pengaturan terbaru yang dipakai.
    if (versions.current.get(page.id) !== version) return
    const resultUrl = result ? makeUrl(result) : ''
    setPages((current) => current.map((item) => {
      if (item.id !== page.id) return item
      dropUrl(item.resultUrl)
      return { ...item, result, resultUrl, failed: !result }
    }))
  }

  const add = (source: ScanSource) => {
    const page: Page = { ...source, id: newId(), sourceUrl: makeUrl(source.blob), filter: pages.at(-1)?.filter ?? 'clean', rotation: 0, result: null, resultUrl: '', failed: false }
    setPages((current) => [...current, page])
    setActiveId(page.id)
    void process(page)
  }

  const addFiles = async (files: File[]) => {
    setError('')
    const failures: string[] = []
    for (const [index, file] of files.entries()) {
      setReading(t(`Mencari tepi kertas ${index + 1}/${files.length}…`, `Finding paper edges ${index + 1}/${files.length}…`))
      try {
        add(await scanFromFile(file))
      } catch (cause) {
        failures.push(`${file.name}: ${cause instanceof Error ? cause.message : t('foto gagal dibaca.', '{<:photo|photos} could not be read.')}`)
      }
    }
    setReading('')
    setError(failures.join(' '))
  }

  const update = (page: Page, change: Partial<Page>) => {
    const next = { ...page, ...change, result: null }
    setPages((current) => current.map((item) => (item.id === page.id ? { ...item, ...change, result: null } : item)))
    void process(next)
  }

  const remove = (page: Page) => {
    const index = pages.indexOf(page)
    versions.current.set(page.id, Infinity)
    dropUrl(page.sourceUrl)
    dropUrl(page.resultUrl)
    setPages((current) => current.filter((item) => item.id !== page.id))
    setActiveId(pages[index + 1]?.id ?? pages[index - 1]?.id ?? null)
  }

  const shift = (page: Page, offset: number) => setPages((current) => {
    const from = current.findIndex((item) => item.id === page.id)
    const to = from + offset
    if (to < 0 || to >= current.length) return current
    const next = [...current]
    next.splice(to, 0, ...next.splice(from, 1))
    return next
  })

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const files = pages.map((page, index) => new File([page.result!], `${t('halaman', 'page')}-${index + 1}.jpg`, { type: 'image/jpeg' }))
      const output = await imagesToPdf(files, { layout, margin: 0 }, t('Hasil scan', 'Scan result'))
      const now = new Date()
      const stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
      downloadBlob(pdfBlob(output), `scan-${stamp}.pdf`)
      trackDownload('scan-document')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('PDF belum bisa dibuat.', 'The PDF could not be created.'))
    } finally {
      setBusy(false)
    }
  }

  const closeCamera = useCallback(() => setCamera(false), [])
  const failCamera = useCallback((message: string) => { setCamera(false); setError(message) }, [])
  const active = pages.find((page) => page.id === activeId)
  const waiting = pages.some((page) => !page.result && !page.failed)

  return (
    <ToolBody>
      <button type="button" onClick={() => { setError(''); setCamera(true) }}
        className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-ink font-medium text-on-ink">
        <Camera className="size-5" strokeWidth={1.8} /> {pages.length ? t('Foto halaman berikutnya', 'Photograph the next page') : t('Buka kamera', 'Open camera')}
      </button>
      <DropZone accept={PHOTO_ACCEPT} multiple compact={pages.length > 0} label={pages.length ? t('Tambah dari galeri', 'Add from gallery') : t('Atau pilih foto dari galeri', 'Or choose photos from your gallery')}
        hint={t('Bisa beberapa foto sekaligus', 'You can choose several photos at once')} onFiles={(files) => void addFiles(files)} />
      {camera && <CameraView count={pages.length} onShot={add} onClose={closeCamera} onError={failCamera} />}
      {reading && <Status tone="info">{reading}</Status>}

      {pages.length > 0 && (
        <ul className="flex gap-2 overflow-x-auto p-1">
          {pages.map((page, index) => (
            <li key={page.id}>
              <button type="button" aria-label={t(`Halaman scan ${index + 1}`, `Scanned page ${index + 1}`)} aria-pressed={page.id === activeId} data-scan-ready={Boolean(page.result)} onClick={() => setActiveId(page.id)}
                className={cx('relative flex h-28 w-20 items-center justify-center overflow-hidden rounded-lg bg-sunken', page.id === activeId ? 'ring-2 ring-gold' : 'ring-1 ring-line')}>
                {page.resultUrl ? <img src={page.resultUrl} alt="" className="max-h-full max-w-full" /> : <span className="text-xs text-muted">{page.failed ? t('Gagal', 'Failed') : '…'}</span>}
                <span className="absolute bottom-1 left-1 rounded bg-ink px-1.5 text-xs text-on-ink">{index + 1}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {active && (
        <div className="space-y-3 rounded-2xl bg-surface p-3 ring-1 ring-line">
          <div className="flex flex-wrap items-center gap-1">
            <p className="mr-auto text-sm font-medium">{t('Halaman ', 'Page ')}{pages.indexOf(active) + 1}</p>
            {([[t('Majukan halaman scan', 'Move scanned page earlier'), ChevronLeft, () => shift(active, -1)], [t('Mundurkan halaman scan', 'Move scanned page later'), ChevronRight, () => shift(active, 1)],
              [t('Putar halaman scan', 'Rotate scanned page'), RotateCw, () => update(active, { rotation: (active.rotation + 90) % 360 })], [t('Hapus halaman scan', 'Delete scanned page'), Trash2, () => remove(active)]] as const).map(([label, Icon, action]) => (
              <button key={label} type="button" aria-label={label} title={label} onClick={action} className="grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-sunken"><Icon className="size-4" /></button>
            ))}
          </div>
          {!active.detected && <Status tone="info">{t('Tepi kertas belum dikenali. Geser keempat titik ke sudut kertas.', 'The paper edges were not found. Drag the four dots to the corners of the paper.')}</Status>}
          <Choice value={active.filter} options={FILTERS} onChange={(filter) => update(active, { filter })} />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="px-4 py-3">
              <CornerEditor key={active.id} page={active} onChange={(quad) => update(active, { quad, detected: true })} />
              <button type="button" onClick={() => update(active, { quad: FULL_PHOTO, detected: true })} className="mt-2 min-h-10 text-sm font-medium text-gold hover:underline">{t('Pakai seluruh foto', 'Use the whole photo')}</button>
            </div>
            <div className="grid min-h-40 place-items-center rounded-lg bg-sunken p-3">
              {active.resultUrl ? <img src={active.resultUrl} alt={t('Hasil scan', 'Scan result')} className={cx('max-h-[60dvh] max-w-full shadow', !active.result && 'opacity-50')} />
                : <p className="text-sm text-muted">{active.failed ? t('Halaman ini gagal diproses. Hapus lalu foto ulang.', 'This page could not be processed. Delete it and take the photo again.') : t('Meluruskan…', 'Straightening…')}</p>}
            </div>
          </div>
        </div>
      )}

      {pages.length > 0 && (
        <>
          <Choice value={layout} options={[['a4', t('Halaman A4', 'A4 pages')], ['auto', t('Ikuti ukuran kertas', 'Match paper size')]]} onChange={setLayout} />
          <ActionButton busy={busy || waiting} busyLabel={waiting ? t('Meluruskan halaman…', 'Straightening pages…') : t('Membuat PDF…', 'Creating PDF…')} disabled={pages.some((page) => page.failed)} onClick={() => void save()}>
            {t('Buat PDF (', 'Create PDF (')}{pages.length}{t(' halaman)', ` ${plural(pages.length, 'page')})`)}
          </ActionButton>
        </>
      )}
      {error && <Status tone="error">{error}</Status>}
    </ToolBody>
  )
}
