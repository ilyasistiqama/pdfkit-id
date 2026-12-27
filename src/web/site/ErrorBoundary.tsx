import { Component, type ReactNode } from 'react'
import { ProblemPage } from './ProblemPage'

const RELOADED_KEY = 'ttd-pdf:reloaded-for-update'

/** Berkas alat gagal dimuat: sedang luring, atau situs sudah diperbarui dan berkas lama sudah dihapus. */
const isLoadFailure = (error: Error) =>
  /dynamically imported module|importing a module script|error loading dynamically|unable to preload/i.test(error.message)

/** Muat ulang sekali saja supaya tidak berputar terus bila masalahnya lain. */
function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(RELOADED_KEY) ?? 0)
    if (Date.now() - last < 60_000) return
    sessionStorage.setItem(RELOADED_KEY, String(Date.now()))
    window.location.reload()
  } catch {
    // Tombol "Muat ulang" tetap tersedia.
  }
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch(error: Error) {
    if (isLoadFailure(error) && navigator.onLine) reloadOnce()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    if (!isLoadFailure(error)) return <ProblemPage kind="crash" detail={error.message} />
    return <ProblemPage kind={navigator.onLine ? 'updated' : 'offline'} />
  }
}
