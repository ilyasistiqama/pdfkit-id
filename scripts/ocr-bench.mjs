#!/usr/bin/env node
/**
 * Benchmark akurasi OCR pada foto dokumen yang sengaja dirusak seperti hasil
 * kamera HP: miring, bayangan, noise, blur, kompresi JPEG, dan resolusi rendah.
 * Teks dirender di browser, dirusak, lalu dibaca lewat pipeline OCR yang sama
 * dengan alat Foto ke Word dan PDF Bisa Dicari.
 *
 *   node scripts/ocr-bench.mjs            # semua skenario
 *   OCR_MIN=0.97 node scripts/ocr-bench.mjs   # gagal bila ada skenario di bawah ambang
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createServer } from 'vite'

const CHROME = process.env.CHROME ?? 'google-chrome'
const CDP_PORT = Number(process.env.BENCH_CDP_PORT ?? 9344)
const MIN = Number(process.env.OCR_MIN ?? 0)
const ONLY = process.env.OCR_ONLY?.split(',')
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), 'ttd-ocr-bench-'))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function characterAccuracy(expected, actual) {
  const normalize = (text) => Array.from(text.normalize('NFC').replace(/\s+/g, ' ').trim())
  const target = normalize(expected)
  const output = normalize(actual)
  let previous = Array.from({ length: output.length + 1 }, (_, index) => index)
  for (const [index, letter] of target.entries()) {
    const current = [index + 1]
    for (const [column, candidate] of output.entries()) {
      current.push(Math.min(current[column] + 1, previous[column + 1] + 1, previous[column] + Number(letter !== candidate)))
    }
    previous = current
  }
  return Math.max(0, 1 - previous[output.length] / target.length)
}

const LINES = [
  'PEMERINTAH KABUPATEN BANYUWANGI',
  'Nomor: 470/123/429.501/2026',
  'Perihal: Permohonan Keterangan Domisili',
  'Yang bertanda tangan di bawah ini menerangkan bahwa:',
  'Nama lengkap: Siti Rahmawati, S.Pd.',
  'Tempat/tgl lahir: Banyuwangi, 17 Agustus 1990',
  'Alamat: Jl. Diponegoro No. 45 RT 002/RW 005',
  'Benar-benar penduduk yang berdomisili di wilayah kami',
  'dan berkelakuan baik selama tinggal di lingkungan ini.',
  'Surat keterangan ini dibuat untuk keperluan pengajuan',
  'kredit usaha rakyat (KUR) sebesar Rp 25.000.000,-.',
  'Demikian surat ini dibuat agar dapat dipergunakan',
  'sebagaimana mestinya. Terima kasih atas perhatiannya.',
]

const SCENARIOS = {
  bersih: {},
  'kamera-miring': { rotate: 2.5, light: 0.25, noise: 10, blur: 0.6, jpeg: 0.7 },
  'bayangan-tebal': { shadow: 0.6, noise: 6, jpeg: 0.75 },
  'kertas-kusam': { paper: 0.55, contrast: 0.45, noise: 8, jpeg: 0.7 },
  'resolusi-rendah': { scale: 0.42, jpeg: 0.6 },
  'buram': { blur: 1.4, noise: 6, jpeg: 0.7 },
  'miring-6': { rotate: -6, light: 0.15, jpeg: 0.8 },
  'serif-kecil': { font: 'serif', size: 22, noise: 8, jpeg: 0.7, light: 0.2 },
  'teks-kecil': { size: 19, noise: 6, jpeg: 0.75, light: 0.15 },
  'teks-kecil-miring': { size: 19, rotate: 1.8, noise: 8, jpeg: 0.7, blur: 0.5 },
  'gabungan-berat': { rotate: 3.5, shadow: 0.45, paper: 0.3, noise: 14, blur: 0.9, jpeg: 0.55, scale: 0.6 },
}

/** Dijalankan di browser: render teks, rusak seperti foto kamera, lalu OCR. */
const browserBench = async ({ lines, scenarios, only, scanEdge }) => {
  const SCAN_EDGE = scanEdge
  const { recognizePhotoInWorker, withOcrWorker, readScanLines } = await import('/src/core/photoOcr.ts')
  const seed = { value: 1234567 }
  const random = () => ((seed.value = (seed.value * 1103515245 + 12345) % 2147483648) / 2147483648)
  const gaussian = () => Math.sqrt(-2 * Math.log(random() || 1e-9)) * Math.cos(2 * Math.PI * random())

  const render = (options) => {
    seed.value = 1234567
    const size = options.size ?? 30
    const family = options.font === 'serif' ? '"Times New Roman", "Liberation Serif", serif' : 'Arial, "Liberation Sans", sans-serif'
    const page = document.createElement('canvas')
    page.width = 1654
    page.height = 2339
    const ctx = page.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, page.width, page.height)
    ctx.fillStyle = '#111'
    let y = 200
    lines.forEach((line, index) => {
      ctx.font = `${index === 0 ? 'bold ' : ''}${index === 0 ? size + 6 : size}px ${family}`
      ctx.fillText(line, 150, y)
      y += size * 1.9
    })

    // Kamera: putar, kecilkan, beri latar meja di tepi.
    const scale = options.scale ?? 1
    const photo = document.createElement('canvas')
    photo.width = Math.round(page.width * scale)
    photo.height = Math.round(page.height * scale)
    const pctx = photo.getContext('2d')
    pctx.fillStyle = '#6b5a48'
    pctx.fillRect(0, 0, photo.width, photo.height)
    pctx.translate(photo.width / 2, photo.height / 2)
    pctx.rotate(((options.rotate ?? 0) * Math.PI) / 180)
    pctx.scale(scale * 0.96, scale * 0.96)
    if (options.blur) pctx.filter = `blur(${options.blur * scale}px)`
    pctx.drawImage(page, -page.width / 2, -page.height / 2)
    pctx.resetTransform()
    pctx.filter = 'none'

    const image = pctx.getImageData(0, 0, photo.width, photo.height)
    const { data, width, height } = image
    const contrast = options.contrast ?? 0
    const paper = options.paper ?? 0
    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        const i = (py * width + px) * 4
        // Cahaya tidak rata dari satu sisi dan bayangan tangan/HP di sudut.
        let gain = 1 - (options.light ?? 0) * (px / width + py / height) / 2
        if (options.shadow) {
          const dx = px / width - 0.15
          const dy = py / height - 0.85
          gain *= 1 - options.shadow * Math.exp(-(dx * dx + dy * dy) / 0.12)
        }
        const grain = options.noise ? gaussian() * options.noise : 0
        for (let c = 0; c < 3; c++) {
          let value = data[i + c]
          // Kertas kekuningan dan tinta pudar mengurangi kontras.
          value = value * (1 - contrast) + 128 * contrast + (c === 2 ? -40 : -10) * paper * (value / 255)
          data[i + c] = Math.max(0, Math.min(255, value * gain + grain))
        }
      }
    }
    pctx.putImageData(image, 0, 0)
    page.width = 0
    return new Promise((resolve) => photo.toBlob(resolve, 'image/jpeg', options.jpeg ?? 0.92))
  }

  const results = []
  await withOcrWorker('ind', new AbortController().signal, () => {}, async (worker) => {
    for (const [name, options] of Object.entries(scenarios)) {
      if (only && !only.includes(name)) continue
      const blob = await render(options)
      const url = URL.createObjectURL(blob)
      const started = performance.now()
      let word = ''
      let scan = ''
      try {
        const layout = await recognizePhotoInWorker(worker, url, 0)
        word = layout.lines.map((line) => line.text).join('\n')
      } catch (error) {
        word = `!${error.message}`
      }
      const wordTime = performance.now() - started
      try {
        const image = new Image()
        image.src = url
        await image.decode()
        // Tiru renderPdfCanvas: halaman scan dirender ulang dengan sisi panjang tetap.
        const fit = SCAN_EDGE / Math.max(image.naturalWidth, image.naturalHeight)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(image.naturalWidth * fit)
        canvas.height = Math.round(image.naturalHeight * fit)
        const cctx = canvas.getContext('2d')
        cctx.imageSmoothingQuality = 'high'
        cctx.drawImage(image, 0, 0, canvas.width, canvas.height)
        scan = (await readScanLines(worker, canvas)).map((line) => line.text).join('\n')
      } catch (error) {
        scan = `!${error.message}`
      }
      URL.revokeObjectURL(url)
      results.push({ name, word, scan, wordTime })
    }
  })
  return results
}

