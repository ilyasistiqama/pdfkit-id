import { t } from '../../i18n'
import { explain } from '../../core/online'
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
      <button type="button" aria-label={visible ? t('Sembunyikan kata sandi', 'Hide password') : t('Tampilkan kata sandi', 'Show password')} onClick={() => setVisible(!visible)}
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
      downloadBlob(pdfBlob(output), `${baseName(file.name)}-${t('terkunci', 'locked')}.pdf`)
      trackDownload('lock-pdf')
      setDone(true)
    } catch (cause) {
      setError(explain(cause, messageOf(cause, t('PDF belum bisa dikunci. Coba berkas lain.', 'The PDF could not be locked. Try another file.'))))
    } finally {
      setBusy(false)
    }
  }

  if (!file) return <ToolBody><DropZone accept="application/pdf,.pdf" label={t('Pilih PDF yang akan dikunci', 'Choose a PDF to lock')} onFiles={([next]) => setFile(next)} /></ToolBody>
  return (
    <ToolBody>
      <PickedFile file={file} disabled={busy} onChange={() => { setFile(null); setError(''); setDone(false) }} />
      <SignedPdfNotice source={file} />
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void run() }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('Kata sandi', 'Password')}><PasswordInput fresh label={t('Kata sandi', 'Password')} value={password} onChange={setPassword} /></Field>
          <Field label={t('Ulangi kata sandi', 'Repeat password')}><PasswordInput fresh label={t('Ulangi kata sandi', 'Repeat password')} value={repeat} onChange={setRepeat} /></Field>
        </div>
        {mismatch && <Status tone="error">{t('Kedua kata sandi belum sama.', 'The two passwords do not match yet.')}</Status>}
        {password.length > 0 && password.length < 8 && <Status tone="info">{t('Pakai sedikitnya 8 karakter supaya sulit ditebak. Hindari tanggal lahir.', 'Use at least 8 characters so it is hard to guess. Avoid birthdays.')}</Status>}
        <fieldset className="space-y-2 rounded-xl bg-surface p-3 ring-1 ring-line/70">
          <legend className="float-left mb-2 w-full text-xs font-medium text-muted">{t('Yang boleh dilakukan penerima', 'What the recipient may do')}</legend>
          {([['allowPrint', t('Mencetak', 'Print')], ['allowCopy', t('Menyalin teks dan gambar', 'Copy text and images')], ['allowEdit', t('Mengubah isi', 'Change the content')]] as const).map(([key, label]) => (
            <label key={key} className="clear-both flex items-center gap-2 text-sm text-ink-soft">
              <input type="checkbox" checked={allow[key]} onChange={(event) => setAllow({ ...allow, [key]: event.target.checked })} className="accent-[var(--gold)]" /> {label}
            </label>
          ))}
          <p className="text-xs leading-relaxed text-muted">{t('Batasan ini dipatuhi aplikasi PDF pada umumnya. Pengaman utamanya tetap kata sandi.', 'Most PDF apps respect these limits. The password is still the main protection.')}</p>
        </fieldset>
        {error && <Status tone="error">{error}</Status>}
        {done && <Status tone="ok">{t('PDF terkunci sudah diunduh. Simpan kata sandinya: kami tidak menyimpannya dan tidak bisa memulihkannya.', 'The locked PDF is downloaded. Keep the password safe: we do not store it and cannot recover it.')}</Status>}
        <ActionButton busy={busy} disabled={!password || password !== repeat} busyLabel={t('Mengunci…', 'Locking…')} onClick={() => void run()}>{t('Kunci dan unduh PDF', 'Lock and download PDF')}</ActionButton>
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
      downloadBlob(pdfBlob(output), `${baseName(file.name)}-${t('terbuka', 'unlocked')}.pdf`)
      trackDownload('unlock-pdf')
      setDone(true)
    } catch (cause) {
      setError(explain(cause, messageOf(cause, t('PDF belum bisa dibuka kuncinya. Coba berkas lain.', 'The PDF could not be unlocked. Try another file.'))))
    } finally {
      setBusy(false)
    }
  }

  if (!file) return <ToolBody><DropZone accept="application/pdf,.pdf" label={t('Pilih PDF yang terkunci', 'Choose a locked PDF')} onFiles={([next]) => setFile(next)} /></ToolBody>
  return (
    <ToolBody>
      <PickedFile file={file} disabled={busy} onChange={() => { setFile(null); setPassword(''); setError(''); setDone(false) }} />
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void run() }}>
        <Field label={t('Kata sandi PDF', 'PDF password')}><PasswordInput label={t('Kata sandi PDF', 'PDF password')} value={password} onChange={setPassword} /></Field>
        <Status tone="info">{t('Alat ini tidak menebak atau membobol kata sandi. Buka hanya dokumen yang berhak Anda akses.', 'This tool does not guess or crack passwords. Only open documents you are entitled to access.')}</Status>
        {error && <Status tone="error">{error}</Status>}
        {done && <Status tone="ok">{t('Salinan tanpa kata sandi sudah diunduh.', 'A copy without the password is downloaded.')}</Status>}
        <ActionButton busy={busy} disabled={!password} busyLabel={t('Membuka kunci…', 'Unlocking…')} onClick={() => void run()}>{t('Buka kunci dan unduh', 'Unlock and download')}</ActionButton>
      </form>
    </ToolBody>
  )
}
