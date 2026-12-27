#!/usr/bin/env node
/**
 * Uji fitur teks/centang/paraf/stempel, bagikan, kunci PDF, nomor halaman, potong
 * margin, ratakan, PDF ke Word/teks, dan scan dokumen di headless Chrome.
 *
 *   npm run build && node scripts/e2e-features.mjs
 *
 * E2E_ONLY=Word,Scan menjalankan bagian tertentu saja; bagian "Tulis" dan "Buka Kunci"
 * memerlukan bagian "Kunci".
 * E2E_SHOTS=folder menyimpan tangkapan layar tiap bagian.
 */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { PDFDocument, StandardFonts } = require('pdf-lib')

const PORT = Number(process.env.E2E_PORT ?? 4175)
const CDP_PORT = Number(process.env.E2E_CDP_PORT ?? 9335)
const BASE_URL = `http://localhost:${PORT}`
const CHROME = process.env.CHROME ?? 'google-chrome'
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'ttd-features-'))
const DOWNLOADS = path.join(WORK, 'downloads')
const SHOTS = process.env.E2E_SHOTS
const PLAIN = path.join(WORK, 'surat.pdf')
const FORM = path.join(WORK, 'form.pdf')
const LETTER = path.join(WORK, 'kop.pdf')
const SCAN = path.join(WORK, 'scan.pdf')
const SCAN_BLANK = path.join(WORK, 'scan-kosong.pdf')
const SIGNATURE = path.join(WORK, 'paraf.png')
const TABLE_PHOTO = path.join(WORK, 'meja.jpg')
const CAMERA = path.join(WORK, 'kamera.mjpeg')