let chrome
let server
let ws
try {
  server = await createServer({ cacheDir: path.join(WORK, 'vite'), logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
  await server.listen()
  const { port } = server.httpServer.address()
  const base = `http://127.0.0.1:${port}${server.config.base}`

  chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--no-default-browser-check',
    '--disable-gpu', `--user-data-dir=${path.join(WORK, 'chrome')}`, 'about:blank',
  ], { stdio: 'ignore' })
  let target
  for (let i = 0; i < 80 && !target; i++) {
    try {
      target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json()).find((item) => item.type === 'page')
    } catch {}
    if (!target) await sleep(250)
  }
  ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
  let seq = 0
  const pending = new Map()
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message)
      pending.delete(message.id)
    }
  }
  const send = (method, params = {}) => new Promise((resolve) => {
    const id = ++seq
    pending.set(id, resolve)
    ws.send(JSON.stringify({ id, method, params }))
  })
  await send('Page.enable')
  await send('Page.navigate', { url: `${base}__bench__` })
  await sleep(1500)

  const expression = `(${browserBench})(${JSON.stringify({ lines: LINES, scenarios: SCENARIOS, only: ONLY, scanEdge: Number(process.env.OCR_SCAN_EDGE ?? 2400) })})`
  const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (response.result?.exceptionDetails || response.error) {
    throw new Error(JSON.stringify(response.result?.exceptionDetails ?? response.error).slice(0, 2000))
  }
  const results = response.result.result.value
  const expected = LINES.join(' ')
  let failed = 0
  const totals = { word: 0, scan: 0 }
  console.log('skenario'.padEnd(18), 'Foto→Word'.padStart(10), 'PDF scan'.padStart(10), 'waktu'.padStart(8))
  for (const { name, word, scan, wordTime } of results) {
    const a = characterAccuracy(expected, word)
    const b = characterAccuracy(expected, scan)
    totals.word += a
    totals.scan += b
    if (Math.min(a, b) < MIN) failed++
    console.log(name.padEnd(18), `${(a * 100).toFixed(2)}%`.padStart(10), `${(b * 100).toFixed(2)}%`.padStart(10), `${(wordTime / 1000).toFixed(1)}s`.padStart(8))
    if (process.env.OCR_VERBOSE && a < 1) console.log(`  word: ${word.replace(/\n/g, ' | ')}`)
    if (process.env.OCR_VERBOSE && b < 1) console.log(`  scan: ${scan.replace(/\n/g, ' | ')}`)
  }
  console.log('rata-rata'.padEnd(18), `${(totals.word / results.length * 100).toFixed(2)}%`.padStart(10), `${(totals.scan / results.length * 100).toFixed(2)}%`.padStart(10))
  if (failed) {
    console.error(`${failed} skenario di bawah ambang ${(MIN * 100).toFixed(1)}%`)
    process.exitCode = 1
  }
} finally {
  ws?.close()
  chrome?.kill()
  await server?.close()
  fs.rmSync(WORK, { recursive: true, force: true })
}
