import { createWorker, OEM, PSM, type Bbox, type Page, type Worker } from 'tesseract.js'
import workerUrl from 'tesseract.js/dist/worker.min.js?url'

import { t } from '../i18n'
import { engineError } from './online'
import { preparePhotoCanvas } from './photoCanvas'
import { NoTextError } from './photoInput'
import { coversPhotoLine, findColorLogos, findPhotoGraphics } from './photoGraphics'
import { findColorOverlay, fixOcrText, identifyRules, isNoiseRow, unrotatePoint, identifyUnderlines, layoutRows, readOcrRow, reconcileRows, restoreFieldColons, type PhotoLayout } from './photoLayout'

export type OcrLanguage = 'ind' | 'eng' | 'ind+eng'

function readRows(data: Page, width: number, x = 0, y = 0) {
  return data.blocks?.flatMap((block) =>
    block.paragraphs.flatMap((paragraph) => paragraph.lines.map((line) => readOcrRow(line, width, x, y))),
  ) ?? []
}

async function readOverlay(worker: Worker, source: HTMLCanvasElement, color: Bbox) {
  const x = Math.max(0, Math.floor(color.x0 - source.width * 0.08))
  const y = Math.max(0, Math.floor(color.y0 - source.height * 0.055))
  const crop = document.createElement('canvas')
  crop.width = Math.min(source.width, Math.ceil(color.x1 + source.width * 0.18)) - x
  crop.height = Math.min(source.height, Math.ceil(color.y1 + source.height * 0.04)) - y
  const context = crop.getContext('2d')
  if (!context) return []
  context.drawImage(source, x, y, crop.width, crop.height, 0, 0, crop.width, crop.height)
  const image = context.getImageData(0, 0, crop.width, crop.height)
  // Kanal paling terang mengurangi warna tinta cap dan mempertahankan cetakan hitam.
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.max(image.data[i], image.data[i + 1], image.data[i + 2]) < 106 ? 0 : 255
    image.data[i] = image.data[i + 1] = image.data[i + 2] = value
  }
  context.putImageData(image, 0, 0)
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK })
    const { data } = await worker.recognize(crop, {}, { blocks: true })
    return readRows(data, source.width, x, y)
  } finally {
    crop.width = 0
    crop.height = 0
  }
}

export async function withOcrWorker<T>(
  language: OcrLanguage,
  signal: AbortSignal,
  onProgress: (progress: number) => void,
  run: (worker: Worker) => Promise<T>,
): Promise<T> {
  let worker: Worker | undefined
  let onAbort = () => {}
  try {
    signal.throwIfAborted()
    return await new Promise<T>((resolve, reject) => {
      onAbort = () => reject(signal.reason)
      signal.addEventListener('abort', onAbort, { once: true })
      // Sebagian galat inisialisasi dilaporkan melalui errorHandler.
      void createWorker(language, OEM.LSTM_ONLY, {
        workerPath: workerUrl,
        corePath: `${import.meta.env.BASE_URL}ocr/core`,
        langPath: `${import.meta.env.BASE_URL}ocr`,
        workerBlobURL: false,
        cacheMethod: 'none',
        errorHandler: (error) => reject(worker ? error : engineError(error)),
        logger: ({ status, progress }) => {
          if (!signal.aborted && status === 'recognizing text') onProgress(progress)
        },
      }).catch((error) => { throw engineError(error) }).then(async (initialized) => {
        if (signal.aborted) {
          await initialized.terminate()
          return
        }
        worker = initialized
        resolve(await run(worker))
      }).catch(reject)
    })
  } finally {
    signal.removeEventListener('abort', onAbort)
    await worker?.terminate()
  }
}

async function readPage(worker: Worker, canvas: HTMLCanvasElement, rotateAuto: boolean) {
  await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO })
  let { data } = await worker.recognize(canvas, { rotateAuto }, { blocks: true })
  if (!data.text.trim()) {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT })
    const result = await worker.recognize(canvas, { rotateAuto }, { blocks: true })
    data = result.data
  }
  return data
}

