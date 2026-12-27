import {
  getDocument,
  GlobalWorkerOptions,
  PasswordResponses,
  type PDFDocumentProxy,
} from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { t } from '../i18n'

GlobalWorkerOptions.workerSrc = workerUrl

export const PASSWORD_CANCELLED = 'password-cancelled'

export type PdfSession = {
  doc: PDFDocumentProxy
  /** lepaskan worker & memori dokumen */
  destroy: () => Promise<void>
}

/** pdf.js "memindahkan" buffer, jadi selalu kirim salinan. */
export async function loadPdf(
  bytes: Uint8Array,
  askPassword?: (retry: boolean) => Promise<string | null>,
  /** nama huruf hanya dikirim pdf.js bila diminta; dipakai untuk mengenali tebal dan miring */
  fontNames = false,
): Promise<PdfSession> {
  const task = getDocument({ data: bytes.slice(), fontExtraProperties: fontNames })
  if (askPassword) {
    task.onPassword = (updatePassword: (password: string | Error) => void, reason: number) => {
      void askPassword(reason === PasswordResponses.INCORRECT_PASSWORD).then((value) => {
        updatePassword(value ?? new Error(PASSWORD_CANCELLED))
      })
    }
  }
  try {
    const doc = await task.promise
    return { doc, destroy: () => task.destroy() }
  } catch (error) {
    await task.destroy()
    throw error
  }
}

export const LOCKED_MESSAGE = t('PDF ini dikunci kata sandi. Buka dulu lewat alat Buka Kunci PDF, lalu pilih salinannya di sini.', 'This PDF is locked with a password. Open it with Unlock PDF first, then choose the unlocked copy here.')

export const isPasswordError = (error: unknown) =>
  (error as { name?: string } | null)?.name === 'PasswordException'

/** PDF terenkripsi yang tetap bisa dibuka tanpa kata sandi berarti dibatasi pemiliknya. */
export async function isEncrypted(doc: PDFDocumentProxy) {
  const { info } = await doc.getMetadata()
  return Boolean((info as { EncryptFilterName?: string | null }).EncryptFilterName)
}
