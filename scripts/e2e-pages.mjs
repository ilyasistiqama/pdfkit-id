#!/usr/bin/env node
/**
 * Uji bahasa, tema, halaman galat, dan pengalihan alamat lama pada hasil build.
 *
 *   npm run build && npm run test:pages
 *
 * Pakai BASE_PATH yang sama dengan saat build, misalnya /pdfkit-id/ seperti di GitHub Pages.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const PORT = Number(process.env.E2E_PORT ?? 4176)
const CDP_PORT = Number(process.env.E2E_CDP_PORT ?? 9336)
const ROOT = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '')
const BASE = `http://localhost:${PORT}${ROOT}`
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'uruspdf-pages-'))
const DIST = path.join(process.cwd(), 'dist')

const failures = []
let checks = 0
const check = (ok, label, detail = '') => {
  checks++
  if (!ok) failures.push(label)
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && detail ? ` — ${detail}` : ''}`)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const until = async (test, tries = 60) => {
  for (let i = 0; i < tries; i++) {
    try {
      const value = await test()
      if (value) return value
    } catch { /* belum siap */ }
    await sleep(100)
  }
  return false
}

/* ---- Isi statis: tidak perlu browser ---- */
console.log('Hasil build')
const pages = (dir) => fs.readdirSync(dir, { recursive: true }).filter((name) => name.endsWith('index.html'))
const english = pages(path.join(DIST, 'en'))
const read = (file) => fs.readFileSync(path.join(DIST, file), 'utf8')
// Tombol pindah bahasa memang memakai bahasa tujuannya.
const textOf = (html) => html.replaceAll('Ganti ke bahasa Indonesia', '').replace(/<(script|style|noscript)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+(?:aria-label|placeholder|title|content)="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]+>/g, ' ')
const indonesian = /\b(yang|dan|atau|untuk|dengan|dari|halaman|berkas|tanda tangan|tidak|bisa|pilih|unduh|anda|dokumen|semua|alat|gratis|cara|ke|di)\b/gi
const mixed = english.map((file) => [file, [...new Set(textOf(read(`en/${file}`)).match(indonesian) ?? [])]]).filter(([, words]) => words.length)
check(english.length > 40, 'halaman bahasa Inggris dibuat', String(english.length))
check(!mixed.length, 'halaman bahasa Inggris bebas teks Indonesia', JSON.stringify(mixed.slice(0, 6)))
check(english.every((file) => read(`en/${file}`).includes('<html lang="en">') && fs.existsSync(path.join(DIST, file))), 'tiap halaman Inggris punya pasangan Indonesia')
check(read('404.html').includes('Halaman tidak ditemukan'), '404.html berisi halaman tidak ditemukan')

let chrome, server, ws, nextId = 1
const pending = new Map(), errors = []
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++
  pending.set(id, { resolve, reject })
  ws.send(JSON.stringify({ id, method, params }))
})
const evaluate = async (expression) => {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
  return result.value
}
const open = async (url) => {
  await send('Page.navigate', { url: BASE + url })
  await until(() => evaluate(`document.readyState === 'complete' && Boolean(document.querySelector('h1'))`))
  await sleep(250)
}
const heading = (text) => until(() => evaluate(`document.querySelector('h1')?.innerText.replace(/\\s+/g, ' ').includes(${JSON.stringify(text)})`))
const click = (selector) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e?.click(); return Boolean(e) })()`)
const at = async (url) => await evaluate('location.pathname') === ROOT + url
const background = () => evaluate('getComputedStyle(document.body).backgroundColor')

try {
  server = spawn('node_modules/.bin/vite', ['preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
  chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${path.join(WORK, 'chrome')}`, '--no-first-run', '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' })
  await until(async () => (await fetch(`${BASE}/`)).ok, 150)
  const target = await until(async () => (await (await fetch(`http://localhost:${CDP_PORT}/json`)).json()).find(({ type }) => type === 'page'), 150)
  ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }))
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const call = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) call?.reject(new Error(message.error.message))
      else call?.resolve(message.result)
    } else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? 'exception')
    else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map(({ value, description }) => value ?? description).join(' '))
  })
  for (const domain of ['Page', 'Runtime', 'Network']) await send(`${domain}.enable`)
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })

  console.log('\nBahasa')
  await open('/tools/merge-pdf/')
  check(await heading('Gabung PDF'), 'alamat biasa berbahasa Indonesia')
  await click('header a[hreflang="en"]')
  check(await heading('Merge PDF') && await at('/en/tools/merge-pdf/'), 'tombol EN membuka halaman yang sama dalam bahasa Inggris')
  check(await evaluate('document.documentElement.lang') === 'en' && await evaluate(`document.querySelectorAll('link[hreflang]').length`) === (process.env.VITE_SITE_URL ? 3 : 0), 'bahasa dan pasangan halaman tercatat di kepala dokumen')
  await click(`header a[href="${ROOT}/en/"]`)
  check(await heading('Sign a PDF'), 'tautan di dalam situs tetap berbahasa Inggris')
  await open('/')
  check(await heading('Sign a PDF') && await at('/en/'), 'beranda mengingat pilihan bahasa Inggris')
  await click('header a[hreflang="id"]')
  check(await heading('Tanda tangani PDF'), 'tombol ID kembali ke bahasa Indonesia')
  await open('/')
  check(await at('/'), 'beranda mengingat pilihan bahasa Indonesia')

  console.log('\nTema')
  const light = await background()
  await click('header button[aria-label="Pakai tampilan gelap"]')
  const dark = await background()
  check(light !== dark, 'tombol tema mengubah tampilan jadi gelap', `${light} ${dark}`)
  await open('/faq/')
  check(await background() === dark, 'tema gelap tetap dipakai sesudah pindah halaman')
  check(await evaluate(`document.querySelector('header button[aria-label="Pakai tampilan terang"]') !== null`), 'tombol tema menawarkan kebalikannya')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
  await evaluate(`[...document.querySelectorAll('footer button')].find((b) => b.innerText === 'Terang').click()`)
  check(await background() === light, 'pilihan Terang menang atas perangkat gelap')
  await evaluate(`[...document.querySelectorAll('footer button')].find((b) => b.innerText === 'Otomatis').click()`)
  check(await background() === dark, 'pilihan Otomatis mengikuti perangkat')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })

  console.log('\nAlamat lama')
  const legacy = Object.entries(Object.fromEntries([...fs.readFileSync('src/site/legacyPaths.ts', 'utf8').matchAll(/'(\/[^']+)': '(\/[^']+)'/g)].map((m) => [m[1], m[2]])))
  check(legacy.length > 35 && legacy.every(([from, to]) => read(`${from}/index.html`).includes(`url=${ROOT}${to}/`)) && legacy.every(([, to]) => fs.existsSync(path.join(DIST, to, 'index.html'))), 'semua alamat lama menuju halaman yang ada', String(legacy.length))
  await send('Page.navigate', { url: `${BASE}/alat/kompres-pdf/` })
  check(await until(() => at('/tools/compress-pdf/')) && await heading('Kompres PDF'), 'alamat lama dialihkan')

  const pages = fs.readdirSync(DIST, { recursive: true }).filter((file) => file.endsWith('.html'))
  const inline = pages.filter((file) => (read(file).match(/<script[^>]*>/g) ?? []).some((tag) => !tag.includes(' src=') && !tag.includes('application/ld+json')))
  check(pages.length > 80 && inline.length === 0, 'tidak ada skrip di dalam HTML (diblokir CSP server)', inline.slice(0, 3).join(' '))

  console.log('\nHalaman galat')
  check(errors.length === 0, 'tidak ada galat konsol sebelum galat buatan', errors.slice(0, 3).join(' | '))
  await open('/halaman-yang-tidak-ada/')
  check(await heading('Halaman tidak ditemukan') && await evaluate(`document.querySelectorAll('main a[href*="/tools/"]').length`) >= 6, 'alamat salah: halaman tidak ditemukan beserta alat populer')
  await open('/en/no-such-page/')
  check(await heading('Page not found') && await evaluate('document.documentElement.lang') === 'en', 'alamat salah dalam bahasa Inggris')

  await open('/')
  await evaluate(`Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', { get() { throw new Error('galat buatan') } })`)
  await evaluate(`(() => { const a = document.createElement('a'); a.href = '${ROOT}/guides/sign-pdf-on-phone/'; history.pushState(null, '', a.href); dispatchEvent(new PopStateEvent('popstate')) })()`)
  check(await heading('Ada yang tidak beres') && await evaluate(`document.querySelector('main').innerText.includes('Muat ulang')`), 'aplikasi rusak: halaman galat, bukan layar kosong')
  await click(`main a[href="${ROOT}/"]`)
  check(await heading('Tanda tangani PDF'), 'tombol beranda memulihkan aplikasi')

  // Beranda sendiri yang rusak: alamatnya sama, jadi tombol beranda harus tetap memulihkan.
  await open('/tools/')
  await evaluate(`(() => {
    window.realFind = Array.prototype.find
    Array.prototype.find = function (...args) { if (this[0]?.tagline) throw new Error('galat buatan'); return window.realFind.apply(this, args) }
    history.pushState(null, '', '${ROOT}/'); dispatchEvent(new PopStateEvent('popstate'))
  })()`)
  const homeBroken = await heading('Ada yang tidak beres')
  await evaluate('Array.prototype.find = window.realFind')
  await click(`main a[href="${ROOT}/"]`)
  check(homeBroken && await heading('Tanda tangani PDF'), 'beranda yang rusak pulih lewat tombol beranda')

  await evaluate('navigator.serviceWorker?.getRegistrations().then((all) => Promise.all(all.map((one) => one.unregister())))')
  await send('Network.setBypassServiceWorker', { bypass: true })
  await send('Network.setCacheDisabled', { cacheDisabled: true })
  await open('/')
  await send('Network.setBlockedURLs', { urls: ['*/assets/PageNumberTool*'] })
  await send('Page.navigate', { url: `${BASE}/tools/page-numbers/` })
  check(await heading('Ada versi baru'), 'berkas alat hilang sesudah pembaruan: halaman versi baru')
  await send('Network.setBlockedURLs', { urls: [] })
  await open('/tools/')
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  check(await until(() => evaluate(`document.querySelector('[role=status]')?.innerText.includes('Tidak ada internet')`)), 'pemberitahuan muncul saat koneksi putus')
  await click(`main a[href="${ROOT}/tools/organize-pdf/"]`)
  check(await heading('Tidak ada internet'), 'alat yang belum tersimpan: halaman tidak ada internet')
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  check(await until(() => evaluate(`!document.querySelector('[role=status]')?.innerText.includes('Tidak ada internet')`)), 'pemberitahuan hilang saat tersambung lagi')

  await send('Network.setBypassServiceWorker', { bypass: false })
  await send('Network.setCacheDisabled', { cacheDisabled: false })
  await open('/')
  const ready = await evaluate(`(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 80 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 250)); return Boolean(navigator.serviceWorker.controller) })()`)
  server.kill()
  await sleep(400)
  await open('/alamat-belum-tersimpan/')
  check(ready && await heading('Tidak ada internet'), 'server mati: halaman tidak ada internet dari perangkat')
  await open('/en/not-saved/')
  check(await heading('No internet connection'), 'server mati, alamat Inggris: halaman berbahasa Inggris')
  await open('/en/tools/rotate-pdf/')
  check(await heading('Rotate PDF'), 'server mati: alat berbahasa Inggris tetap terbuka')
} catch (error) {
  failures.push('skrip berhenti')
  console.error('\nE2E gagal:', error.message)
} finally {
  ws?.close()
  chrome?.kill()
  server?.kill()
  await sleep(400)
  fs.rmSync(WORK, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  console.log(`\n${checks - failures.length}/${checks} pemeriksaan lolos`)
  if (failures.length) {
    console.log('Gagal:', failures.join(', '))
    process.exitCode = 1
  }
}
