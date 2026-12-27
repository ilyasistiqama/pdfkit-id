/**
 * Daftar rute tunggal sebagai sumber kebenaran untuk router, prerender, sitemap,
 * navigasi, dan service worker. File ini sengaja bebas React/JSX supaya bisa
 * diimpor juga oleh `vite.config.ts` dan skrip build Node.
 */

export const TOOL_GROUPS = {
  'tanda-tangan': 'Tanda tangan dan isi',
  'scan': 'Scan dan foto',
  'ubah': 'Ubah format',
  'halaman': 'Atur halaman',
  'ukuran': 'Perkecil dan bandingkan',
  'lindungi': 'Lindungi dokumen',
} as const

export type ToolGroup = keyof typeof TOOL_GROUPS

export type ToolSlug =
  | 'tulis-di-pdf'
  | 'isi-formulir-pdf'
  | 'stempel-pdf'
  | 'tanda-tangan-massal'
  | 'scan-dokumen'
  | 'foto-ke-pdf'
  | 'foto-ke-word'
  | 'pdf-bisa-dicari'
  | 'pdf-ke-word'
  | 'pdf-ke-teks'
  | 'pdf-ke-jpg'
  | 'gabung-pdf'
  | 'pisah-pdf'
  | 'susun-pdf'
  | 'putar-pdf'
  | 'nomor-halaman-pdf'
  | 'potong-margin-pdf'
  | 'workflow-pdf'
  | 'kompres-pdf'
  | 'kompres-jpg'
  | 'bandingkan-pdf'
  | 'kunci-pdf'
  | 'buka-kunci-pdf'
  | 'sensor-pdf'
  | 'watermark-pdf'
  | 'ratakan-pdf'

export type ToolMeta = {
  slug: ToolSlug
  name: string
  group: ToolGroup
  icon: string
  /** satu baris untuk kartu di beranda */
  tagline: string
  /** pengantar sekaligus meta description halaman */
  description: string
}

