import { useSyncExternalStore } from 'react'

type InstallPromptEvent = Event & { prompt: () => Promise<unknown> }

/** `siap`: browser bisa memasang langsung. `ios`: harus lewat menu Bagikan. */
export type InstallState = 'siap' | 'ios' | 'tidak'

const listeners = new Set<() => void>()
let pending: InstallPromptEvent | null = null
const announce = () => listeners.forEach((listener) => listener())

// Event ini hanya datang sekali, sering sebelum halaman selesai dirender.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    pending = event as InstallPromptEvent
    announce()
  })
  window.addEventListener('appinstalled', () => {
    pending = null
    announce()
  })
}

const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

const read = (): InstallState => (isInstalled() ? 'tidak' : pending ? 'siap' : isIos() ? 'ios' : 'tidak')

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useInstallState = () => useSyncExternalStore(subscribe, read, () => 'tidak' as const)

export async function installApp() {
  const event = pending
  if (!event) return
  // Satu event hanya boleh dipakai sekali.
  pending = null
  await event.prompt()
  announce()
}