const failures = []
let checks = 0
const check = (ok, label, detail = '') => {
  checks++
  console.log(ok ? `  ok   ${label}` : `  FAIL ${label}${detail ? `: ${detail}` : ''}`)
  if (!ok) failures.push(label)
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const run = (command, args) => spawnSync(command, args, { encoding: 'utf8' })
const pdfText = (file, ...args) => run('pdftotext', [...args, file, '-']).stdout ?? ''
const pdfInfo = (file, ...args) => { const { stdout, stderr } = run('pdfinfo', [...args, file]); return stdout + stderr }

const LOGO = `<svg width="60" height="60"><circle cx="30" cy="30" r="28" fill="#1d5fa8"/><path d="M15 38L30 14L45 38Z" fill="#fff"/></svg>`
const LETTER_HTML = `<html lang="id"><style>
  @page { size: A4; margin: 20mm } body { font: 12pt/1.4 "Liberation Serif", "Times New Roman", serif; margin: 0 }
  .kop { text-align: center; border-bottom: 2px solid #000; position: relative; padding-bottom: 8px } .kop img { position: absolute; left: 0; top: 0 }
  h1 { font-size: 16pt; margin: 0 } p { margin: 0 0 9pt; text-align: justify } td, th { border: 1px solid #000; padding: 4px 8px } table { border-collapse: collapse; width: 100% }
  .cols { column-count: 2; column-gap: 24px; page-break-before: always } .t td { border: 0; padding: 2px 0 }
</style><body><div class="kop"><img src="data:image/svg+xml;base64,${Buffer.from(LOGO.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')).toString('base64')}"><h1>KOPERASI MAJU BERSAMA</h1><div>Jalan Melati Nomor 12, Bandung</div></div><br>
<table class="t"><tr><td width="80">Nomor</td><td width="12">:</td><td>014/KMB/XII/2026</td></tr><tr><td>Lampiran</td><td>:</td><td>Satu berkas</td></tr><tr><td>Perihal</td><td>:</td><td><b>Undangan rapat anggota</b></td></tr></table><br>
<p>Dengan hormat, pengurus koperasi mengundang seluruh anggota untuk hadir pada rapat tahunan yang membahas laporan keuangan, rencana kerja, serta pemilihan pengawas untuk masa bakti berikutnya.</p>
<p>Rapat diselenggarakan di <i>Balai Warga</i> dan dimulai tepat waktu. Informasi lengkap tersedia di <a href="https://contoh.id/rapat">halaman rapat</a> yang bisa dibuka kapan saja oleh seluruh anggota koperasi.</p>
<table><tr><th>No</th><th>Kegiatan</th><th>Biaya</th></tr><tr><td>1</td><td>Sewa tempat</td><td align="right">750.000</td></tr><tr><td>2</td><td>Konsumsi anggota</td><td align="right">1.250.000</td></tr></table><br>
<div style="margin-left:60%">Bandung, 24 Desember 2026<br>Ketua,<br><br><br>Siti Rahma</div>
<div class="cols">${'<p>Kolom kiri berisi uraian kegiatan koperasi selama satu tahun terakhir dan dampaknya bagi anggota di setiap wilayah kerja.</p>'.repeat(4)}<p style="break-before:column">Kolom kanan membahas rencana tahun depan.</p>${'<p>Rencana kerja mencakup pelatihan usaha, perluasan simpan pinjam, dan perbaikan layanan bagi anggota di setiap wilayah.</p>'.repeat(4)}</div></body></html>`

const DESK_HTML = `<body style="margin:0;background:linear-gradient(120deg,#6b4d36,#4a3424);width:1200px;height:1600px;overflow:hidden">
<div style="position:absolute;left:170px;top:170px;width:840px;height:1188px;background:#f4f1ea;transform:perspective(2600px) rotateX(9deg) rotateY(-5deg) rotate(4deg);box-shadow:0 12px 40px #0008;box-sizing:border-box;padding:80px;font:34px/1.6 Arial">
<b style="font-size:52px">KUITANSI</b><br><br>Sudah terima dari Budi Santoso<br>Uang sejumlah 1.500.000 rupiah<br>Untuk pembayaran sewa kios<br><br><br>Bandung, 24 Desember 2026</div></body>`

function connect(url) {
  const state = { page: '' }
  const ws = new WebSocket(url)
  const pending = new Map()
  const waiters = []
  const errors = []
  let seq = 0

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.id) {
      const handler = pending.get(message.id)
      if (!handler) return
      pending.delete(message.id)
      message.error ? handler.reject(new Error(message.error.message)) : handler.resolve(message.result)
      return
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const desc = message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text
      errors.push({ page: state.page, desc: String(desc).split('\n')[0] })
    }
    for (let i = waiters.length - 1; i >= 0; i--) {
      if (waiters[i].method === message.method) {
        waiters[i].resolve(message.params)
        waiters.splice(i, 1)
      }
    }
  }

  const ready = new Promise((resolve, reject) => {
    ws.onopen = resolve
    ws.onerror = reject
  })

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })

  const waitEvent = (method) => new Promise((resolve) => waiters.push({ method, resolve }))

  return { ws, ready, send, waitEvent, errors, state }
}


let server = null
let chrome = null
let exitCode = 0