export const TOOLS: ToolMeta[] = [
  {
    slug: 'tulis-di-pdf', name: 'Tulis di PDF', group: 'tanda-tangan', icon: 'pen',
    tagline: 'Isi formulir scan: ketik teks, beri centang, silang, atau titik.',
    description: 'Ketik nama, tanggal, dan jawaban di mana saja pada halaman PDF. Bubuhkan centang, silang, atau titik, termasuk di formulir hasil scan.',
  },
  {
    slug: 'isi-formulir-pdf', name: 'Isi Formulir PDF', group: 'tanda-tangan', icon: 'form',
    tagline: 'Isi kolom formulir digital, lalu simpan hasilnya.',
    description: 'Isi kolom teks, kotak centang, dan pilihan pada formulir PDF. Isiannya bisa diratakan supaya tidak berubah saat dikirim.',
  },
  {
    slug: 'stempel-pdf', name: 'Stempel PDF', group: 'tanda-tangan', icon: 'stamp',
    tagline: 'Bubuhkan stempel dari gambar atau buat stempel teks.',
    description: 'Buat stempel teks seperti LUNAS atau pakai gambar stempel sendiri. Atur lebarnya dalam milimeter dan kepekatan tintanya.',
  },
  {
    slug: 'tanda-tangan-massal', name: 'Tanda Tangan Massal', group: 'tanda-tangan', icon: 'stack',
    tagline: 'Tanda tangani banyak PDF sekaligus dengan satu template.',
    description: 'Atur posisi tanda tangan dan paraf sekali, periksa pratinjaunya, lalu terapkan ke banyak PDF. Posisinya bisa disimpan sebagai template.',
  },
  {
    slug: 'scan-dokumen', name: 'Scan Dokumen', group: 'scan', icon: 'camera',
    tagline: 'Foto kertas, luruskan otomatis, jadikan PDF.',
    description: 'Foto dokumen dengan kamera HP. Tepi kertas dikenali otomatis, kemiringan diluruskan, bayangan dibersihkan, lalu semua halaman disimpan sebagai PDF.',
  },
  {
    slug: 'foto-ke-pdf', name: 'Foto ke PDF', group: 'scan', icon: 'images',
    tagline: 'Susun beberapa foto menjadi satu PDF.',
    description: 'Gabungkan foto JPG, PNG, WebP, atau AVIF menjadi satu PDF berukuran A4 atau mengikuti ukuran gambar.',
  },
  {
    slug: 'foto-ke-word', name: 'Foto ke Word', group: 'scan', icon: 'photo-word',
    tagline: 'Ubah foto dokumen menjadi Word yang bisa diedit.',
    description: 'Baca teks dari foto dokumen, periksa hasilnya, lalu unduh sebagai satu Word (.docx). Bisa beberapa foto sekaligus.',
  },
  {
    slug: 'pdf-bisa-dicari', name: 'PDF Scan Bisa Dicari', group: 'scan', icon: 'search',
    tagline: 'Buat teks pada PDF scan bisa dicari dan disalin.',
    description: 'Tambahkan lapisan teks OCR Indonesia atau Inggris ke PDF hasil scan. Tampilan halamannya tetap sama.',
  },
  {
    slug: 'pdf-ke-word', name: 'PDF ke Word', group: 'ubah', icon: 'word',
    tagline: 'Ubah PDF menjadi Word yang bisa diedit.',
    description: 'Ubah PDF menjadi Word (.docx) lengkap dengan paragraf, tabel, gambar, dan tautannya. Halaman hasil scan dibaca dengan OCR.',
  },
  {
    slug: 'pdf-ke-teks', name: 'Ambil Teks PDF', group: 'ubah', icon: 'text',
    tagline: 'Salin semua teks dari PDF, termasuk hasil scan.',
    description: 'Ambil seluruh teks dari PDF untuk disalin atau diunduh sebagai .txt. Halaman hasil scan bisa dibaca dengan OCR.',
  },
  {
    slug: 'pdf-ke-jpg', name: 'PDF ke JPG', group: 'ubah', icon: 'image',
    tagline: 'Ubah halaman PDF menjadi gambar JPG atau PNG.',
    description: 'Simpan setiap halaman PDF sebagai gambar JPG atau PNG dengan resolusi pilihan Anda.',
  },
  {
    slug: 'gabung-pdf', name: 'Gabung PDF', group: 'halaman', icon: 'merge',
    tagline: 'Satukan beberapa PDF menjadi satu berkas.',
    description: 'Gabungkan dua PDF atau lebih menjadi satu dokumen dengan urutan yang Anda tentukan.',
  },
  {
    slug: 'pisah-pdf', name: 'Pisah PDF', group: 'halaman', icon: 'split',
    tagline: 'Ambil halaman tertentu atau pecah jadi beberapa berkas.',
    description: 'Ambil rentang halaman tertentu dari PDF, atau simpan setiap halaman sebagai berkas sendiri.',
  },
  {
    slug: 'susun-pdf', name: 'Susun Halaman PDF', group: 'halaman', icon: 'order',
    tagline: 'Seret, putar, atau hapus halaman lewat pratinjau.',
    description: 'Lihat semua halaman, seret untuk mengubah urutan, putar yang miring, dan hapus yang tidak diperlukan.',
  },
  {
    slug: 'putar-pdf', name: 'Putar PDF', group: 'halaman', icon: 'rotate',
    tagline: 'Perbaiki halaman yang miring atau terbalik.',
    description: 'Putar semua halaman, halaman ganjil, atau halaman genap sebesar 90, 180, atau 270 derajat.',
  },
  {
    slug: 'nomor-halaman-pdf', name: 'Nomor Halaman PDF', group: 'halaman', icon: 'number',
    tagline: 'Beri nomor halaman dan lewati sampulnya.',
    description: 'Tambahkan nomor halaman ke PDF. Pilih posisi, bentuk nomor, ukuran, serta halaman tempat penomoran dimulai.',
  },
  {
    slug: 'potong-margin-pdf', name: 'Potong Margin PDF', group: 'halaman', icon: 'crop',
    tagline: 'Buang tepi kosong supaya isi tampil lebih besar.',
    description: 'Potong tepi kosong pada PDF. Tarik garis batasnya sendiri atau kenali margin otomatis, lalu terapkan ke satu atau semua halaman.',
  },
  {
    slug: 'workflow-pdf', name: 'Proses PDF Sekaligus', group: 'halaman', icon: 'workflow',
    tagline: 'Gabung, baca scan, putar, dan beri watermark sekali jalan.',
    description: 'Pilih langkah yang dibutuhkan, misalnya gabung, OCR, putar, dan watermark, lalu jalankan sekali untuk mendapat satu PDF jadi. Pengaturannya bisa disimpan.',
  },
  {
    slug: 'kompres-pdf', name: 'Kompres PDF', group: 'ukuran', icon: 'gauge',
    tagline: 'Kecilkan ukuran PDF sampai batas yang diminta.',
    description: 'Kompres PDF ke target KB atau MB. Pilih cara yang mempertahankan teks dan tautan, atau perkecil lebih jauh dengan mengubah halaman menjadi gambar.',
  },
  {
    slug: 'kompres-jpg', name: 'Kompres JPG', group: 'ukuran', icon: 'image-down',
    tagline: 'Kecilkan foto ke 100 KB, 200 KB, atau batas lain.',
    description: 'Kompres foto JPG ke ukuran maksimum tertentu, misalnya 200 KB untuk syarat pendaftaran. Simpan sebagai JPG, JPEG, WebP, atau PNG.',
  },
  {
    slug: 'bandingkan-pdf', name: 'Bandingkan PDF', group: 'ukuran', icon: 'compare',
    tagline: 'Lihat dua PDF berdampingan dan temukan yang berubah.',
    description: 'Bandingkan teks dan tampilan dua versi PDF secara berdampingan, lalu lompat langsung ke halaman yang berubah.',
  },
  {
    slug: 'kunci-pdf', name: 'Kunci PDF', group: 'lindungi', icon: 'lock',
    tagline: 'Beri kata sandi supaya tidak sembarang orang bisa membuka.',
    description: 'Kunci PDF dengan kata sandi dan enkripsi AES-256. Atur juga apakah penerima boleh mencetak, menyalin, atau mengubah isinya.',
  },
  {
    slug: 'buka-kunci-pdf', name: 'Buka Kunci PDF', group: 'lindungi', icon: 'unlock',
    tagline: 'Lepas kata sandi PDF yang Anda ketahui.',
    description: 'Simpan salinan PDF tanpa kata sandi supaya tidak perlu mengetiknya setiap kali. Anda harus tahu kata sandinya.',
  },
  {
    slug: 'sensor-pdf', name: 'Sensor PDF', group: 'lindungi', icon: 'redact',
    tagline: 'Tutup data rahasia secara permanen.',
    description: 'Tandai NIK, alamat, atau angka rahasia pada PDF. Hasilnya berupa halaman gambar, jadi teks di balik kotak ikut terhapus.',
  },
  {
    slug: 'watermark-pdf', name: 'Watermark PDF', group: 'lindungi', icon: 'drop',
    tagline: 'Beri tulisan RAHASIA atau SALINAN di setiap halaman.',
    description: 'Tambahkan watermark teks ke seluruh halaman PDF. Atur ukuran, warna, kemiringan, dan kepekatannya.',
  },
  {
    slug: 'ratakan-pdf', name: 'Ratakan PDF', group: 'lindungi', icon: 'flatten',
    tagline: 'Satukan isian formulir dengan halaman.',
    description: 'Ubah kolom formulir dan catatan menjadi bagian tetap dari halaman, supaya isinya tampil sama di semua perangkat dan tidak mudah diubah.',
  },
]

