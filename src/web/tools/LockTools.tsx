import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { downloadBlob, pdfBlob } from '../../core/download'
import { baseName } from '../../core/pdfOps'
import { trackDownload } from '../../site/analytics'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, DropZone, Field, PickedFile, Status, ToolBody, inputClass } from './ToolUi'

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.name !== 'RuntimeError' && error.message ? error.message : fallback

function PasswordInput({ value, onChange, label, fresh }: { value: string; onChange: (value: string) => void; label: string; fresh?: boolean }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <input type={visible ? 'text' : 'password'} value={value} aria-label={label} autoComplete={fresh ? 'new-password' : 'off'} maxLength={120}
        onChange={(event) => onChange(event.target.value)} className={`${inputClass} pr-11`} />
      <button type="button" aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setVisible(!visible)}
        className="absolute top-0 right-0 grid size-10 place-items-center text-muted">
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

export function LockTool() {
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [allow, setAllow] = useState({ allowPrint: true, allowCopy: true, allowEdit: true })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const mismatch = repeat.length > 0 && repeat !== password

  const run = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    setDone(false)
    try {
      if (!await confirmSignedPdfChange(file)) return
      const { lockPdf } = await import('../../core/pdfLock')
      const output = await lockPdf(new Uint8Array(await file.arrayBuffer()), { password, ...allow })
      downloadBlob(pdfBlob(output), `${baseName(file.name)}-terkunci.pdf`)
      trackDownload('kunci-pdf')
      setDone(true)
    } catch (cause) {
      setError(messageOf(cause, 'PDF belum bisa dikunci. Coba berkas lain.'))
    } finally {
      setBusy(false)
    }
  }

  if (!file) return <ToolBody><DropZone accept="application/pdf,.pdf" label="Pilih PDF yang akan dikunci" onFiles={([next]) => setFile(next)} /></ToolBody>
  return (
    <ToolBody>
      <PickedFile file={file} disabled={busy} onChange={() => { setFile(null); setError(''); setDone(false) }} />
      <SignedPdfNotice source={file} />
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void run() }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kata sandi"><PasswordInput fresh label="Kata sandi" value={password} onChange={setPassword} /></Field>
          <Field label="Ulangi kata sandi"><PasswordInput fresh label="Ulangi kata sandi" value={repeat} onChange={setRepeat} /></Field>
        </div>
        {mismatch && <Status tone="error">Kedua kata sandi belum sama.</Status>}
        {password.length > 0 && password.length < 8 && <Status tone="info">Pakai sedikitnya 8 karakter supaya sulit ditebak. Hindari tanggal lahir.</Status>}
        <fieldset className="space-y-2 rounded-xl bg-surface p-3 ring-1 ring-line/70">
          <legend className="float-left mb-2 w-full text-xs font-medium text-muted">Yang boleh dilakukan penerima</legend>
          {([['allowPrint', 'Mencetak'], ['allowCopy', 'Menyalin teks dan gambar'], ['allowEdit', 'Mengubah isi']] as const).map(([key, label]) => (
            <label key={key} className="clear-both flex items-center gap-2 text-sm text-ink-soft">
              <input type="checkbox" checked={allow[key]} onChange={(event) => setAllow({ ...allow, [key]: event.target.checked })} className="accent-[var(--gold)]" /> {label}
            </label>
          ))}
          <p className="text-xs leading-relaxed text-muted">Batasan ini dipatuhi aplikasi PDF pada umumnya. Pengaman utamanya tetap kata sandi.</p>
        </fieldset>
        {error && <Status tone="error">{error}</Status>}
        {done && <Status tone="ok">PDF terkunci sudah diunduh. Simpan kata sandinya: kami tidak menyimpannya dan tidak bisa memulihkannya.</Status>}
        <ActionButton busy={busy} disabled={!password || password !== repeat} busyLabel="Mengunci…" onClick={() => void run()}>Kunci dan unduh PDF</ActionButton>
      </form>
    </ToolBody>
  )
}

export function UnlockTool() {
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const run = async () => {
    if (!file || busy || !password) return
    setBusy(true)
    setError('')
    setDone(false)
    try {
      if (!await confirmSignedPdfChange(file)) return
      const { unlockPdf } = await import('../../core/pdfLock')
      const output = await unlockPdf(new Uint8Array(await file.arrayBuffer()), password)
      downloadBlob(pdfBlob(output), `${baseName(file.name)}-terbuka.pdf`)
      trackDownload('buka-kunci-pdf')
      setDone(true)
    } catch (cause) {
      setError(messageOf(cause, 'PDF belum bisa dibuka kuncinya. Coba berkas lain.'))
    } finally {
      setBusy(false)
    }
  }

  if (!file) return <ToolBody><DropZone accept="application/pdf,.pdf" label="Pilih PDF yang terkunci" onFiles={([next]) => setFile(next)} /></ToolBody>
  return (
    <ToolBody>
      <PickedFile file={file} disabled={busy} onChange={() => { setFile(null); setPassword(''); setError(''); setDone(false) }} />
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void run() }}>
        <Field label="Kata sandi PDF"><PasswordInput label="Kata sandi PDF" value={password} onChange={setPassword} /></Field>
        <Status tone="info">Alat ini tidak menebak atau membobol kata sandi. Buka hanya dokumen yang berhak Anda akses.</Status>
        {error && <Status tone="error">{error}</Status>}
        {done && <Status tone="ok">Salinan tanpa kata sandi sudah diunduh.</Status>}
        <ActionButton busy={busy} disabled={!password} busyLabel="Membuka kunci…" onClick={() => void run()}>Buka kunci dan unduh</ActionButton>
      </form>
    </ToolBody>
  )
}
