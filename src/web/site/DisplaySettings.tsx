import { Moon, Sun } from 'lucide-react'
import { LANG, LANGS, langPrefix, rememberLang, t, type Lang } from '../../i18n'
import { usePath } from '../../router'
import { BASE_PATH } from '../../site/site'
import { setTheme, useIsDark, useTheme, type Theme } from '../theme'
import { cx } from '../ui'

const LANG_NAMES: Record<Lang, string> = { id: 'Indonesia', en: 'English' }
const THEMES: [Theme, string][] = [['auto', t('Otomatis', 'Automatic')], ['light', t('Terang', 'Light')], ['dark', t('Gelap', 'Dark')]]

/** Halaman yang sama dalam bahasa lain. Tautan biasa: seluruh halaman dimuat ulang dalam bahasa itu. */
const useLangUrl = () => {
  const path = usePath().replace(/\/+$/, '')
  return (lang: Lang) => `${BASE_PATH}${langPrefix(lang)}${path}/`
}

/** Tombol cepat di kepala halaman. */
export function QuickSettings() {
  const dark = useIsDark()
  const langUrl = useLangUrl()
  const other: Lang = LANG === 'id' ? 'en' : 'id'
  const Icon = dark ? Sun : Moon
  const button = 'grid h-10 min-w-10 place-items-center rounded-full px-2 text-sm font-medium text-ink-soft transition hover:bg-sunken'
  return (
    <div className="flex items-center">
      <a href={langUrl(other)} hrefLang={other} lang={other} onClick={() => rememberLang(other)} title={LANG_NAMES[other]}
        aria-label={other === 'en' ? 'Switch to English' : 'Ganti ke bahasa Indonesia'} className={button}>
        {other.toUpperCase()}
      </a>
      <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} className={button}
        aria-label={dark ? t('Pakai tampilan terang', 'Use light mode') : t('Pakai tampilan gelap', 'Use dark mode')}>
        <Icon className="size-5" strokeWidth={1.8} aria-hidden />
      </button>
    </div>
  )
}

const option = (active: boolean) =>
  cx('inline-flex min-h-10 items-center rounded-lg px-3.5 text-sm font-medium transition', active ? 'bg-surface text-ink ring-1 ring-line' : 'text-ink-soft hover:text-ink')

/** Pilihan lengkap di kaki halaman, termasuk kembali mengikuti perangkat. */
export function DisplaySettings() {
  const theme = useTheme()
  const langUrl = useLangUrl()
  return (
    <div className="flex flex-wrap gap-x-8 gap-y-4">
      <div role="group" aria-label={t('Bahasa', 'Language')}>
        <p className="text-sm font-medium text-muted">{t('Bahasa', 'Language')}</p>
        <div className="mt-2 inline-flex rounded-xl bg-sunken p-1">
          {LANGS.map((lang) => (
            <a key={lang} href={langUrl(lang)} hrefLang={lang} lang={lang} aria-current={lang === LANG ? 'true' : undefined}
              onClick={() => rememberLang(lang)} className={option(lang === LANG)}>{LANG_NAMES[lang]}</a>
          ))}
        </div>
      </div>
      <div role="group" aria-label={t('Tampilan', 'Appearance')}>
        <p className="text-sm font-medium text-muted">{t('Tampilan', 'Appearance')}</p>
        <div className="mt-2 inline-flex rounded-xl bg-sunken p-1">
          {THEMES.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)} className={option(theme === value)}>{label}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