/** Kata yang biasa diketik orang saat mencari alat, di luar nama dan keterangannya. */
export const TOOL_KEYWORDS: Record<ToolSlug, string> = {
  'tulis-di-pdf': 'edit ketik isi formulir form checklist ceklis tulisan nama tanggal',
  'isi-formulir-pdf': 'form edit pendaftaran isian',
  'stempel-pdf': 'cap lunas toko materai logo',
  'tanda-tangan-massal': 'ttd banyak sekaligus paraf',
  'scan-dokumen': 'kamera foto kertas ktp nota kuitansi pindai',
  'foto-ke-pdf': 'jpg png gambar image convert ubah jadi pdf galeri',
  'foto-ke-word': 'gambar tulisan docx ocr salin teks ketik ulang',
  'pdf-bisa-dicari': 'ocr teks scan copy',
  'pdf-ke-word': 'docx convert konversi edit ubah microsoft',
  'pdf-ke-teks': 'copy salin txt tulisan ocr',
  'pdf-ke-jpg': 'gambar foto png image convert konversi',
  'gabung-pdf': 'satukan merge jadi satu lampiran',
  'pisah-pdf': 'split potong ambil halaman bagi',
  'susun-pdf': 'urutkan hapus halaman pindah atur',
  'putar-pdf': 'rotate miring terbalik balik',
  'nomor-halaman-pdf': 'penomoran angka page',
  'potong-margin-pdf': 'crop pinggir tepi kosong',
  'workflow-pdf': 'otomatis banyak langkah gabung ocr watermark',
  'kompres-pdf': 'kecilkan perkecil ukuran size mb kb kebesaran compress',
  'kompres-jpg': 'kecilkan perkecil foto gambar ukuran size kb pas foto compress',
  'bandingkan-pdf': 'beda revisi perbedaan cek versi',
  'kunci-pdf': 'password sandi proteksi aman enkripsi',
  'buka-kunci-pdf': 'password sandi hapus unlock terkunci',
  'sensor-pdf': 'tutup blok hitam nik ktp rahasia hapus data blur',
  'watermark-pdf': 'tanda air cap rahasia salinan',
  'ratakan-pdf': 'flatten permanen formulir',
}

