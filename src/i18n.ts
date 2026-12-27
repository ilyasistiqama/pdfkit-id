/**
 * Dua bahasa: Indonesia di alamat biasa, Inggris di bawah `/en/`. Bahasa ditentukan
 * alamat dan tetap selama halaman terbuka, jadi `t` aman dipanggil di mana saja,
 * termasuk di tingkat modul. Berganti bahasa selalu memuat halaman baru.
 */
export type Lang = 'id' | 'en'
export const LANGS: Lang[] = ['id', 'en']

const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '')

function detectLang(): Lang {
  // Prerender dijalankan sekali per bahasa.
  if (typeof window === 'undefined') {
    return (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.SITE_LANG === 'en' ? 'en' : 'id'
  }
  return /^\/en(\/|$)/.test(window.location.pathname.slice(BASE.length)) ? 'en' : 'id'
}

export const LANG = detectLang()
export const LOCALE = LANG === 'en' ? 'en-GB' : 'id-ID'

/** Teks dalam bahasa yang sedang dipakai. */
export const t = (indonesian: string, english: string) => (LANG === 'en' ? english : indonesian)

/** Bentuk jamak bahasa Inggris. */
export const plural = (count: number, one: string, many = `${one}s`) => (count === 1 ? one : many)
export const pagesText = (count: number) => t(`${count} halaman`, `${count} ${plural(count, 'page')}`)

/** Bahasa bawaan pembaca scan. */
export const OCR_LANGUAGE = LANG === 'en' ? 'eng' : 'ind'

export const langPrefix = (lang: Lang) => (lang === 'en' ? '/en' : '')

export const LANG_STORAGE_KEY = 'ttd-pdf:lang'

/** Diingat supaya aplikasi terpasang terbuka dalam bahasa terakhir; dibaca skrip di index.html. */
export function rememberLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang)
  } catch {
    // Tanpa penyimpanan, bahasa tetap mengikuti alamat.
  }
}
