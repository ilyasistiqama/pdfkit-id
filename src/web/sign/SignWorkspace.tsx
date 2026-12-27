import { useCallback, useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { plural, t } from '../../i18n'
import type { SignatureImage } from '../../core/image'
import { clamp, cornerRect, type SignRect } from '../../core/geometry'
import { newId } from '../../core/id'
import { downloadBlob, pdfBlob } from '../../core/download'
import { rememberResult } from '../../core/lastResult'
import { explain } from '../../core/online'
import { markAspect, placementAspect, textMark } from '../../core/marks'
import type { Mark, Placement, Signature } from '../../core/types'
import { FileDrop } from '../components/FileDrop'
import type { InitialsOptions } from '../components/InitialsPanel'
import type { MarkSettings } from '../components/MarkPanel'
import type { StampSettings } from '../components/StampPanel'
import { Landing } from '../components/Landing'
import { Workspace, type PanelTab } from '../components/Workspace'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Modal } from '../components/Modal'
import { canPersistSensitiveData, clearBrowserCopy, loadSignatures, saveSignatures, SIGNATURE_STORAGE_KEY } from '../signatureStore'
import { confirmSignedPdfChange } from '../tools/SignedPdfNotice'
import { useHistory } from '../useHistory'
import { btnGhost, btnPrimary, cx } from '../ui'
import { trackDownload } from '../../site/analytics'

const RESTRICTED = t('PDF ini dibatasi pemiliknya. Lepas batasannya dengan kata sandi pemilik lewat alat Buka Kunci PDF.', 'The owner has restricted this PDF. Remove the restrictions with the owner password in Unlock PDF.')
const POINTS_PER_MM = 72 / 25.4

const readError = (error: unknown) => {
  const message = (error as { message?: string } | null)?.message ?? ''
  if (message === 'password-cancelled') return ''
  const name = (error as { name?: string } | null)?.name ?? ''
  if (name === 'PasswordException' || message === 'PasswordException') {
    return t('PDF ini dikunci kata sandi. Buka kuncinya dulu, lalu coba lagi.', 'This PDF is locked with a password. Unlock it first, then try again.')
  }
  if (message === RESTRICTED) return message
  return explain(error, t('PDF tidak bisa dibuka. Pastikan berkasnya utuh.', 'This PDF could not be opened. Make sure the file is complete.'))
}

type PageSize = { w: number; h: number }

interface Props {
  /** true saat dokumen terbuka: sembunyikan header/footer situs agar fokus ke lembar kerja. */
  onImmersiveChange?: (immersive: boolean) => void
  /** panel yang terbuka pertama kali; selain `signature` dipakai halaman alat tersendiri */
  mode?: PanelTab
}

const PLACED = t('Sudah ditempel. Geser untuk memindahkan, tarik titik emas untuk mengubah ukuran.', 'Placed. Drag to move it, pull the gold dots to resize.')

