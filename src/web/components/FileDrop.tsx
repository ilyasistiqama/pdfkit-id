import { t } from '../../i18n'
import { PickContent, PrivacyLine, pickAreaClass, useDropArea } from './PickArea'

interface Props {
  onFile: (file: File) => void
  loading?: boolean
}

export function FileDrop({ onFile, loading }: Props) {
  const { over, handlers } = useDropArea((files) => onFile(files[0]))
  return (
    <div className="mt-6">
      <label {...handlers} className={pickAreaClass(over)}>
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(event) => {
            onFile(event.target.files?.[0] as File)
            event.target.value = ''
          }}
        />
        <PickContent label={loading ? t('Membuka PDF…', 'Opening PDF…') : t('Pilih PDF', 'Choose PDF')} loading={loading} />
      </label>
      <PrivacyLine className="mt-3" />
    </div>
  )
}
