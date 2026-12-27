import { consentNeeded } from '../../site/consent'
import { OPEN_PRIVACY_SETTINGS } from '../../site/privacyPreferences'
import { useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Minus,
  PenLine,
  Plus,
  Redo2,
  Stamp,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { SignatureImage } from '../../core/image'
import type { SignRect } from '../../core/geometry'
import { symbolShapes } from '../../core/marks'
import type { Mark, Placement, Signature } from '../../core/types'
import { PdfViewer, type ViewerHandle } from './PdfViewer'
import { SignatureStudio } from './SignatureStudio'
import { InitialsPanel, type InitialsOptions } from './InitialsPanel'
import { MarkPanel, type MarkSettings } from './MarkPanel'
import { StampPanel, type StampSettings } from './StampPanel'
import { ResultBar } from './ResultBar'
import { SignedPdfNotice } from '../tools/SignedPdfNotice'
import { ConfirmDialog } from './ConfirmDialog'
import { Modal } from './Modal'
import { btnIcon, btnPrimary, card, cx } from '../ui'
import { href } from '../../site/site'
import { TOOLS } from '../../site/routes'

const RELATED_TOOLS = TOOLS.filter((tool) =>
  ['gabung-pdf', 'kompres-pdf', 'kunci-pdf', 'tanda-tangan-massal'].includes(tool.slug),
)

export type PanelTab = 'ttd' | 'teks' | 'stempel'

const PANELS: Record<PanelTab, { label: string; icon: typeof PenLine; verb: string }> = {
  ttd: { label: 'Tanda tangan', icon: PenLine, verb: 'ditandatangani' },
  teks: { label: 'Teks & centang', icon: Type, verb: 'diisi' },
  stempel: { label: 'Stempel', icon: Stamp, verb: 'distempel' },
}
const PANEL_TABS = Object.keys(PANELS) as PanelTab[]

interface Props {
  tab: PanelTab
  onTab: (tab: PanelTab) => void
  markSettings: MarkSettings
  onMarkSettings: (settings: MarkSettings) => void
  armed: Mark | null
  onArm: (mark: Mark | null) => void
  onPlaceAt: (page: number, x: number, y: number) => void
  onEditText: (text: string) => void
  onEditStart: () => void
  onEditEnd: () => void
  stampSettings: StampSettings
  onStampSettings: (settings: StampSettings) => void
  selectedStampId: string | null
  onSelectStamp: (id: string) => void
  onAddStamp: (image: SignatureImage, place: boolean) => void
  onPlaceStamp: () => void
  onApplyInitials: (options: InitialsOptions) => void
  applyingInitials: boolean
  onDeleteGroup: (group: string) => void
  onUnlinkGroup: (group: string) => void
  doc: PDFDocumentProxy
  fileName: string
  bytes: Uint8Array | null
  zoom: number
  activePage: number
  onZoom: (zoom: number) => void
  onBack: () => void
  signatures: Signature[]
  selectedSignatureId: string | null
  persistSignatures: boolean
  canPersistSignatures: boolean
  savedCopyNeedsReview: boolean
  onTogglePersist: (value: boolean) => void
  onSelectSignature: (id: string) => void
  onAddSignature: (image: SignatureImage, place: boolean) => void
  onRemoveSignature: (id: string) => void
  placements: Placement[]
  selectedPlacementId: string | null
  onSelectPlacement: (id: string | null) => void
  onChangePlacement: (id: string, rect: SignRect) => void
  onDragStart: () => void
  onDragEnd: () => void
  onDeletePlacement: (id: string) => void
  onActivePage: (page: number) => void
  onPlace: () => void
  onExport: () => void
  exporting: boolean
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}

export function Workspace(props: Props) {
  const [sheet, setSheet] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const viewerRef = useRef<ViewerHandle>(null)

  const jumpTo = (page: number) => {
    const next = Math.max(0, Math.min(props.doc.numPages - 1, page))
    viewerRef.current?.scrollToPage(next)
    props.onActivePage(next)
  }

  const requestClose = () => {
    if (props.placements.length > 0) setConfirmLeave(true)
    else props.onBack()
  }

  const signatures = props.signatures.filter(({ kind }) => kind !== 'stempel')
  const stamps = props.signatures.filter(({ kind }) => kind === 'stempel')
  const selectedMark = props.placements.find(({ id }) => id === props.selectedPlacementId)?.mark ?? null
  // Satu baris untuk tiap grup paraf supaya daftar tetap pendek pada dokumen tebal.
  const rows = props.placements.filter((item, index, all) => !item.group || all.findIndex(({ group }) => group === item.group) === index)
  const describe = (placement: Placement) => {
    if (placement.group) return `Paraf · ${props.placements.filter(({ group }) => group === placement.group).length} halaman`
    const { mark } = placement
    const name = mark ? (mark.kind === 'teks' ? `“${mark.text.trim().split('\n')[0] || 'kosong'}”` : symbolShapes[mark.kind].label)
      : stamps.some(({ id }) => id === placement.signatureId) ? 'Stempel' : 'Tanda tangan'
    return `${name} · hal. ${placement.pageIndex + 1}`
  }

  const buildPanel = (closeSheet: () => void) => (
    <>
      {props.tab === 'teks' && (
        <MarkPanel settings={props.markSettings} onSettings={props.onMarkSettings} selected={selectedMark} armed={props.armed}
          onArm={(mark) => { props.onArm(mark); if (mark) closeSheet() }}
          onEditText={props.onEditText} onEditStart={props.onEditStart} onEditEnd={props.onEditEnd} onDeselect={() => props.onSelectPlacement(null)} />
      )}
      {props.tab === 'stempel' && (
        <StampPanel stamps={stamps} selectedId={props.selectedStampId} activePage={props.activePage + 1} settings={props.stampSettings}
          onSettings={props.onStampSettings} onSelect={props.onSelectStamp} onRemove={props.onRemoveSignature}
          onAdd={(image, place) => { props.onAddStamp(image, place); if (place) closeSheet() }}
          onPlace={() => { props.onPlaceStamp(); closeSheet() }} />
      )}
      {props.tab === 'ttd' && <>
        <SignatureStudio
          signatures={signatures}
          selectedId={props.selectedSignatureId}
          activePage={props.activePage + 1}
          persist={props.persistSignatures}
          canPersist={props.canPersistSignatures}
          savedCopyNeedsReview={props.savedCopyNeedsReview}
          onTogglePersist={props.onTogglePersist}
          onSelect={props.onSelectSignature}
          onAdd={(image, place) => { props.onAddSignature(image, place); if (place) closeSheet() }}
          onRemove={props.onRemoveSignature}
          onPlace={() => { props.onPlace(); closeSheet() }}
        />
        {props.selectedSignatureId && props.doc.numPages > 1 && (
          <InitialsPanel pages={props.doc.numPages} busy={props.applyingInitials} onApply={(options) => { props.onApplyInitials(options); closeSheet() }} />
        )}
      </>}

      {rows.length > 0 && (
        <section className="mt-6 border-t border-line pt-4">
          <h2 className="font-medium">Sudah ditempel</h2>
          <ul className="mt-2 space-y-1">
            {rows.map((placement) => {
              const signature = props.signatures.find((s) => s.id === placement.signatureId)
              return (
                <li key={placement.id}
                  className={cx('flex items-center gap-1 rounded-xl pl-3 transition', props.selectedPlacementId === placement.id ? 'bg-gold-soft' : 'hover:bg-sunken')}>
                  <button type="button" onClick={() => { props.onSelectPlacement(placement.id); jumpTo(placement.pageIndex); closeSheet() }}
                    className="flex min-h-12 min-w-0 flex-1 items-center gap-2 text-left text-sm">
                    <span className="truncate">{describe(placement)}</span>
                    {signature && <img src={signature.dataUrl} alt="" className="ml-auto h-6 w-14 shrink-0 object-contain" />}
                  </button>
                  {placement.group && (
                    <button type="button" onClick={() => props.onUnlinkGroup(placement.group!)} title="Atur tiap halaman sendiri-sendiri"
                      className="h-10 shrink-0 px-2 text-sm font-medium text-gold hover:underline">Lepas</button>
                  )}
                  <button type="button" aria-label={`Hapus ${describe(placement)}`}
                    onClick={() => placement.group ? props.onDeleteGroup(placement.group) : props.onDeletePlacement(placement.id)}
                    className="grid size-10 shrink-0 place-items-center rounded-full text-muted transition hover:text-loss">
                    <Trash2 className="size-4.5" strokeWidth={1.8} />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {consentNeeded() && <button type="button" className="mt-4 min-h-10 w-full text-center text-sm text-gold hover:underline"
        onClick={() => window.dispatchEvent(new Event(OPEN_PRIVACY_SETTINGS))}>Pengaturan privasi</button>}
    </>
  )

  const canDownload = props.placements.length > 0 && !props.exporting
  const DownloadIcon = props.exporting ? Loader2 : Download
  const downloadContent = (
    <>
      <DownloadIcon className={cx('size-5', props.exporting && 'animate-spin')} strokeWidth={1.9} />
      {props.exporting ? 'Menyiapkan…' : 'Unduh PDF'}
    </>
  )

  return (
    <div className="flex h-[100dvh] flex-col">
      <header className="z-30 shrink-0 border-b border-line/70 bg-bg/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1440px] items-center gap-2 px-2 py-2.5 sm:px-8 sm:py-3">
          <button
            type="button"
            onClick={requestClose}
            aria-label="Tutup dokumen"
            className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-sunken"
          >
            <ChevronLeft className="size-6" strokeWidth={1.8} />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{props.fileName}</p>
            <p className="text-sm text-muted">
              Halaman {props.activePage + 1} dari {props.doc.numPages}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <div className="hidden items-center rounded-full sm:flex bg-surface ring-1 ring-line/80">
              <button
                type="button"
                onClick={() => jumpTo(props.activePage - 1)}
                disabled={props.activePage <= 0}
                aria-label="Halaman sebelumnya"
                className={cx(btnIcon, 'size-10 disabled:opacity-30')}
              >
                <ChevronLeft className="size-4.5" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => jumpTo(props.activePage + 1)}
                disabled={props.activePage >= props.doc.numPages - 1}
                aria-label="Halaman berikutnya"
                className={cx(btnIcon, 'size-10 disabled:opacity-30')}
              >
                <ChevronRight className="size-4.5" strokeWidth={2} />
              </button>
            </div>

            <div className="hidden items-center rounded-full bg-surface ring-1 ring-line/80 sm:flex">
              <button
                type="button"
                onClick={() => props.onZoom(props.zoom - 0.15)}
                disabled={props.zoom <= 0.5}
                aria-label="Perkecil"
                className={cx(btnIcon, 'size-10')}
              >
                <Minus className="size-4.5" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => props.onZoom(1)}
                className="h-10 min-w-12 text-center text-xs font-medium tabular-nums text-ink-soft"
                aria-label="Kembalikan zoom ke 100%"
              >
                {Math.round(props.zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => props.onZoom(props.zoom + 0.15)}
                disabled={props.zoom >= 2.4}
                aria-label="Perbesar"
                className={cx(btnIcon, 'size-10')}
              >
                <Plus className="size-4.5" strokeWidth={2} />
              </button>
            </div>

            <div className="flex items-center">
              <button
                type="button"
                onClick={props.onUndo}
                disabled={!props.canUndo}
                aria-label="Urungkan"
                title="Urungkan (Ctrl/Cmd+Z)"
                className={cx(btnIcon, 'size-11 disabled:opacity-30')}
              >
                <Undo2 className="size-5" strokeWidth={1.9} />
              </button>
              <button
                type="button"
                onClick={props.onRedo}
                disabled={!props.canRedo}
                aria-label="Ulangi"
                title="Ulangi (Shift+Ctrl/Cmd+Z)"
                className={cx(btnIcon, 'size-11 disabled:opacity-30')}
              >
                <Redo2 className="size-5" strokeWidth={1.9} />
              </button>
            </div>

            <button type="button" onClick={props.onExport} disabled={!canDownload} className={cx(btnPrimary, 'ml-2 max-lg:hidden')}>
              {downloadContent}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1440px] shrink-0 px-3 sm:px-8">
        <SignedPdfNotice source={props.bytes} />
      </div>
      <main className="mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 gap-6 px-0 sm:px-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:px-8 lg:pt-5 lg:pb-6">
        <section className="min-h-0 overflow-hidden sm:rounded-[22px] sm:ring-1 sm:ring-line/60 lg:h-full">
          <PdfViewer
            ref={viewerRef}
            doc={props.doc}
            zoom={props.zoom}
            activePage={props.activePage}
            signatures={props.signatures}
            placements={props.placements}
            selectedId={props.selectedPlacementId}
            onSelect={props.onSelectPlacement}
            onChange={props.onChangePlacement}
            onDragStart={props.onDragStart}
            onDragEnd={props.onDragEnd}
            onDelete={props.onDeletePlacement}
            onActivePage={props.onActivePage}
            armed={props.armed !== null}
            onPlaceAt={props.onPlaceAt}
          />
        </section>

        <aside className="hidden min-h-0 overflow-y-auto p-0.5 pb-4 lg:block">
          <section className={cx(card, 'p-5')}>
            <div role="group" aria-label="Yang ingin ditambahkan" className="mb-5 grid grid-cols-3 gap-2">
              {PANEL_TABS.map((tab) => {
                const { label, icon: Icon } = PANELS[tab]
                return (
                  <button key={tab} type="button" aria-pressed={props.tab === tab} onClick={() => props.onTab(tab)}
                    className={cx('flex h-17 flex-col items-center justify-center gap-1.5 rounded-xl text-xs font-medium transition',
                      props.tab === tab ? 'bg-gold-soft text-gold ring-2 ring-gold/60' : 'text-ink-soft ring-1 ring-line hover:bg-sunken')}>
                    <Icon className="size-5" strokeWidth={1.8} aria-hidden /> {label}
                  </button>
                )
              })}
            </div>
            {buildPanel(() => {})}
          </section>

          <div className="px-2 pt-5 text-sm leading-relaxed text-muted">
            <p>PDF asli tidak berubah. Hasilnya diunduh sebagai berkas baru.</p>
            <p className="mt-3">
              Alat lain:{' '}
              {RELATED_TOOLS.map((item, index) => (
                <span key={item.slug}>
                  {index > 0 && ', '}
                  <a href={href(`/alat/${item.slug}`)} target="_blank" rel="noopener" className="text-gold hover:underline">{item.name}</a>
                </span>
              ))}
            </p>
            <details className="mt-3">
              <summary className="cursor-pointer">Pintasan papan ketik</summary>
              <p className="mt-1">Panah untuk menggeser, Shift+panah untuk menggeser cepat, Del untuk menghapus, Ctrl+Z untuk mengurungkan.</p>
            </details>
          </div>
        </aside>
      </main>

      <div className="relative z-30 shrink-0">
        {props.armed ? (
          <div role="status" className="absolute bottom-full left-1/2 mb-3 flex w-[min(94vw,26rem)] -translate-x-1/2 items-center gap-3 rounded-2xl bg-ink py-2 pr-2 pl-4 text-sm text-on-ink shadow-xl">
            <span className="min-w-0 flex-1">{props.armed.kind === 'teks' ? 'Tekan tempat tulisan akan ditaruh.' : `Tekan setiap tempat yang mau diberi ${symbolShapes[props.armed.kind].label.toLowerCase()}.`}</span>
            <button type="button" onClick={() => props.onArm(null)} className="h-10 rounded-xl bg-on-ink px-4 font-medium text-ink">Selesai</button>
          </div>
        ) : (
          <ResultBar className="absolute bottom-full left-1/2 mb-3 w-[min(94vw,28rem)] -translate-x-1/2" />
        )}

        <div className="border-t border-line bg-surface px-3 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
          <div className="mx-auto max-w-xl">
            {props.placements.length ? (
              <button type="button" onClick={props.onExport} disabled={!canDownload} className={cx(btnPrimary, 'w-full')}>{downloadContent}</button>
            ) : (
              <p className="flex min-h-13 items-center justify-center text-center text-sm leading-snug text-ink-soft">
                {props.doc.numPages > 1 ? `Buka halaman yang mau ${PANELS[props.tab].verb}, lalu` : 'Untuk mulai,'} tekan “{PANELS[props.tab].label}”.
              </p>
            )}
            <div role="group" aria-label="Yang ingin ditambahkan" className="mt-1.5 grid grid-cols-3">
              {PANEL_TABS.map((tab) => {
                const { label, icon: Icon } = PANELS[tab]
                const next = !props.placements.length && tab === props.tab
                return (
                  <button key={tab} type="button" onClick={() => { props.onTab(tab); setSheet(true) }}
                    className={cx('flex h-15 flex-col items-center justify-center gap-1 rounded-xl text-xs', next ? 'bg-gold-soft font-semibold text-gold' : 'text-ink-soft')}>
                    <Icon className="size-5.5" strokeWidth={1.8} aria-hidden /> {label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={sheet}
        onClose={() => setSheet(false)}
        variant="sheet"
        labelledBy="sheet-title"
        className="lg:hidden"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        <div className="mb-3 flex items-center justify-between">
          <p id="sheet-title" className="font-serif text-xl">
            {PANELS[props.tab].label}
          </p>
          <button
            type="button"
            onClick={() => setSheet(false)}
            aria-label="Tutup panel"
            className="grid size-11 place-items-center rounded-full text-muted transition hover:bg-sunken"
          >
            <X className="size-5" />
          </button>
        </div>
        {buildPanel(() => setSheet(false))}
      </Modal>

      <ConfirmDialog
        open={confirmLeave}
        title="Tutup dokumen ini?"
        body="Semua yang sudah ditempel di halaman akan hilang. Unduh dulu bila masih diperlukan."
        confirmLabel="Tutup"
        cancelLabel="Lanjut mengerjakan"
        danger
        onConfirm={() => {
          setConfirmLeave(false)
          props.onBack()
        }}
        onCancel={() => setConfirmLeave(false)}
      />
    </div>
  )
}