try {
  fs.mkdirSync(DOWNLOADS, { recursive: true })
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
  if (!fs.existsSync('dist/index.html')) throw new Error('Folder dist belum ada. Jalankan npm run build.')
  server = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(BASE_URL)).ok) break } catch {}
    await sleep(250)
  }

  const launch = async (extra) => {
    chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu',
      '--hide-scrollbars', '--window-size=1280,1000', `--user-data-dir=${path.join(WORK, `chrome-${extra.length}`)}`, ...extra, 'about:blank'], { stdio: 'ignore' })
    for (let i = 0; i < 80; i++) {
      try {
        const target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json()).find((item) => item.type === 'page')
        if (target) {
          const client = connect(target.webSocketDebuggerUrl)
          await client.ready
          await client.send('Page.enable')
          await client.send('Runtime.enable')
          return client
        }
      } catch {}
      await sleep(250)
    }
    throw new Error('Chrome tidak bisa dihubungi.')
  }
  const show = async (client, html, width, height) => {
    await client.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    const { frameTree } = await client.send('Page.getFrameTree')
    await client.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html })
    await sleep(400)
  }
  const capture = async (client, format = 'png') => Buffer.from((await client.send('Page.captureScreenshot', { format, ...(format === 'jpeg' && { quality: 92 }) })).data, 'base64')

  // Bahan uji dibuat Chrome sendiri, lalu browser dibuka ulang dengan "kamera" berisi foto meja.
  const maker = await launch([])
  await show(maker, LETTER_HTML, 794, 1123)
  fs.writeFileSync(LETTER, Buffer.from((await maker.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true })).data, 'base64'))
  await show(maker, DESK_HTML, 1200, 1600)
  const desk = await capture(maker, 'jpeg')
  fs.writeFileSync(TABLE_PHOTO, desk)
  fs.writeFileSync(CAMERA, Buffer.concat([desk, desk, desk]))
  await show(maker, '<body style="margin:0;background:#fff"><svg width="300" height="120"><path d="M20 80C60 10 90 120 130 50S220 20 270 70" fill="none" stroke="#123a8c" stroke-width="9"/></svg></body>', 300, 120)
  fs.writeFileSync(SIGNATURE, await capture(maker))
  await show(maker, '<body style="margin:0;background:#fff;font:44px/1.7 Arial;padding:120px;width:960px"><b>SURAT KETERANGAN</b><br>Nama lengkap Budi Santoso<br>Alamat Jalan Melati Bandung</body>', 1200, 1697)
  const scanImage = await capture(maker)
  await show(maker, '<body style="margin:0;background:linear-gradient(#e8e4da,#c9c2b2)"></body>', 1200, 1697)
  const blankImage = await capture(maker)
  maker.ws.close()
  const closed = new Promise((resolve) => chrome.once('exit', resolve))
  chrome.kill()
  await closed

  const scan = await PDFDocument.create()
  scan.addPage([595, 842]).drawImage(await scan.embedPng(scanImage), { x: 0, y: 0, width: 595, height: 842 })
  fs.writeFileSync(SCAN, await scan.save())
  // Halaman kedua hanya gambar tanpa tulisan.
  scan.addPage([595, 842]).drawImage(await scan.embedPng(blankImage), { x: 0, y: 0, width: 595, height: 842 })
  fs.writeFileSync(SCAN_BLANK, await scan.save())
  const plain = await PDFDocument.create()
  const font = await plain.embedFont(StandardFonts.Helvetica)
  for (let index = 0; index < 3; index++) plain.addPage([595, 842]).drawText(`Isi halaman ${index + 1}`, { x: 200, y: 500, size: 18, font })
  fs.writeFileSync(PLAIN, await plain.save())
  const form = await PDFDocument.create()
  const formPage = form.addPage([595, 842])
  form.getForm().createTextField('nama').addToPage(formPage, { x: 40, y: 700, width: 300, height: 24 })
  fs.writeFileSync(FORM, await form.save())

  const { send, waitEvent, errors, ws, state } = await launch(['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${CAMERA}`])
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DOWNLOADS })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    navigator.canShare = (data) => Boolean(data?.files?.length)
    navigator.share = async (data) => { window.__shared = data.files.map((file) => [file.name, file.type, file.size]) }` })

  const evaluate = async (expression) => {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (response.exceptionDetails) throw new Error(`${response.exceptionDetails.exception?.description ?? response.exceptionDetails.text} (${state.page})`)
    return response.result.value
  }
  const until = async (expression, timeout = 15000) => {
    const end = Date.now() + timeout
    while (Date.now() < end) {
      if (await evaluate(`Boolean(${expression})`)) return true
      await sleep(150)
    }
    return false
  }
  const go = async (route) => {
    state.page = route
    const loaded = waitEvent('Page.loadEventFired')
    await send('Page.navigate', { url: `${BASE_URL}${route}` })
    await loaded
    await until(`document.querySelector('input[type=file]')`)
  }
  const upload = async (files, selector = 'input[type=file]') => {
    await until(`document.querySelector(${JSON.stringify(selector)})`)
    const { result } = await send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` })
    await send('DOM.setFileInputFiles', { files, objectId: result.objectId })
  }
  const button = (text) => `[...document.querySelectorAll('button')].find((b) => (b.textContent.trim().startsWith(${JSON.stringify(text)}) || b.getAttribute('aria-label') === ${JSON.stringify(text)}) && !b.disabled)`
  const click = async (text, timeout = 15000) => {
    if (!await until(`Boolean(${button(text)})`, timeout)) throw new Error(`Tombol "${text}" tidak tersedia di ${state.page}`)
    await evaluate(`${button(text)}.click()`)
    await sleep(120)
  }
  const type = (selector, value) => evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)})
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement
    Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)})
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
  })()`)
  const body = () => evaluate('document.body.innerText')
  const download = async (extension, timeout = 30000) => {
    const end = Date.now() + timeout
    while (Date.now() < end) {
      const name = fs.readdirSync(DOWNLOADS).find((item) => item.endsWith(extension))
      if (name) {
        await sleep(150)
        const target = path.join(WORK, `${checks}-${name}`)
        fs.renameSync(path.join(DOWNLOADS, name), target)
        return target
      }
      await sleep(150)
    }
    throw new Error(`Unduhan ${extension} tidak muncul di ${state.page}`)
  }
  const mouse = (kind, x, y) => send('Input.dispatchMouseEvent', { type: kind, x, y, button: 'left', buttons: kind === 'mouseReleased' ? 0 : 1, clickCount: 1 })
  const tapPage = async (page, u, v) => {
    const box = await evaluate(`(() => { const el = document.querySelector('[data-page="${page}"]'); el.scrollIntoView({ block: 'start', behavior: 'instant' }); const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()`)
    const [x, y] = [box[0] + box[2] * u, box[1] + box[3] * v]
    await mouse('mousePressed', x, y)
    await mouse('mouseReleased', x, y)
    await sleep(200)
  }
  const shot = async (name) => { if (SHOTS) fs.writeFileSync(path.join(SHOTS, `${name}.png`), await capture({ send })) }
  const wordXml = (file) => run('unzip', ['-p', file, 'word/document.xml']).stdout
  const plainXml = (xml) => xml.replace(/<w:tab\/>/g, ' ').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '')

  /** Bagian yang gagal tidak menghentikan bagian lain. E2E_ONLY=Word,Scan memilih bagian. */
  const section = async (name, test) => {
    const only = process.env.E2E_ONLY?.split(',')
    if (only && !only.some((part) => name.includes(part))) return
    console.log(`\n${name}`)
    try { await test() } catch (error) { check(false, `${name} selesai`, error.message) }
  }

  let locked = ''
  await section('Kunci PDF', async () => {
    await go('/tools/lock-pdf/')
    await upload([PLAIN])
    await until(`document.querySelector('[aria-label="Kata sandi"]')`)
    await type('[aria-label="Kata sandi"]', 'Rahasia-Kopi 7')
    await type('[aria-label="Ulangi kata sandi"]', 'Rahasia-Kopi')
    await sleep(150)
    check((await body()).includes('belum sama'), 'kata sandi yang berbeda ditolak')
    await type('[aria-label="Ulangi kata sandi"]', 'Rahasia-Kopi 7')
    await evaluate(`[...document.querySelectorAll('label')].find((l) => l.textContent.includes('Mencetak')).querySelector('input').click()`)
    await click('Kunci dan unduh PDF')
    locked = await download('.pdf')
    check(/Incorrect password/.test(pdfInfo(locked)), 'berkas tidak bisa dibuka tanpa kata sandi')
    check(/AES-256/.test(pdfInfo(locked, '-upw', 'Rahasia-Kopi 7')) && /print:no copy:yes/.test(pdfInfo(locked, '-upw', 'Rahasia-Kopi 7')), 'AES-256 dan izin cetak dimatikan')
    await shot('kunci')
  })
  await section('Bagikan', async () => {
    await click('Bagikan')
    const shared = await evaluate('window.__shared')
    check(shared?.[0]?.[0] === 'surat-terkunci.pdf' && shared[0][1] === 'application/pdf' && shared[0][2] === fs.statSync(locked).size, 'hasil terakhir dibagikan utuh', JSON.stringify(shared))
  })
  await section('Buka Kunci PDF', async () => {
    await go('/tools/unlock-pdf/')
    await upload([locked])
    await until(`document.querySelector('[aria-label="Kata sandi PDF"]')`)
    await type('[aria-label="Kata sandi PDF"]', 'salah')
    await click('Buka kunci dan unduh')
    await until(`document.body.innerText.toLowerCase().includes('sandi salah') || document.body.innerText.toLowerCase().includes('tidak cocok')`)
    check(fs.readdirSync(DOWNLOADS).length === 0 && /salah|tidak cocok/i.test(await body()), 'kata sandi salah ditolak')
    await type('[aria-label="Kata sandi PDF"]', 'Rahasia-Kopi 7')
    await click('Buka kunci dan unduh')
    const unlocked = await download('.pdf')
    check(/Encrypted:\s+no/.test(pdfInfo(unlocked)) && pdfText(unlocked).includes('Isi halaman 3'), 'salinan terbuka tanpa kata sandi')
  })
  await section('Tulis di PDF (berkas berkata sandi)', async () => {
    await go('/tools/write-on-pdf/')
    await upload([locked])
    await until(`document.querySelector('input[type=password]')`)
    await type('input[type=password]', 'Rahasia-Kopi 7')
    await click('Buka')
    check(await until(`document.querySelector('[data-page="0"] canvas') && document.querySelector('[aria-label="Isi teks"]')`), 'dokumen terbuka dengan panel teks')
    check(await until(`!document.querySelector('header nav[aria-label="Navigasi utama"]')`, 3000), 'kop situs disembunyikan saat mengedit')
    await click('Centang')
    await tapPage(0, 0.3, 0.2)
    await tapPage(0, 0.3, 0.26)
    await type('[aria-label="Isi teks"]', 'Budi Santoso, 24 Desember')
    await sleep(100)
    await click('Taruh teks')
    await tapPage(0, 0.5, 0.33)
    check(await evaluate(`document.querySelectorAll('[data-page="0"] [data-overlay]').length`) === 3, 'dua centang dan satu teks menempel')
    await shot('tulis')
    for (const size of ['14', '18', '22', '26']) await type('[aria-label="Ukuran teks dan tanda"]', size)
    await sleep(150)
    const widthOf = `parseFloat(document.querySelectorAll('[data-page="0"] [data-overlay]')[2].style.width)`
    const wide = await evaluate(widthOf)
    await click('Urungkan')
    check(await evaluate(widthOf) < wide * 0.6, 'geseran slider dibatalkan dengan satu Urungkan')
    await click('Unduh PDF')
    const written = await download('.pdf')
    check(pdfText(written).includes('Budi Santoso, 24 Desember') && pdfText(written).includes('Isi halaman 1'), 'teks tetap berupa teks di hasil')
    check(/Encrypted:\s+no/.test(pdfInfo(written)), 'hasil dari berkas terkunci bisa dibuka')
  })
  await section('Stempel PDF', async () => {
    await go('/tools/stamp-pdf/')
    await upload([PLAIN])
    await click('Tempel di halaman')
    await until(`document.querySelector('[data-overlay]')`)
    await shot('stempel')
    await click('Unduh PDF')
    const stamped = await download('.pdf')
    const ppm = run('pdftoppm', ['-r', '60', '-f', '1', '-l', '1', stamped, path.join(WORK, 'stempel')])
    const raster = fs.readFileSync(path.join(WORK, fs.readdirSync(WORK).find((name) => name.startsWith('stempel') && name.endsWith('.ppm'))))
    let red = 0
    for (let index = 20; index < raster.length - 2; index += 3) if (raster[index] > 130 && raster[index + 1] < 110 && raster[index + 2] < 110) red++
    check(ppm.status === 0 && red > 60, 'stempel merah tercetak', String(red))
  })
  await section('Paraf semua halaman', async () => {
    await go('/')
    await upload([PLAIN])
    await until(`document.querySelector('[data-page="0"] canvas')`)
    await click('Pakai foto')
    await upload([SIGNATURE], 'input[type=file][accept*="image"], input[type=file][accept*="png"]')
    await sleep(700)
    await click('Simpan dulu, tempel nanti')
    await click('Paraf semua halaman')
    await click('Tempel paraf di 3 halaman')
    await until(`document.querySelectorAll('[data-overlay]').length >= 1`)
    await sleep(400)
    await shot('paraf')
    await click('Unduh PDF')
    const initialed = await download('.pdf')
    const images = run('pdfimages', ['-list', initialed]).stdout.split('\n').filter((line) => / image /.test(line)).map((line) => line.trim().split(/\s+/)[0])
    check(['1', '2', '3'].every((page) => images.includes(page)), 'paraf ada di ketiga halaman', images.join(','))
  })
  await section('Nomor Halaman PDF', async () => {
    await go('/tools/page-numbers/')
    await upload([PLAIN])
    await until(`document.querySelectorAll('input[type=number]').length >= 2`)
    await type('input[type=number]', '2')
    await sleep(500)
    await shot('nomor')
    await click('Unduh PDF bernomor')
    const numbered = await download('.pdf')
    const numbers = [1, 2, 3].map((page) => pdfText(numbered, '-f', String(page), '-l', String(page)).replace(/Isi halaman \d/, '').trim())
    check(numbers[0] === '' && numbers[1] === '1' && numbers[2] === '2', 'sampul dilewati, nomor mulai dari 1', numbers.join('|'))
  })
  await section('Potong Margin PDF', async () => {
    await go('/tools/crop-pdf/')
    await upload([PLAIN])
    await click('Kenali margin otomatis')
    await until(`document.body.innerText.includes('batas yang aman')`)
    await until(`document.querySelector('[aria-label="Area potong"] canvas, [aria-label="Area potong"] img')`)
    const grip = await evaluate(`(() => { const el = document.querySelector('[data-crop=left]'); el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(), a = document.querySelector('[aria-label="Area potong"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, a.left, a.width] })()`)
    await mouse('mousePressed', grip[0], grip[1])
    await mouse('mouseMoved', grip[2] + grip[3] * 0.2, grip[1])
    await mouse('mouseReleased', grip[2] + grip[3] * 0.2, grip[1])
    await sleep(200)
    await shot('potong')
    await click('Potong dan unduh PDF')
    const cropped = await download('.pdf')
    const box = /CropBox:\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(pdfInfo(cropped, '-box'))?.slice(1).map(Number) ?? []
    check(Math.abs(box[0] - 119) < 4 && box[1] > 300 && box[2] < 420 && box[3] < 640, 'margin otomatis dan geseran tepi dipakai', box.join(' '))
  })
  await section('Ratakan formulir', async () => {
    await go('/tools/fill-pdf-form/')
    await upload([FORM])
    await until(`document.querySelector('input[type=text], input:not([type])')`)
    await type('input[type=text], input:not([type])', 'Rina Wati')
    await evaluate(`[...document.querySelectorAll('label')].find((l) => l.textContent.includes('Ratakan isian')).querySelector('input').click()`)
    await evaluate(`[...document.querySelectorAll('main button')].filter((b) => /unduh/i.test(b.textContent)).at(-1).click()`)
    const flat = await download('.pdf')
    check(/Form:\s+none/.test(pdfInfo(flat)) && pdfText(flat).includes('Rina Wati'), 'isian menyatu dengan halaman')
    await go('/tools/flatten-pdf/')
    await upload([PLAIN])
    await click('Ratakan dan unduh PDF')
    check(await until(`document.body.innerText.includes('sudah rata')`), 'PDF tanpa kolom diberi tahu')
  })
  await section('Ambil Teks PDF', async () => {
    await go('/tools/pdf-to-text/')
    await upload([LETTER])
    await until(`document.querySelector('[aria-label="Teks dari PDF"]')`)
    const text = await evaluate(`document.querySelector('[aria-label="Teks dari PDF"]').value`)
    check(/Undangan rapat anggota/.test(text) && text.indexOf('Kolom kiri') < text.indexOf('Kolom kanan'), 'teks dan urutan kolom benar')
    check(!/[a-z]  +[a-z]/.test(text) && /rapat tahunan yang membahas/.test(text.replace(/\n/g, ' ')), 'spasi antarkata benar')
    await click('Unduh .txt')
    check(fs.readFileSync(await download('.txt'), 'utf8').includes('KOPERASI MAJU BERSAMA'), 'berkas .txt terunduh')
    await upload([SCAN]).catch(() => {})
    await go('/tools/pdf-to-text/')
    await upload([SCAN])
    await click('Baca 1 halaman dengan OCR')
    await until(`document.querySelector('[aria-label="Teks dari PDF"]')`, 60000)
    check(/Budi Santoso/.test(await evaluate(`document.querySelector('[aria-label="Teks dari PDF"]')?.value ?? ''`)), 'halaman scan dibaca OCR')
  })
  await section('PDF ke Word', async () => {
    await go('/tools/pdf-to-word/')
    await upload([LETTER])
    await click('Ubah ke Word')
    const word = await download('.docx')
    const xml = wordXml(word)
    const words = plainXml(xml)
    check(run('unzip', ['-t', word]).status === 0 && /rapat tahunan yang membahas laporan keuangan, rencana kerja, serta pemilihan pengawas/.test(words), 'paragraf menyambung utuh')
    check((xml.match(/<w:tbl>/g) ?? []).length >= 1 && /1\.250\.000/.test(words), 'tabel menjadi tabel Word')
    check(/<w:b\/>/.test(xml) && /<w:i\/>/.test(xml) && /<w:b w:val="false"/.test(xml) && /<w:hyperlink/.test(xml), 'tebal, miring, dan tautan terbawa')
    check(/<w:drawing>/.test(xml), 'logo terbawa')
    check(words.indexOf('Kolom kiri') < words.indexOf('Kolom kanan') && (xml.match(/<w:sectPr/g) ?? []).length === 2, 'dua kolom berurutan, dua halaman')
    if (SHOTS) fs.copyFileSync(word, path.join(SHOTS, 'hasil.docx')), fs.copyFileSync(LETTER, path.join(SHOTS, 'sumber.pdf'))
    await go('/tools/pdf-to-word/')
    await upload([SCAN])
    await click('Ubah ke Word')
    const scanWord = await download('.docx', 60000)
    check(/Budi Santoso/.test(plainXml(wordXml(scanWord))), 'halaman scan menjadi teks Word')
  })
  await section('PDF to Word (Inggris)', async () => {
    await go('/en/tools/pdf-to-word/')
    await upload([SCAN_BLANK])
    await click('Convert to Word')
    const xml = wordXml(await download('.docx', 60000))
    check(/Budi Santoso/.test(plainXml(xml)) && /<w:drawing>/.test(xml), 'halaman tanpa tulisan menjadi gambar, halaman lain tetap teks')
  })
  await section('Simpanan lama', async () => {
    await go('/tools/batch-sign/')
    const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    await evaluate(`(() => {
      localStorage.setItem('ttd-pdf:signatures', ${JSON.stringify(JSON.stringify({ version: 2, enabled: true, signatures: [{ id: 'lama', kind: 'stempel', dataUrl: pixel, aspect: 1 }] }))})
      localStorage.setItem('ttd-pdf:batch-sign-templates', ${JSON.stringify(JSON.stringify([{ name: 'Template lama', settings: { position: 'kanan-bawah', pageMode: 'last', width: 26, caption: { name: '', role: '', date: '' }, initials: false, initialsPosition: 'kiri-bawah', initialsWidth: 12 } }]))})
    })()`)
    await go('/tools/batch-sign/')
    await upload([PLAIN])
    check(await until(`document.body.innerText.includes('Template lama') || [...document.querySelectorAll('option')].some((o) => o.textContent.includes('Template lama'))`, 5000), 'template lama tetap ada')
    check(await evaluate(`!document.querySelector('main img[src^="data:image/png"]')`), 'stempel lama tidak dianggap tanda tangan')
    await evaluate(`localStorage.removeItem('ttd-pdf:signatures'); localStorage.removeItem('ttd-pdf:batch-sign-templates')`)
  })
  await section('Scan Dokumen', async () => {
    await go('/tools/scan-document/')
    await upload([TABLE_PHOTO])
    check(await until(`document.querySelectorAll('[data-scan-ready=true]').length === 1`), 'foto diluruskan')
    const corners = await evaluate(`[...document.querySelectorAll('[data-corner]')].flatMap((el) => [parseFloat(el.style.left), parseFloat(el.style.top)])`)
    check(!(await body()).includes('belum dikenali') && corners[0] > 5 && corners[0] < 30 && corners[4] > 70 && corners[4] < 95, 'tepi kertas dikenali', corners.map((value) => value.toFixed(1)).join(' '))
    await sleep(300)
    await shot('scan')
    await click('Foto halaman berikutnya')
    check(await until(`Boolean(${button('Ambil foto')})`), 'kamera terbuka')
    await sleep(500)
    await shot('kamera')
    await click('Ambil foto')
    check(await until(`document.querySelectorAll('[data-scan-ready=true]').length === 2`), 'halaman dari kamera masuk')
    await click('Selesai')
    check(!(await evaluate(`Boolean(document.querySelector('video'))`)), 'kamera ditutup setelah selesai')
    await click('Buat PDF (2 halaman)')
    const scanned = await download('.pdf')
    check(/Pages:\s+2/.test(pdfInfo(scanned)), 'dua halaman scan menjadi satu PDF')
    if (SHOTS) run('pdftoppm', ['-r', '70', '-png', scanned, path.join(SHOTS, 'hasil-scan')])
  })

  if (SHOTS && !process.env.E2E_ONLY) {
    for (const [name, route] of [['beranda', '/'], ['alat', '/tools/'], ['faq', '/faq/'], ['artikel', '/guides/convert-pdf-to-word/']]) {
      for (const [size, width, height] of [['desktop', 1280, 1700], ['hp', 390, 1500]]) {
        await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: size === 'hp' })
        await go(route).catch(() => {})
        await sleep(500)
        await shot(`${name}-${size}`)
      }
    }
  }
  check(errors.length === 0, 'tidak ada error konsol', JSON.stringify(errors.slice(0, 3)))
  ws.close()
} catch (error) {
  exitCode = 1
  console.error('\nE2E fitur gagal:', error.message)
} finally {
  chrome?.kill()
  server?.kill()
  console.log(`\n${checks - failures.length}/${checks} pemeriksaan lolos`)
  if (failures.length) {
    console.log('Gagal:', failures.join(', '))
    exitCode = 1
  }
  if (process.env.E2E_KEEP) console.log('Artefak:', WORK)
  process.exit(exitCode)
}
