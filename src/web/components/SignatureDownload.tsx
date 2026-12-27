import { Download } from 'lucide-react'
import { t } from '../../i18n'
import { downloadSignaturePng } from '../../core/download'
import { cx } from '../ui'

/** Tombol kecil di pojok kartu tanda tangan untuk mengunduhnya sebagai PNG. */
export function SignatureDownload({
  dataUrl,
  number,
  className,
}: {
  dataUrl: string
  /** nomor urut 1-based, dipakai di nama berkas */
  number: number
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={() => downloadSignaturePng(dataUrl, number)}
      aria-label={t(`Unduh tanda tangan ${number} sebagai PNG`, `Download signature ${number} as PNG`)}
      title={t('Unduh PNG', 'Download PNG')}
      className={cx(
        'absolute -top-2 grid size-8 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition hover:text-gold',
        className,
      )}
    >
      <Download className="size-4" strokeWidth={1.8} />
    </button>
  )
}
