/**
 * Membuat situs pengalih untuk alamat GitHub Pages yang lama: tiap halaman di dist/ menjadi
 * halaman kecil yang membuka halaman yang sama di alamat baru.
 *
 *   BASE_PATH=/pdfkit-id/ npm run build
 *   BASE_PATH=/pdfkit-id/ node scripts/redirect-site.mjs https://uruspdf.ilyasistiqama.id
 *
 * Hasilnya di dist-redirect/.
 */
import fs from 'node:fs'
import path from 'node:path'

const target = (process.argv[2] ?? '').replace(/\/+$/, '')
if (!/^https?:\/\/[^/\s"'<>]+$/.test(target)) throw new Error('Isi alamat baru, misalnya https://contoh.id')
const base = process.env.BASE_PATH ?? '/'
const DIST = path.join(process.cwd(), 'dist')
const OUT = path.join(process.cwd(), 'dist-redirect')

const page = (lang, url, script) => {
  const [title, text] = lang === 'en'
    ? ['UrusPDF has moved', 'UrusPDF has a new address:']
    : ['UrusPDF pindah alamat', 'UrusPDF sekarang ada di alamat baru:']
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${script}
</head>
<body style="font: 1.1rem/1.6 system-ui, sans-serif; max-width: 32rem; margin: 20vh auto; padding: 0 1.25rem">
<p>${text}<br><a href="${url}">${url}</a></p>
</body>
</html>
`
}

fs.rmSync(OUT, { recursive: true, force: true })
const files = fs.readdirSync(DIST, { recursive: true }).filter((file) => path.basename(file) === 'index.html')
for (const file of files) {
  const folder = path.dirname(file).split(path.sep).join('/')
  const url = `${target}/${folder === '.' ? '' : `${folder}/`}`
  fs.mkdirSync(path.join(OUT, folder), { recursive: true })
  // Tanpa noindex: mesin pencari perlu membaca halaman ini untuk tahu alamatnya pindah.
  fs.writeFileSync(path.join(OUT, file), page(folder === 'en' || folder.startsWith('en/') ? 'en' : 'id', url, `<link rel="canonical" href="${url}">
<script>location.replace(${JSON.stringify(url)} + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${url}">`))
}
if (files.length < 80) throw new Error(`Hanya ${files.length} halaman ditemukan di dist/`)

// Alamat lain, misalnya tanpa garis miring atau yang memang tidak ada: jalurnya dibawa ke situs baru.
fs.writeFileSync(path.join(OUT, '404.html'), page('id', `${target}/`, `<script>
var base = ${JSON.stringify(base)}
var path = location.pathname.indexOf(base) === 0 ? location.pathname.slice(base.length) : ''
location.replace(${JSON.stringify(`${target}/`)} + path + location.search + location.hash)
</script>`))

// Aplikasi yang sudah terpasang membuka simpanannya sendiri, bukan halaman pengalih. Pengganti sw.js ini
// menghapus simpanan itu lalu mencopot diri. Sengaja tanpa skipWaiting: baru berlaku setelah semua tab
// lama ditutup, supaya dokumen yang sedang dikerjakan tidak hilang.
// Simpanan aplikasi lain di github.io yang sama tidak disentuh.
fs.writeFileSync(path.join(OUT, 'sw.js'), `self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (name) {
      return name.endsWith(self.registration.scope) || name === 'pdf-engine'
    }).map(function (name) { return caches.delete(name) }))
  }).then(function () { return self.registration.unregister() }))
})
`)
console.log(`${files.length} halaman dialihkan ke ${target}`)
