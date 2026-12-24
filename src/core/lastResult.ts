export type LastResult = { blob: Blob; name: string }

let current: LastResult | null = null
const listeners = new Set<() => void>()

/** Hasil unduhan terakhir disimpan di memori tab supaya bisa dibagikan atau diunduh lagi. */
export function rememberResult(result: LastResult | null) {
  if (current === result) return
  current = result
  for (const listener of listeners) listener()
}

export const readResult = () => current

export function onResultChange(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
