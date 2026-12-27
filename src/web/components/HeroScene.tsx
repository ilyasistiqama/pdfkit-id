import type { CSSProperties } from 'react'
import { t } from '../../i18n'

type Point = [number, number]

/** Goresan tanda tangan contoh dalam koordinat gambar. */
const STROKES: Point[][] = [
  [[96, 372], [103, 334], [113, 292], [108, 334], [101, 376]],
  [[106, 295], [128, 283], [135, 304], [116, 328], [138, 334], [140, 361], [109, 376]],
  [[145, 358], [155, 334], [162, 358], [169, 337], [176, 359], [183, 334], [188, 304], [188, 358], [200, 341], [207, 358], [216, 343], [231, 352], [255, 334]],
  [[121, 391], [169, 382], [241, 379]],
]

/** Kapan pena mulai dan selesai menulis, dalam persen satu putaran. */
const WRITE_START = 10
const WRITE_END = 44

/** Kurva Catmull-Rom supaya goresan luwes. */
function smooth(points: Point[]) {
  const out: Point[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]]
    for (let step = 0; step < 6; step++) {
      const u = step / 6
      out.push([0, 1].map((axis) => 0.5 * (2 * b[axis] + (c[axis] - a[axis]) * u
        + (2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * u * u
        + (3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * u ** 3)) as Point)
    }
  }
  return [...out, points[points.length - 1]]
}

const lengthOf = (points: Point[]) => points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0)

/**
 * Tinta dan pena memakai titik yang sama, jadi ujung pena selalu berada di ujung goresan.
 * Tiap putaran diawali dan diakhiri kertas yang sudah lengkap: tanpa animasi pun gambarnya utuh.
 */
function buildScene() {
  const lines = STROKES.map(smooth)
  const lengths = lines.map(lengthOf)
  const total = lengths.reduce((sum, length) => sum + length, 0)
  const pause = 1.6
  const speed = (WRITE_END - WRITE_START - pause * (lines.length - 1)) / total
  let at = WRITE_START
  let css = ''
  const pen: string[] = []
  const move = (percent: number, [x, y]: Point) => pen.push(`${percent.toFixed(2)}%{transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)}`)
  lines.forEach((line, index) => {
    const start = at
    let walked = 0
    line.forEach((point, i) => {
      if (i) walked += Math.hypot(point[0] - line[i - 1][0], point[1] - line[i - 1][1])
      if (i % 3 === 0 || i === line.length - 1) move(start + walked * speed, point)
    })
    at = start + lengths[index] * speed
    css += `@keyframes ink-${index}{0%{stroke-dashoffset:0;opacity:1}4%{stroke-dashoffset:0;opacity:0}4.1%,${start.toFixed(2)}%{stroke-dashoffset:1;opacity:0}${(start + 0.05).toFixed(2)}%{stroke-dashoffset:1;opacity:1}${at.toFixed(2)}%,100%{stroke-dashoffset:0;opacity:1}}`
    at += pause
  })
  css += `@keyframes pen-move{${pen.join('')}}`
  const paths = lines.map((line) => line.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''))
  return { css, paths }
}

const SCENE = buildScene()
/** Nama gerak lewat variabel, jadi hanya berlaku bila CSS mengizinkan animasi. */
const loop = (name: string) => ({ '--loop': name }) as CSSProperties
const BARS = [[70, 150, 300], [70, 164, 262], [70, 186, 288], [70, 200, 300], [70, 214, 176], [70, 236, 272], [70, 250, 210]]