/** Alat yang cocok dengan semua kata pencarian. */
export function searchTools(query: string): ToolMeta[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return TOOLS.filter((tool) => {
    const text = `${tool.name} ${tool.tagline} ${tool.description} ${TOOL_KEYWORDS[tool.slug]}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

/** Keperluan yang paling sering, ditulis seperti orang menyebutnya. */
export const HOME_NEEDS: { slug: ToolSlug; label: string }[] = [
  { slug: 'scan-dokumen', label: 'Foto kertas jadi PDF' },
  { slug: 'tulis-di-pdf', label: 'Isi formulir tanpa print' },
  { slug: 'kompres-pdf', label: 'Kecilkan ukuran PDF' },
  { slug: 'gabung-pdf', label: 'Gabungkan beberapa PDF' },
  { slug: 'pdf-ke-word', label: 'Ubah PDF ke Word' },
  { slug: 'kunci-pdf', label: 'Kunci PDF dengan sandi' },
]

/** Alat yang tampil di beranda, menu seluler, dan footer. */
export const FEATURED_TOOLS = ([
  'scan-dokumen', 'tulis-di-pdf', 'pdf-ke-word', 'kompres-pdf', 'gabung-pdf',
  'kunci-pdf', 'stempel-pdf', 'isi-formulir-pdf', 'tanda-tangan-massal',
] satisfies ToolSlug[]).map((slug) => TOOLS.find((tool) => tool.slug === slug)!)

export const HOME_SEO = {
  title: 'Tanda Tangan PDF Online Gratis, Tanpa Akun — UrusPDF',
  description:
    'Tanda tangani PDF dari HP atau komputer: tanda tangan, paraf, teks, centang, dan stempel. Gratis, tanpa akun, dan dokumen tetap di perangkat Anda.',
}

export const TOOLS_INDEX = {
  title: `${TOOLS.length} Alat PDF Gratis di Browser`,
  description:
    'Scan, isi, ubah ke Word, gabung, kompres, dan kunci PDF. Semua alat gratis, tanpa akun, dan memproses dokumen di perangkat Anda.',
}

export type ArticleMeta = {
  slug: string
  title: string
  description: string
  date: string
  updated?: string
  readingMinutes: number
}

export const ARTICLES_INDEX = {
  title: 'Panduan PDF dan tanda tangan dokumen',
  description: 'Panduan singkat untuk menandatangani, mengisi, memindai, mengubah, dan melindungi dokumen PDF dari HP maupun komputer.',
}

export const ARTICLES: ArticleMeta[] = [
  {
    slug: 'cara-isi-formulir-scan-tanpa-print',
    title: 'Cara Mengisi Formulir Hasil Scan Tanpa Print',
    description: 'Isi formulir PDF hasil scan langsung dari HP: ketik jawaban, beri centang, tanda tangani, lalu kirim tanpa mencetaknya.',
    date: '2026-12-24',
    readingMinutes: 3,
  },
  {
    slug: 'cara-mengunci-pdf-dengan-kata-sandi',
    title: 'Cara Mengunci PDF dengan Kata Sandi Sebelum Dikirim',
    description: 'Lindungi slip gaji, KTP, atau kontrak dengan kata sandi. Pelajari juga beda mengunci, menyensor, dan memberi watermark.',
    date: '2026-12-24',
    readingMinutes: 3,
  },
  {
    slug: 'cara-mengubah-pdf-ke-word',
    title: 'Cara Mengubah PDF ke Word dan Merapikan Hasilnya',
    description: 'Ubah PDF atau hasil scan menjadi Word yang bisa diedit, dan ketahui bagian mana yang perlu diperiksa ulang.',
    date: '2026-12-24',
    readingMinutes: 3,
  },
  {
    slug: 'panduan-memilih-alat-pdf',
    title: 'Panduan Memilih Alat PDF Sesuai Kebutuhan',
    description: 'Kenali alat yang tepat untuk mengisi, memindai, mengubah, merapikan, memperkecil, dan melindungi PDF.',
    date: '2026-11-26',
    updated: '2026-12-27',
    readingMinutes: 4,
  },
  {
    slug: 'workflow-pdf-dari-scan-sampai-siap-kirim',
    title: 'Menyiapkan PDF dari Hasil Scan sampai Siap Dikirim',
    description: 'Gabungkan hasil scan, tambahkan OCR dan watermark, cek revisi, lalu kompres ke batas ukuran atau gunakan template tanda tangan massal.',
    date: '2026-11-26',
    updated: '2026-12-27',
    readingMinutes: 5,
  },
  {
    slug: 'cara-tanda-tangan-pdf-di-hp',
    title: 'Cara Tanda Tangan PDF di HP Tanpa Aplikasi Tambahan',
    description:
      'Tanda tangani PDF dari HP Android atau iPhone lewat browser, lalu bagikan hasilnya ke WhatsApp atau email.',
    date: '2026-11-20',
    updated: '2026-12-27',
    readingMinutes: 5,
  },
  {
    slug: 'apa-itu-tanda-tangan-elektronik',
    title: 'Apa Itu Tanda Tangan Elektronik dan Kapan Sah Digunakan',
    description:
      'Penjelasan sederhana tentang tanda tangan elektronik, dasar hukumnya di Indonesia, dan kapan sebaiknya memakai yang tersertifikasi.',
    date: '2026-11-20',
    updated: '2026-12-27',
    readingMinutes: 4,
  },
  {
    slug: 'beda-tanda-tangan-elektronik-dan-psre',
    title: 'Beda Tanda Tangan Elektronik Biasa dan Tersertifikasi PSrE',
    description:
      'Perbedaan tanda tangan elektronik gambar dengan tanda tangan digital bersertifikat, plus panduan memilih yang sesuai kebutuhan dokumen Anda.',
    date: '2026-11-20',
    updated: '2026-12-27',
    readingMinutes: 4,
  },
  {
    slug: 'cara-tanda-tangan-di-word-simpan-pdf',
    title: 'Cara Tanda Tangan di Word Lalu Simpan sebagai PDF',
    description:
      'Tiga cara menyisipkan tanda tangan di Microsoft Word, kelebihan dan kekurangannya, serta cara menyimpan hasilnya menjadi PDF yang rapi.',
    date: '2026-11-20',
    updated: '2026-12-27',
    readingMinutes: 5,
  },
]

export const STATIC_PAGES = {
  tentang: {
    path: '/tentang',
    title: 'Tentang',
    description:
      'Kenali UrusPDF: alat gratis untuk menandatangani dan mengolah dokumen langsung di perangkat Anda.',
  },
  privasi: {
    path: '/privasi',
    title: 'Kebijakan Privasi',
    description:
      'Data apa yang tetap di perangkat Anda, bagaimana kamera dan kata sandi digunakan, serta pilihan analitik dan iklan.',
  },
  syarat: {
    path: '/syarat',
    title: 'Syarat dan Ketentuan',
    description:
      'Ketentuan memakai UrusPDF, status tanda tangan yang dihasilkan, dan tanggung jawab pengguna.',
  },
  faq: {
    path: '/faq',
    title: 'Pertanyaan yang Sering Diajukan',
    description:
      'Jawaban tentang keamanan dokumen, keabsahan tanda tangan, kata sandi, hasil scan, dan ukuran berkas.',
  },
} as const

export type StaticPageKey = keyof typeof STATIC_PAGES

export type Match =
  | { kind: 'home' }
  | { kind: 'tools' }
  | { kind: 'tool'; tool: ToolMeta }
  | { kind: 'articles' }
  | { kind: 'article'; article: ArticleMeta }
  | { kind: 'page'; key: StaticPageKey }
  | { kind: 'notFound' }

/** Path dari router sudah bebas base dan selalu diawali "/" tanpa garis miring akhir. */
export function matchRoute(path: string): Match {
  if (path === '/') return { kind: 'home' }

  const toolMatch = /^\/alat\/([a-z0-9-]+)$/.exec(path)
  if (toolMatch) {
    const tool = TOOLS.find((item) => item.slug === toolMatch[1])
    return tool ? { kind: 'tool', tool } : { kind: 'notFound' }
  }

  const articleMatch = /^\/artikel\/([a-z0-9-]+)$/.exec(path)
  if (articleMatch) {
    const article = ARTICLES.find((item) => item.slug === articleMatch[1])
    return article ? { kind: 'article', article } : { kind: 'notFound' }
  }

  if (path === '/alat') return { kind: 'tools' }
  if (path === '/artikel') return { kind: 'articles' }

  for (const key of Object.keys(STATIC_PAGES) as StaticPageKey[]) {
    if (STATIC_PAGES[key].path === path) return { kind: 'page', key }
  }

  return { kind: 'notFound' }
}

export type SiteRoute = {
  path: string
  title: string
  description: string
  priority: number
}

/** Semua halaman statis, dipakai untuk prerender dan sitemap. */
export function siteRoutes(): SiteRoute[] {
  const routes: SiteRoute[] = [
    { path: '/', ...HOME_SEO, priority: 1 },
    { path: '/alat', ...TOOLS_INDEX, priority: 0.9 },
    {
      path: '/artikel',
      ...ARTICLES_INDEX,
      priority: 0.8,
    },
  ]

  for (const tool of TOOLS) {
    routes.push({
      path: `/alat/${tool.slug}`,
      title: toolTitle(tool),
      description: tool.description,
      priority: 0.8,
    })
  }

  for (const article of ARTICLES) {
    routes.push({
      path: `/artikel/${article.slug}`,
      title: article.title,
      description: article.description,
      priority: 0.6,
    })
  }

  for (const page of Object.values(STATIC_PAGES)) {
    routes.push({
      path: page.path,
      title: page.title,
      description: page.description,
      priority: page.path === '/faq' ? 0.5 : 0.4,
    })
  }

  return routes
}

const TOOL_TITLES: Partial<Record<ToolSlug, string>> = {
  'tulis-di-pdf': 'Tulis di PDF: Isi Formulir Scan Tanpa Print',
  'scan-dokumen': 'Scan Dokumen ke PDF Lewat Kamera HP',
  'foto-ke-word': 'Foto ke Word (DOCX) dengan OCR Gratis',
  'pdf-ke-word': 'PDF ke Word (DOCX) Gratis, Termasuk Hasil Scan',
  'pdf-ke-teks': 'Ambil Teks dari PDF, Termasuk Hasil Scan',
  'kompres-jpg': 'Kompres JPG ke 100 KB, 200 KB, atau Ukuran Lain',
  'kunci-pdf': 'Kunci PDF dengan Kata Sandi Gratis',
  'buka-kunci-pdf': 'Buka Kunci PDF: Lepas Kata Sandi yang Diketahui',
  'tanda-tangan-massal': 'Tanda Tangan Massal untuk Banyak PDF',
  'workflow-pdf': 'Proses PDF Sekaligus: Gabung, OCR, Putar, Watermark',
}

export function toolTitle(tool: ToolMeta) {
  return TOOL_TITLES[tool.slug] ?? `${tool.name} Gratis di Browser`
}