export type ScanLine = {
  text: string
  /** Ujung kiri dan kanan garis dasar dalam koordinat kanvas asli. */
  start: [number, number]
  end: [number, number]
  height: number
}

export async function readScanLines(worker: Worker, canvas: HTMLCanvasElement, skipWord?: (box: Bbox) => boolean): Promise<ScanLine[]> {
  const data = await readPage(worker, canvas, true)
  const radians = data.rotateRadians ?? 0
  const { width, height } = canvas
  const unrotate = (x: number, y: number) => unrotatePoint(x, y, radians, width, height)
  const original = ({ x0, y0, x1, y1 }: Bbox): Bbox => {
    // Kotak kecil satu kata cukup dipetakan lewat titik tengahnya.
    const [cx, cy] = unrotate((x0 + x1) / 2, (y0 + y1) / 2)
    const halfWidth = (x1 - x0) / 2
    const halfHeight = (y1 - y0) / 2
    return { x0: cx - halfWidth, x1: cx + halfWidth, y0: cy - halfHeight, y1: cy + halfHeight }
  }
  return readRows(data, width).flatMap((row) => {
    const groups: (typeof row.words)[] = [[]]
    for (const word of row.words) {
      const current = groups[groups.length - 1]
      if (skipWord?.(original(word.bbox))) {
        if (current.length) groups.push([])
      } else current.push(word)
    }
    return groups.filter((words) => words.length && !isNoiseRow(words)).map((words) => {
      const x0 = Math.min(...words.map(({ bbox }) => bbox.x0))
      const x1 = Math.max(...words.map(({ bbox }) => bbox.x1))
      // Median garis dasar lebih tahan terhadap huruf turun (g, p, y) daripada nilai maksimum.
      const baselines = words.map(({ bbox }) => bbox.y1).sort((a, b) => a - b)
      const baseline = baselines[Math.floor(baselines.length / 2)]
      const heights = words.map(({ bbox }) => bbox.y1 - bbox.y0)
      return {
        text: fixOcrText(words.map(({ text }) => text).join(' ')),
        start: unrotate(x0, baseline),
        end: unrotate(x1, baseline),
        height: Math.max(...heights),
      }
    })
  })
}

export async function recognizePhotoInWorker(worker: Worker, url: string, rotation: number): Promise<PhotoLayout> {
  const canvas = await preparePhotoCanvas(url, rotation, 2560)
  const { width, height } = canvas
  try {
    const data = await readPage(worker, canvas, true)
    const pixels = canvas.getContext('2d')?.getImageData(0, 0, width, height)
    const recognized = readRows(data, width)
    const color = pixels && findColorOverlay(pixels, recognized)
    const overlay = color ? await readOverlay(worker, canvas, color) : []
    const logos = pixels ? findColorLogos(pixels) : []
    const rows = recognized.map((row) => ({
      ...row,
      words: row.words.filter((word) => !logos.some((logo) => coversPhotoLine(logo, { bounds: word.bbox }))),
    }))
    const lines = layoutRows(reconcileRows(rows, overlay, color ?? null), width)
    if (!lines.length) {
      for (const text of data.text.trim().split(/\r?\n/)) {
        if (text.trim()) lines.push({ text: text.trim() })
      }
    }
    if (!lines.length) throw new NoTextError(t('Teks belum terbaca. Coba foto yang lebih tajam, terang, dan tegak.', 'No text could be read. Try a sharper, brighter, and straighter photo.'))
    if (pixels) {
      restoreFieldColons(pixels, lines)
      identifyUnderlines(pixels, lines)
    }
    const rules = pixels ? identifyRules(pixels, lines) : []
    const graphics = pixels ? findPhotoGraphics(pixels, lines, rules, color ?? null, logos) : []
    return { width, height, lines, rules, graphics }
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
}