/** Kertas yang ditandatangani, distempel, lalu siap dikirim: isi aplikasi ini dalam satu gambar. */
export function HeroScene({ className }: { className?: string }) {
  return (
    <div aria-hidden className={className}>
      <style>{SCENE.css}</style>
      <svg viewBox="0 0 460 480" preserveAspectRatio="xMidYMax meet" className="size-full overflow-visible">
        <g className="scene-sheet-back">
          <rect x="74" y="40" width="320" height="420" rx="5" fill="var(--sheet-back)" />
        </g>
        <g className="scene-sheet">
          <rect x="44" y="34" width="352" height="430" rx="5" fill="#000" opacity=".16" transform="translate(6 12)" className="scene-shadow" />
          <rect x="44" y="34" width="352" height="430" rx="5" fill="var(--sheet)" />
          <circle cx="86" cy="76" r="14" fill="none" stroke="#7f5d2a" strokeWidth="2" />
          <path d="M80 80c3-9 5-9 6-3s3 3 6-3" fill="none" stroke="#7f5d2a" strokeWidth="2" strokeLinecap="round" />
          <text x="112" y="74" className="font-serif" fontSize="17" fontWeight="600" fill="#1b1915">{t('Surat Perjanjian', 'Service Agreement')}</text>
          <text x="112" y="91" fontSize="10.5" fill="#6a6457">No. 014/KS/XII/2026</text>
          <path d="M70 112h300" stroke="#1b1915" strokeWidth="1.4" />
          <path d="M70 116h300" stroke="#1b1915" strokeWidth=".6" />
          {BARS.map(([x, y, width]) => <rect key={y} x={x} y={y} width={width} height="5" rx="2.5" fill="#d9d2c4" />)}
          <text x="96" y="273" fontSize="10.5" fontWeight="600" fill="#3a362f">{t('Pihak Pertama', 'First Party')}</text>
          <text x="286" y="273" fontSize="10.5" fontWeight="600" fill="#3a362f">{t('Pihak Kedua', 'Second Party')}</text>
          <path d="M92 408h140M282 408h92" stroke="#b9b1a1" strokeWidth="1" strokeDasharray="2 3" />
          <text x="96" y="424" fontSize="10.5" fill="#3a362f">Budi Santoso</text>
          <text x="286" y="424" fontSize="10.5" fill="#3a362f">Sari Lestari</text>

          {SCENE.paths.map((d, index) => (
            <path key={d} d={d} pathLength={1} className="scene-loop scene-ink" style={loop(`ink-${index}`)} />
          ))}
          <g className="scene-loop scene-stamp" style={loop('stamp-land')}>
            <g transform="rotate(-9 318 352)">
              <rect x="266" y="330" width="104" height="42" rx="6" fill="none" stroke="#b3362b" strokeWidth="3" />
              <rect x="271" y="335" width="94" height="32" rx="3" fill="none" stroke="#b3362b" strokeWidth="1" />
              <text x="318" y="356" fontSize="14" fontWeight="800" letterSpacing="1.2" textAnchor="middle" fill="#b3362b">{t('DISETUJUI', 'APPROVED')}</text>
            </g>
          </g>
          <g className="scene-loop scene-pen" style={loop('pen-move')}>
            <g className="scene-loop" style={loop('pen-show')}>
              <path d="M0 0l5-17 9 5z" fill="#d4b483" />
              <path d="M0 0l2-7 3.6 2z" fill="#1b1915" />
              <path d="M5-17L44-84c2-4 11 1 9 5L14-12z" fill="#2746a6" />
              <path d="M36-70L44-84c2-4 11 1 9 5l-8 14z" fill="#1b2f73" />
              <path d="M10-14.5L45-75" stroke="#fff" strokeOpacity=".35" strokeWidth="1.6" />
            </g>
          </g>
        </g>
        <g className="scene-loop scene-chip" style={loop('chip-in')}>
          <rect x="216" y="438" width="226" height="52" rx="16" fill="var(--surface)" stroke="var(--line)" />
          <circle cx="244" cy="464" r="13" fill="var(--ok)" />
          <path d="M238 464l4.5 4.5 8-9" fill="none" stroke="var(--surface)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <text x="267" y="460" fontSize="13" fontWeight="600" fill="var(--ink)">{t('Siap dikirim', 'Ready to send')}</text>
          <text x="267" y="477" fontSize="11.5" fill="var(--muted)">{t('perjanjian-ttd.pdf', 'agreement-signed.pdf')}</text>
        </g>
      </svg>
    </div>
  )
}