export default function SignWorkspace({ onImmersiveChange, mode = 'signature' }: Props) {
  const [stored] = useState(loadSignatures)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [fileName, setFileName] = useState(t('dokumen.pdf', 'document.pdf'))
  const [loading, setLoading] = useState(false)

  const [signatures, setSignatures] = useState<Signature[]>(stored.signatures)
  const [persistSignatures, setPersistSignatures] = useState(stored.enabled)
  const [savedCopyNeedsReview, setSavedCopyNeedsReview] = useState(stored.needsReview)
  const [selectedSignatureId, setSelectedSignatureId] = useState<string | null>(
    stored.signatures.findLast(({ kind }) => kind !== 'stamp')?.id ?? null,
  )
  const [selectedStampId, setSelectedStampId] = useState<string | null>(
    stored.signatures.findLast(({ kind }) => kind === 'stamp')?.id ?? null,
  )
  const [tab, setTab] = useState<PanelTab>(mode)
  const [armed, setArmed] = useState<Mark | null>(null)
  const [markDefaults, setMarkDefaults] = useState<MarkSettings>({ color: 'black', bold: false, size: 11 })
  const [stampDefaults, setStampDefaults] = useState<StampSettings>({ widthMm: 45, opacity: 0.85 })
  const [applyingInitials, setApplyingInitials] = useState(false)
  const history = useHistory<Placement[]>([])
  const placements = history.value
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null)

  const [activePage, setActivePage] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [exporting, setExporting] = useState(false)
  const [notice, setNotice] = useState('')

  const [dropActive, setDropActive] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)

  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordValue, setPasswordValue] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const destroyRef = useRef<(() => Promise<void>) | null>(null)
  const dragSnapshot = useRef<Placement[] | null>(null)
  const lastTweak = useRef({ key: '', at: 0 })
  const pageSizes = useRef(new Map<number, PageSize>())
  const passwordResolver = useRef<((value: string | null) => void) | null>(null)
  const docRef = useRef<PDFDocumentProxy | null>(null)

  docRef.current = doc

  useEffect(() => () => void destroyRef.current?.(), [])

  useEffect(() => {
    onImmersiveChange?.(doc !== null)
  }, [doc, onImmersiveChange])

  useEffect(() => () => onImmersiveChange?.(false), [onImmersiveChange])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    const ok = saveSignatures(persistSignatures, signatures)
    if (!ok && persistSignatures) {
      setPersistSignatures(false)
      setNotice(t('Penyimpanan browser gagal. Gambar tetap tersedia di tab ini.', 'The browser could not save it. The image is still available in this tab.'))
    } else if (persistSignatures) {
      setSavedCopyNeedsReview(false)
    }
  }, [signatures, persistSignatures])

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if ((event.key === SIGNATURE_STORAGE_KEY || event.key === null) && event.newValue === null) {
        setPersistSignatures(false)
        setSavedCopyNeedsReview(false)
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const togglePersistence = (enabled: boolean) => {
    if (enabled) {
      if (canPersistSensitiveData()) setPersistSignatures(true)
      return
    }
    if (clearBrowserCopy(SIGNATURE_STORAGE_KEY)) {
      setPersistSignatures(false)
      setSavedCopyNeedsReview(false)
    } else {
      setPersistSignatures(false)
      setSavedCopyNeedsReview(true)
      setNotice(t('Salinan tersimpan belum bisa dihapus. Coba lagi dari pengaturan browser.', 'The saved copy could not be deleted. Try again from your browser settings.'))
    }
  }

  const askPassword = useCallback(
    (retry: boolean) =>
      new Promise<string | null>((resolve) => {
        passwordResolver.current = resolve
        setPasswordValue('')
        setPasswordError(retry ? t('Kata sandi salah, coba lagi.', 'Wrong password, try again.') : '')
        setPasswordOpen(true)
      }),
    [],
  )

  const openFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setNotice(t('Berkas itu bukan PDF. Pilih berkas berakhiran .pdf.', 'That file is not a PDF. Choose a file that ends in .pdf.'))
        return
      }
      setLoading(true)
      setNotice('')
      try {
        const { isEncrypted, loadPdf } = await import('../../core/pdf')
        let data = new Uint8Array(await file.arrayBuffer())
        let password: string | null = null
        let session = await loadPdf(data, async (retry) => (password = await askPassword(retry)))
        if (await isEncrypted(session.doc)) {
          await session.destroy()
          if (password === null) throw new Error(RESTRICTED)
          // Ekspor hanya bisa menulis ke salinan yang sudah didekripsi.
          const { unlockPdf } = await import('../../core/pdfLock')
          data = new Uint8Array(await unlockPdf(data, password))
          session = await loadPdf(data)
          setNotice(t('PDF terbuka. Hasil unduhan tidak lagi berkata sandi; pasang kembali lewat Kunci PDF bila perlu.', 'PDF opened. The downloaded result will no longer have a password. Add it again with Lock PDF if you need it.'))
        }
        await destroyRef.current?.()
        destroyRef.current = session.destroy
        pageSizes.current.clear()
        setDoc(session.doc)
        setBytes(data)
        // Diambil sekarang supaya hasilnya tetap bisa diunduh walau internet putus di tengah jalan.
        void import('../../core/exportPdf').catch(() => {})
        setFileName(file.name)
        history.reset([])
        setSelectedPlacementId(null)
        setArmed(null)
        setActivePage(0)
        setZoom(1)
      } catch (error) {
        const message = readError(error)
        if (message) setNotice(message)
      } finally {
        setLoading(false)
      }
    },
    [askPassword, history],
  )

  const requestFile = useCallback(
    (file: File | undefined) => {
      if (!file) return
      if (placements.length > 0) {
        setPendingFile(file)
        return
      }
      void openFile(file)
    },
    [openFile, placements.length],
  )

  const closeFile = useCallback(() => {
    void destroyRef.current?.()
    destroyRef.current = null
    pageSizes.current.clear()
    setDoc(null)
    setBytes(null)
    history.reset([])
    setSelectedPlacementId(null)
    setArmed(null)
    setActivePage(0)
    setZoom(1)
  }, [history])

  const removeSignature = useCallback(
    (id: string) => {
      setSignatures((prev) => prev.filter((signature) => signature.id !== id))
      history.set((prev) => prev.filter((placement) => placement.signatureId !== id))
      setSelectedSignatureId((current) => (current === id ? null : current))
      setSelectedStampId((current) => (current === id ? null : current))
    },
    [history],
  )

  const pageSize = useCallback(async (pageIndex: number) => {
    const cached = pageSizes.current.get(pageIndex)
    if (cached) return cached
    const activeDoc = docRef.current
    if (!activeDoc) return null
    const page = await activeDoc.getPage(pageIndex + 1)
    const viewport = page.getViewport({ scale: 1 })
    const size = { w: viewport.width, h: viewport.height }
    pageSizes.current.set(pageIndex, size)
    return size
  }, [])

  const placeSignature = useCallback(async (signature: Signature | undefined) => {
    const size = await pageSize(activePage)
    if (!signature || !size) return
    const width = 0.26
    const height = (width * size.w) / signature.aspect / size.h
    const placement: Placement = {
      id: newId(),
      signatureId: signature.id,
      pageIndex: activePage,
      rect: { x: 0.62, y: Math.max(0.05, 0.8 - height), w: width, tilt: 0 },
    }
    history.set((prev) => [...prev, placement])
    setSelectedPlacementId(placement.id)
    setNotice(PLACED)
  }, [activePage, history, pageSize])

  const addSignature = (image: SignatureImage, place: boolean) => {
    const signature: Signature = { id: newId(), ...image }
    setSignatures((prev) => [...prev, signature])
    setSelectedSignatureId(signature.id)
    if (place) void placeSignature(signature)
    else setNotice(t('Tanda tangan disimpan. Buka halaman tujuan, lalu tekan “Tempel di halaman”.', 'Signature saved. Open the page you want, then tap “Place on page”.'))
  }

  /** Tinggi penempatan sebagai pecahan halaman; ukuran halamannya selalu sudah pernah dibaca saat menempel. */
  const heightOn = useCallback((placement: Placement, width = placement.rect.w) => {
    const size = pageSizes.current.get(placement.pageIndex)
    const aspect = placementAspect(placement, signatures)
    return size && aspect ? (width * size.w) / aspect / size.h : 0
  }, [signatures])

  /** Terapkan kotak baru, termasuk ke halaman lain dalam grup paraf yang sama. */
  const withRect = useCallback((list: Placement[], id: string, rect: SignRect) => {
    const group = list.find((item) => item.id === id)?.group
    return list.map((item) => {
      if (item.id === id) return { ...item, rect }
      if (!group || item.group !== group) return item
      return { ...item, rect: { ...rect, y: clamp(rect.y, 0, Math.max(0, 1 - heightOn(item, rect.w))) } }
    })
  }, [heightOn])

  const changePlacement = useCallback(
    (id: string, rect: SignRect) => history.replace((prev) => withRect(prev, id, rect)),
    [history, withRect],
  )

  const nudge = useCallback(
    (placement: Placement, dx: number, dy: number) => {
      history.set((prev) => withRect(prev, placement.id, {
        ...placement.rect,
        x: clamp(placement.rect.x + dx, 0, Math.max(0, 1 - placement.rect.w)),
        y: clamp(placement.rect.y + dy, 0, Math.max(0, 1 - heightOn(placement))),
      }))
    },
    [heightOn, history, withRect],
  )

  const placeMarkAt = async (pageIndex: number, x: number, y: number) => {
    const size = await pageSize(pageIndex)
    if (!armed || !size) return
    const text = armed.kind === 'text'
    const w = Math.min(1, ((text ? armed.unit : 1) * markDefaults.size) / size.w)
    const h = (w * size.w) / markAspect(armed) / size.h
    const placement: Placement = {
      id: newId(), signatureId: '', pageIndex, mark: armed,
      rect: { x: clamp(text ? x : x - w / 2, 0, 1 - w), y: clamp(y - h / 2, 0, Math.max(0, 1 - h)), w, tilt: 0 },
    }
    history.set((prev) => [...prev, placement])
    // Centang tetap aktif supaya beberapa kotak bisa diisi berturut-turut.
    if (text) {
      setArmed(null)
      setSelectedPlacementId(placement.id)
    } else setSelectedPlacementId(null)
  }

  const selectedPlacement = placements.find((item) => item.id === selectedPlacementId)
  const selectedMark = selectedPlacement?.mark
  const selectedStamp = signatures.find((item) => item.id === selectedPlacement?.signatureId && item.kind === 'stamp')
  const selectedPage = selectedPlacement && pageSizes.current.get(selectedPlacement.pageIndex)

  const arm = (mark: Mark | null) => {
    setArmed(mark)
    if (mark) setSelectedPlacementId(null)
  }

  const selectPlacement = (id: string | null) => {
    setSelectedPlacementId(id)
    const placement = placements.find((item) => item.id === id)
    if (!placement) return
    if (placement.mark) setTab('text')
    else setTab(signatures.find((item) => item.id === placement.signatureId)?.kind === 'stamp' ? 'stamp' : 'signature')
  }

  /** Gerakan slider yang beruntun dihitung sebagai satu langkah Urungkan. */
  const tweak = (key: string, update: (list: Placement[]) => Placement[]) => {
    const now = Date.now()
    const continued = lastTweak.current.key === key && now - lastTweak.current.at < 700
    lastTweak.current = { key, at: now }
    if (continued) history.replace(update)
    else history.set(update)
  }

  /** Ganti isi atau gaya tanda terpilih dengan ukuran huruf tertentu. */
  const restyle = (list: Placement[], mark: Mark, size: number) => list.map((item) => {
    const page = pageSizes.current.get(item.pageIndex)
    if (item.id !== selectedPlacementId || !page) return item
    const w = Math.min(1, ((mark.kind === 'text' ? mark.unit : 1) * size) / page.w)
    return { ...item, mark, rect: { ...item.rect, w, x: clamp(item.rect.x, 0, 1 - w) } }
  })

  const markSettings: MarkSettings = selectedMark && selectedPlacement && selectedPage ? {
    color: selectedMark.color, bold: selectedMark.kind === 'text' && selectedMark.bold,
    size: (selectedPlacement.rect.w * selectedPage.w) / (selectedMark.kind === 'text' ? selectedMark.unit : 1),
  } : markDefaults

  const changeMarkSettings = (next: MarkSettings) => {
    setMarkDefaults(next)
    const apply = (mark: Mark): Mark => mark.kind === 'text' ? textMark(mark.text, next.color, next.bold) : { ...mark, color: next.color }
    if (armed) setArmed(apply(armed))
    if (selectedMark) tweak(`gaya:${selectedPlacementId}`, (prev) => restyle(prev, apply(selectedMark), next.size))
  }

  const editText = (text: string) => {
    if (selectedMark?.kind !== 'text') return
    history.replace((prev) => restyle(prev, textMark(text, selectedMark.color, selectedMark.bold), markSettings.size))
  }

  const stampSettings: StampSettings = selectedStamp && selectedPlacement && selectedPage
    ? { widthMm: (selectedPlacement.rect.w * selectedPage.w) / POINTS_PER_MM, opacity: selectedPlacement.opacity ?? 1 }
    : stampDefaults

  const changeStampSettings = (next: StampSettings) => {
    setStampDefaults(next)
    if (!selectedStamp || !selectedPage) return
    tweak(`stamp:${selectedPlacementId}`, (prev) => prev.map((item) => item.id === selectedPlacementId ? {
      ...item, opacity: next.opacity,
      rect: { ...item.rect, w: Math.min(1 - item.rect.x, (next.widthMm * POINTS_PER_MM) / selectedPage.w) },
    } : item))
  }

  const placeStamp = async (stamp: Signature | undefined) => {
    const size = await pageSize(activePage)
    if (!stamp || !size) return
    const w = Math.min(0.9, (stampDefaults.widthMm * POINTS_PER_MM) / size.w)
    const h = (w * size.w) / stamp.aspect / size.h
    const placement: Placement = {
      id: newId(), signatureId: stamp.id, pageIndex: activePage, opacity: stampDefaults.opacity,
      rect: { x: Math.max(0, 0.55 - w / 2), y: Math.max(0, 0.78 - h), w, tilt: 0 },
    }
    history.set((prev) => [...prev, placement])
    setSelectedPlacementId(placement.id)
    setNotice(PLACED)
  }

  const addStamp = (image: SignatureImage, place: boolean) => {
    const stamp: Signature = { id: newId(), ...image, kind: 'stamp' }
    setSignatures((prev) => [...prev, stamp])
    setSelectedStampId(stamp.id)
    if (place) void placeStamp(stamp)
  }

  const applyInitials = async ({ corner, width, skipSigned }: InitialsOptions) => {
    const signature = signatures.find((item) => item.id === selectedSignatureId)
    if (!doc || !signature || applyingInitials) return
    setApplyingInitials(true)
    try {
      const group = `initials:${signature.id}`
      const kept = placements.filter((item) => item.group !== group)
      const signed = new Set(kept.filter((item) => !item.mark && !item.group &&
        signatures.find(({ id }) => id === item.signatureId)?.kind !== 'stamp').map((item) => item.pageIndex))
      const added: Placement[] = []
      for (let pageIndex = 0; pageIndex < doc.numPages; pageIndex++) {
        if (skipSigned && signed.has(pageIndex)) continue
        const size = await pageSize(pageIndex)
        if (docRef.current !== doc) return
        if (size) added.push({ id: newId(), signatureId: signature.id, pageIndex, group, rect: cornerRect(corner, width, signature.aspect, size.w, size.h) })
      }
      history.set((prev) => [...prev.filter((item) => item.group !== group), ...added])
      setSelectedPlacementId(added.find((item) => item.pageIndex === activePage)?.id ?? null)
      setNotice(added.length ? t(`Paraf ditempel di ${added.length} halaman. Geser satu, yang lain ikut.`, `Initials placed on ${added.length} ${plural(added.length, 'page')}. Move one and the others follow.`) : t('Semua halaman sudah ditandatangani, jadi tidak ada paraf yang ditambahkan.', 'Every page is already signed, so no initials were added.'))
    } finally {
      setApplyingInitials(false)
    }
  }

  const deletePlacement = useCallback(
    (id: string) => {
      history.set((prev) => prev.filter((placement) => placement.id !== id))
      setSelectedPlacementId((current) => (current === id ? null : current))
    },
    [history],
  )

  const startDrag = useCallback(() => {
    dragSnapshot.current = placements
  }, [placements])

  const endDrag = useCallback(() => {
    const snapshot = dragSnapshot.current
    dragSnapshot.current = null
    if (snapshot) history.commit(snapshot)
  }, [history])

  const exportPdf = useCallback(async () => {
    if (!bytes || !placements.length) return
    setExporting(true)
    try {
      if (!await confirmSignedPdfChange(bytes)) return
      const { signPdf } = await import('../../core/exportPdf')
      const output = await signPdf(
        bytes,
        placements,
        signatures,
        fileName.replace(/\.pdf$/i, ''),
      )
      const signed = placements.some((item) => signatures.some(({ id, kind }) => id === item.signatureId && kind !== 'stamp'))
      const suffix = signed ? t('ttd', 'signed') : placements.some((item) => !item.mark) ? t('stempel', 'stamped') : t('terisi', 'filled')
      downloadBlob(pdfBlob(output), `${fileName.replace(/\.pdf$/i, '')}-${suffix}.pdf`)
      trackDownload(mode === 'text' ? 'write-on-pdf' : mode === 'stamp' ? 'stamp-pdf' : 'sign-pdf')
      setNotice('')
    } catch {
      setNotice(t('Gagal membuat PDF. Coba lagi dengan file lain.', 'The PDF could not be created. Try again with another file.'))
    } finally {
      setExporting(false)
    }
  }, [bytes, fileName, mode, placements, signatures])

  // Hasil lama tidak ditawarkan lagi begitu isi halamannya berubah.
  useEffect(() => rememberResult(null), [placements])

  // Pintasan papan ketik untuk penempatan yang sedang dipilih.
  useEffect(() => {
    if (!doc) return
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return

      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) history.redo()
        else history.undo()
        return
      }
      if (event.key === 'Escape') {
        setSelectedPlacementId(null)
        setArmed(null)
        return
      }

      const placement = placements.find((item) => item.id === selectedPlacementId)
      // Saat dialog terbuka, tombol tidak boleh mengubah halaman di belakangnya.
      if (!placement || target?.closest('[role="dialog"]')) return

      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        deletePlacement(placement.id)
        return
      }

      const steps: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }
      const step = steps[event.key]
      if (!step) return
      event.preventDefault()
      const amount = event.shiftKey ? 0.01 : 0.0025
      nudge(placement, step[0] * amount, step[1] * amount)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deletePlacement, doc, history, nudge, placements, selectedPlacementId])

  const submitPassword = () => {
    const resolve = passwordResolver.current
    passwordResolver.current = null
    setPasswordOpen(false)
    resolve?.(passwordValue)
  }

  const cancelPassword = () => {
    const resolve = passwordResolver.current
    passwordResolver.current = null
    setPasswordOpen(false)
    resolve?.(null)
  }

  return (
    <div
      className={doc ? 'min-h-[100dvh]' : ''}
      onDragOver={(event) => {
        if (!doc || !event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setDropActive(true)
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDropActive(false)
      }}
      onDrop={(event) => {
        if (!doc) return
        event.preventDefault()
        setDropActive(false)
        requestFile(event.dataTransfer.files[0])
      }}
    >
      {doc ? (
        <Workspace
          tab={tab}
          onTab={(next) => { setTab(next); setArmed(null) }}
          markSettings={markSettings}
          onMarkSettings={changeMarkSettings}
          armed={armed}
          onArm={arm}
          onPlaceAt={(page, x, y) => void placeMarkAt(page, x, y)}
          onEditText={editText}
          onEditStart={startDrag}
          onEditEnd={endDrag}
          stampSettings={stampSettings}
          onStampSettings={changeStampSettings}
          selectedStampId={selectedStampId}
          onSelectStamp={setSelectedStampId}
          onAddStamp={addStamp}
          onPlaceStamp={() => void placeStamp(signatures.find(({ id }) => id === selectedStampId))}
          onApplyInitials={(options) => void applyInitials(options)}
          applyingInitials={applyingInitials}
          onDeleteGroup={(group) => history.set((prev) => prev.filter((item) => item.group !== group))}
          onUnlinkGroup={(group) => history.set((prev) => prev.map((item) => item.group === group ? { ...item, group: undefined } : item))}
          doc={doc}
          fileName={fileName}
          bytes={bytes}
          zoom={zoom}
          activePage={activePage}
          onZoom={(next) => setZoom(Math.max(0.5, Math.min(2.4, Number(next.toFixed(2)))))}
          onBack={closeFile}
          signatures={signatures}
          selectedSignatureId={selectedSignatureId}
          persistSignatures={persistSignatures}
          canPersistSignatures={canPersistSensitiveData()}
          savedCopyNeedsReview={savedCopyNeedsReview}
          onTogglePersist={togglePersistence}
          onSelectSignature={setSelectedSignatureId}
          onAddSignature={addSignature}
          onRemoveSignature={removeSignature}
          placements={placements}
          selectedPlacementId={selectedPlacementId}
          onSelectPlacement={selectPlacement}
          onChangePlacement={changePlacement}
          onDragStart={startDrag}
          onDragEnd={endDrag}
          onDeletePlacement={deletePlacement}
          onActivePage={setActivePage}
          onPlace={() => void placeSignature(signatures.find(({ id }) => id === selectedSignatureId))}
          onExport={() => void exportPdf()}
          exporting={exporting}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          onUndo={history.undo}
          onRedo={history.redo}
        />
      ) : mode === 'signature' ? (
        <Landing onFile={requestFile} loading={loading} />
      ) : (
        <FileDrop onFile={requestFile} loading={loading} />
      )}

      {dropActive && (
        <div className="pointer-events-none fixed inset-0 z-40 grid place-items-center bg-ink/30 p-6">
          <div className="rounded-[22px] bg-surface px-6 py-5 text-center shadow-2xl">
            <p className="font-serif text-lg">{t('Lepas untuk membuka PDF baru', 'Drop to open a new PDF')}</p>
            <p className="mt-1 text-xs text-muted">{t('Dokumen yang sedang dikerjakan akan ditutup.', 'The document you are working on will be closed.')}</p>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-[4.75rem] left-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 animate-fade rounded-2xl bg-ink px-4 py-3 text-center text-sm leading-snug text-on-ink shadow-[0_18px_40px_-18px_rgb(0_0_0/0.5)]"
        >
          {notice}
        </div>
      )}

      <ConfirmDialog
        open={pendingFile !== null}
        title={t('Ganti dokumen?', 'Replace this document?')}
        body={t('Semua yang sudah ditempel di dokumen ini akan hilang. Gambar tanda tangan dan stempel tetap tersedia.', 'Everything you placed on this document will be lost. Your signature and stamp images stay available.')}
        confirmLabel={t('Buka dokumen baru', 'Open new document')}
        onConfirm={() => {
          const file = pendingFile
          setPendingFile(null)
          void openFile(file ?? undefined)
        }}
        onCancel={() => setPendingFile(null)}
      />

      <Modal open={passwordOpen} onClose={cancelPassword} labelledBy="password-title">
        <h2 id="password-title" className="font-serif text-xl tracking-tight">
          {t('PDF terkunci', 'This PDF is locked')}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {t('Masukkan kata sandi dokumen untuk membukanya. Kata sandi tidak disimpan.', 'Enter the document password to open it. The password is not saved.')}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            submitPassword()
          }}
          className="mt-4"
        >
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">{t('Kata sandi', 'Password')}</span>
            <input
              type="password"
              value={passwordValue}
              onChange={(event) => setPasswordValue(event.target.value)}
              autoComplete="off"
              className="h-11 w-full rounded-xl bg-sunken px-3 text-sm outline-none ring-1 ring-transparent focus:bg-surface focus:ring-gold/60"
            />
          </label>
          {passwordError && <p className="mt-2 text-xs text-loss">{passwordError}</p>}
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={cancelPassword} className={cx(btnGhost, 'flex-1 ring-1 ring-line')}>
              {t('Batal', 'Cancel')}
            </button>
            <button type="submit" className={cx(btnPrimary, 'flex-1')}>
              {t('Buka', 'Open')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
