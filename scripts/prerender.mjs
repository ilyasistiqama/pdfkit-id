#!/usr/bin/env node
/**
 * Prerender setiap rute menjadi HTML statis. Dijalankan plugin di vite.config.ts pada akhir build.
 * Hasilnya: dist/index.html, dist/tools/merge-pdf/index.html, dst. dalam bahasa Indonesia,
 * salinan bahasa Inggris di dist/en/, plus sitemap.xml, robots.txt, 404.html, dan ads.txt.
 * Semua tetap statis (cocok untuk GitHub Pages) tanpa server.
 */
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const DIST = path.join(process.cwd(), 'dist')
const TEMPLATE = path.join(DIST, 'index.html')
const BUNDLE = path.join(process.cwd(), '.prerender', 'prerender.js')

const siteUrl = (process.env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '')
const base = (process.env.BASE_PATH ?? '/').replace(/\/+$/, '')

for (const [file, build] of [[TEMPLATE, 'vite build'], [BUNDLE, 'vite build --config vite.prerender.config.ts']]) {
  if (fs.existsSync(file)) continue
  console.error(`${path.relative(process.cwd(), file)} tidak ada. Jalankan "${build}" lebih dulu.`)
  process.exit(1)
}

// Bahasa dibaca sekali saat bundel dimuat, jadi tiap bahasa memakai proses sendiri.
if (!process.env.SITE_LANG) {
  const template = fs.readFileSync(TEMPLATE, 'utf8')
  const run = promisify(execFile)
  await Promise.all(['id', 'en'].map(async (lang) => {
    const { stdout } = await run(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, SITE_LANG: lang, PAGE_TEMPLATE: template } })
    process.stdout.write(stdout)
  }))
  process.exit(0)
}

const lang = process.env.SITE_LANG
const prefix = lang === 'en' ? '/en' : ''
const template = process.env.PAGE_TEMPLATE
const { renderRoute, siteRoutes, CONTENT_UPDATED, LEGACY_PATHS } = await import(pathToFileURL(BUNDLE).href)
const withSlash = (route) => `${prefix}${route.replace(/\/+$/, '')}/`

/**
 * Ganti judul/deskripsi bawaan dengan tag rute, lalu sisipkan sebelum </head>.
 * Tag hasil build (script bundle, manifest, dsb.) tetap dipertahankan.
 */
function writePage(route, target) {
  const { html, head } = renderRoute(route)
  const page = template
    .replace('<html lang="id">', `<html lang="${lang}">`)
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, '')
    .replace('</head>', () => `  ${head}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root" data-path="${base}${withSlash(route)}">${html}</div>`)
  const file = path.join(DIST, target)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, page)
}

const routes = siteRoutes()
for (const { path: route } of [...routes, { path: '/offline' }]) writePage(route, path.join(withSlash(route), 'index.html'))

if (lang === 'id') {
  // Satu berkas untuk semua alamat tak dikenal; bahasanya disesuaikan di browser.
  writePage('/404', '404.html')

  // Tautan lama tetap sampai ke halaman barunya.
  for (const [from, to] of Object.entries(LEGACY_PATHS)) {
    const target = `${base}${to}/`
    const file = path.join(DIST, from, 'index.html')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Halaman dipindahkan</title>
    <link rel="canonical" href="${siteUrl ? `${siteUrl}${to}/` : target}" />
    <meta http-equiv="refresh" content="0; url=${target}" />
  </head>
  <body><p>Halaman ini pindah ke <a href="${target}">${target}</a>.</p></body>
</html>
`)
  }

  // Sitemap hanya berguna dengan URL absolut.
  if (siteUrl) {
    const urls = routes.flatMap((route) => ['', '/en'].map((langPath) => {
      const loc = `${siteUrl}${langPath}${route.path.replace(/\/+$/, '')}/`
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${CONTENT_UPDATED}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${route.priority.toFixed(1)}</priority>\n  </url>`
    })).join('\n')
    fs.writeFileSync(path.join(DIST, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
  } else {
    console.log('VITE_SITE_URL kosong, sitemap dilewati.')
  }
  fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''}`)

  // ads.txt hanya ditulis bila publisher AdSense sudah diisi.
  const publisher = /ca-pub-(\d+)/.exec(process.env.VITE_ADSENSE_CLIENT ?? '')?.[1]
  if (publisher) fs.writeFileSync(path.join(DIST, 'ads.txt'), `google.com, pub-${publisher}, DIRECT, f08c47fec0942fa0\n`)
}

console.log(`Prerender ${lang}: ${routes.length} rute (base "${base || '/'}")`)
