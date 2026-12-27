import { useSyncExternalStore } from 'react'

/** `auto` mengikuti pengaturan perangkat. */
export type Theme = 'auto' | 'light' | 'dark'

const STORAGE_KEY = 'ttd-pdf:theme'
const listeners = new Set<() => void>()
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

const readTheme = (): Theme => {
  const value = document.documentElement.dataset.theme
  return value === 'light' || value === 'dark' ? value : 'auto'
}
const readDark = () => (readTheme() === 'auto' ? systemDark().matches : readTheme() === 'dark')

function subscribe(listener: () => void) {
  listeners.add(listener)
  const media = systemDark()
  media.addEventListener('change', listener)
  return () => {
    listeners.delete(listener)
    media.removeEventListener('change', listener)
  }
}

export const useTheme = () => useSyncExternalStore(subscribe, readTheme, () => 'auto' as const)
export const useIsDark = () => useSyncExternalStore(subscribe, readDark, () => false)

export function setTheme(theme: Theme) {
  if (theme === 'auto') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
  try {
    if (theme === 'auto') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Pilihan tetap berlaku sampai halaman ditutup.
  }
  // Warna bilah browser ikut berubah.
  const color = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    const own = meta.getAttribute('media')?.includes('dark') ? '#11100e' : '#f5f2ec'
    meta.setAttribute('content', theme === 'auto' ? own : color)
  })
  listeners.forEach((listener) => listener())
}
