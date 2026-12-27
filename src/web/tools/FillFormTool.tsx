import { useState } from 'react'
import { fillFormPdf, readFormFields, type FormField, type FormValue } from '../../core/pdfOps'
import { downloadBlob, pdfBlob } from '../../core/download'
import { Link } from '../../router'
import { trackDownload } from '../../site/analytics'
import { confirmSignedPdfChange, SignedPdfNotice } from './SignedPdfNotice'
import { ActionButton, DropZone, Field, Status, ToolBody, inputClass } from './ToolUi'

export function FillFormTool() {
  const [file, setFile] = useState<File | null>(null)
  const [fields, setFields] = useState<FormField[]>([])
  const [values, setValues] = useState<Record<string, FormValue>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [loading, setLoading] = useState(false)
  const [flatten, setFlatten] = useState(false)

  const pick = async (next: File) => {
    setError('')
    setDone('')
    setLoading(true)
    try {
      const list = await readFormFields(new Uint8Array(await next.arrayBuffer()))
      setFile(next)
      setFields(list)
      setValues(Object.fromEntries(list.map((field) => [field.name, field.kind === 'checkbox' ? field.checked : field.value ?? ''])))
    } catch {
      setError('PDF tidak bisa dibaca. Bila terkunci, lepas dulu lewat Buka Kunci PDF.')
    } finally {
      setLoading(false)
    }
  }

  const clear = () => {
    setFile(null)
    setError('')
    setDone('')
  }

  const run = async () => {
    if (!file) return
    setBusy(true)
    setError('')
    setDone('')
    try {
      if (!await confirmSignedPdfChange(file)) return
      let output = await fillFormPdf(new Uint8Array(await file.arrayBuffer()), values)
      if (flatten) {
        const { flattenPdf } = await import('../../core/flattenPdf')
        output = await flattenPdf(output)
      }
      downloadBlob(pdfBlob(output), `${file.name.replace(/\.pdf$/i, '')}-terisi.pdf`)
      trackDownload('isi-formulir-pdf')
      setDone('PDF terisi sudah diunduh. Buka hasilnya untuk memeriksa isian.')
    } catch (error) {
      setError(error instanceof Error && error.cause ? error.message : 'Gagal menyimpan isian. Coba lagi dengan berkas lain.')
    } finally {
      setBusy(false)
    }
  }

  const setField = (name: string, value: FormValue) =>
    setValues((current) => ({ ...current, [name]: value }))

  return (
    <ToolBody>
      {!file ? (
        <DropZone accept="application/pdf,.pdf" onFiles={(next) => next[0] && void pick(next[0])} label="Pilih PDF berformulir" />
      ) : loading ? (
        <Status tone="info">Membaca kolom formulir…</Status>
      ) : fields.length === 0 ? (
        <>
          <Status tone="info">
            Berkas ini tidak punya kolom isian, biasanya karena hasil scan. Tulis langsung di atas halamannya
            lewat <Link to="/alat/tulis-di-pdf" className="font-medium text-gold underline">Tulis di PDF</Link>.
          </Status>
          <button type="button" onClick={clear} className="min-h-10 text-sm font-medium text-gold hover:underline">
            Ganti berkas
          </button>
        </>
      ) : (
        <>
          <div className="rounded-2xl bg-surface p-4 ring-1 ring-line/70">
            <p className="text-sm font-medium text-ink">{file.name}</p>
            <p className="text-xs text-muted">{fields.length} kolom terdeteksi</p>
          </div>

          <SignedPdfNotice source={file} />

          <div className="space-y-3">
            {fields.map((field) => {
              if (field.kind === 'text') {
                return (
                  <Field key={field.name} label={field.name}>
                    {field.multiline ? (
                      <textarea
                        value={String(values[field.name] ?? '')}
                        onChange={(event) => setField(field.name, event.target.value)}
                        rows={3}
                        className="w-full rounded-xl bg-surface px-3 py-2 text-sm outline-none ring-1 ring-line focus:ring-gold/60"
                      />
                    ) : (
                      <input
                        value={String(values[field.name] ?? '')}
                        onChange={(event) => setField(field.name, event.target.value)}
                        className={inputClass}
                      />
                    )}
                  </Field>
                )
              }

              if (field.kind === 'checkbox') {
                return (
                  <label key={field.name} className="flex items-center gap-2.5 rounded-xl bg-surface px-3 py-2.5 ring-1 ring-line/70">
                    <input
                      type="checkbox"
                      checked={Boolean(values[field.name])}
                      onChange={(event) => setField(field.name, event.target.checked)}
                      className="size-4 accent-[var(--gold)]"
                    />
                    <span className="text-sm text-ink-soft">{field.name}</span>
                  </label>
                )
              }

              if (field.kind === 'multiselect') {
                const selected = values[field.name]
                return (
                  <fieldset key={field.name} className="space-y-2 rounded-xl bg-surface p-3 ring-1 ring-line/70">
                    <legend className="px-1 text-xs font-medium text-muted">{field.name}</legend>
                    {field.options.map((option) => <label key={option} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={Array.isArray(selected) && selected.includes(option)} onChange={(event) => {
                        const current = Array.isArray(selected) ? selected : []
                        setField(field.name, event.target.checked ? [...current, option] : current.filter((item) => item !== option))
                      }} className="accent-[var(--gold)]" /> {option}
                    </label>)}
                  </fieldset>
                )
              }

              return (
                <Field key={field.name} label={field.name}>
                  <select
                    value={String(values[field.name] ?? '')}
                    onChange={(event) => setField(field.name, event.target.value)}
                    className={inputClass}
                  >
                    <option value="">— pilih —</option>
                    {field.options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </Field>
              )
            })}
          </div>

          {error && <Status tone="error">{error}</Status>}
          {done && <Status tone="ok">{done}</Status>}

          <label className="flex items-center gap-2.5 text-sm text-ink-soft">
            <input type="checkbox" checked={flatten} onChange={(event) => setFlatten(event.target.checked)} className="size-4 accent-[var(--gold)]" />
            Ratakan isian supaya tidak bisa diubah lagi
          </label>

          <ActionButton busy={busy} onClick={() => void run()} busyLabel="Menyimpan…">
            Simpan dan unduh PDF terisi
          </ActionButton>
          <button type="button" onClick={clear} className="min-h-10 text-sm font-medium text-gold hover:underline">
            Ganti berkas
          </button>
        </>
      )}

      {error && !file && <Status tone="error">{error}</Status>}
    </ToolBody>
  )
}
