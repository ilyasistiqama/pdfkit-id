import { t } from '../i18n'

/**
 * Daftar rute tunggal sebagai sumber kebenaran untuk router, prerender, sitemap,
 * navigasi, dan service worker. File ini sengaja bebas React/JSX supaya bisa
 * diimpor juga oleh `vite.config.ts` dan skrip build Node.
 */

export const TOOL_GROUPS = {
  'sign': t('Tanda tangan dan isi', 'Sign and fill in'),
  'scan': t('Scan dan foto', 'Scans and photos'),
  'convert': t('Ubah format', 'Convert'),
  'pages': t('Atur halaman', 'Arrange pages'),
  'size': t('Perkecil dan bandingkan', 'Shrink and compare'),
  'protect': t('Lindungi dokumen', 'Protect documents'),
} as const

export type ToolGroup = keyof typeof TOOL_GROUPS

export type ToolSlug =
  | 'write-on-pdf'
  | 'fill-pdf-form'
  | 'stamp-pdf'
  | 'batch-sign'
  | 'scan-document'
  | 'photo-to-pdf'
  | 'photo-to-word'
  | 'searchable-pdf'
  | 'pdf-to-word'
  | 'pdf-to-text'
  | 'pdf-to-jpg'
  | 'merge-pdf'
  | 'split-pdf'
  | 'organize-pdf'
  | 'rotate-pdf'
  | 'page-numbers'
  | 'crop-pdf'
  | 'pdf-workflow'
  | 'compress-pdf'
  | 'compress-image'
  | 'compare-pdf'
  | 'lock-pdf'
  | 'unlock-pdf'
  | 'redact-pdf'
  | 'watermark-pdf'
  | 'flatten-pdf'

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
    slug: 'write-on-pdf', name: t('Tulis di PDF', 'Write on PDF'), group: 'sign', icon: 'pen',
    tagline: t('Isi formulir scan: ketik teks, beri centang, silang, atau titik.', 'Fill in a scanned form: type text, add checks, crosses, or dots.'),
    description: t('Ketik nama, tanggal, dan jawaban di mana saja pada halaman PDF. Bubuhkan centang, silang, atau titik, termasuk di formulir hasil scan.', 'Type names, dates, and answers anywhere on a PDF page. Add checks, crosses, or dots, even on scanned forms.'),
  },
  {
    slug: 'fill-pdf-form', name: t('Isi Formulir PDF', 'Fill PDF Form'), group: 'sign', icon: 'form',
    tagline: t('Isi kolom formulir digital, lalu simpan hasilnya.', 'Fill in digital form fields and save the result.'),
    description: t('Isi kolom teks, kotak centang, dan pilihan pada formulir PDF. Isiannya bisa diratakan supaya tidak berubah saat dikirim.', 'Fill in text fields, checkboxes, and choices in a PDF form. You can flatten the answers so they stay the same when you send them.'),
  },
  {
    slug: 'stamp-pdf', name: t('Stempel PDF', 'Stamp PDF'), group: 'sign', icon: 'stamp',
    tagline: t('Bubuhkan stempel dari gambar atau buat stempel teks.', 'Add a stamp from an image or make a text stamp.'),
    description: t('Buat stempel teks seperti LUNAS atau pakai gambar stempel sendiri. Atur lebarnya dalam milimeter dan kepekatan tintanya.', 'Make a text stamp such as PAID or use your own stamp image. Set its width in millimeters and how strong the ink looks.'),
  },
  {
    slug: 'batch-sign', name: t('Tanda Tangan Massal', 'Batch Sign'), group: 'sign', icon: 'stack',
    tagline: t('Tanda tangani banyak PDF sekaligus dengan satu template.', 'Sign many PDFs at once with one template.'),
    description: t('Atur posisi tanda tangan dan paraf sekali, periksa pratinjaunya, lalu terapkan ke banyak PDF. Posisinya bisa disimpan sebagai template.', 'Set the position of your signature and initials once, check the preview, then apply it to many PDFs. You can save the position as a template.'),
  },
  {
    slug: 'scan-document', name: t('Scan Dokumen', 'Scan Document'), group: 'scan', icon: 'camera',
    tagline: t('Foto kertas, luruskan otomatis, jadikan PDF.', 'Photograph paper, straighten it automatically, and make a PDF.'),
    description: t('Foto dokumen dengan kamera HP. Tepi kertas dikenali otomatis, kemiringan diluruskan, bayangan dibersihkan, lalu semua halaman disimpan sebagai PDF.', 'Photograph documents with your phone camera. Paper edges are found automatically, tilted pages are straightened, shadows are cleaned up, and all pages are saved as one PDF.'),
  },
  {
    slug: 'photo-to-pdf', name: t('Foto ke PDF', 'Photo to PDF'), group: 'scan', icon: 'images',
    tagline: t('Susun beberapa foto menjadi satu PDF.', 'Put several photos into one PDF.'),
    description: t('Gabungkan foto JPG, PNG, WebP, atau AVIF menjadi satu PDF berukuran A4 atau mengikuti ukuran gambar.', 'Combine JPG, PNG, WebP, or AVIF photos into one PDF, in A4 size or matching the image size.'),
  },
  {
    slug: 'photo-to-word', name: t('Foto ke Word', 'Photo to Word'), group: 'scan', icon: 'photo-word',
    tagline: t('Ubah foto dokumen menjadi Word yang bisa diedit.', 'Turn a photo of a document into an editable Word file.'),
    description: t('Baca teks dari foto dokumen, periksa hasilnya, lalu unduh sebagai satu Word (.docx). Bisa beberapa foto sekaligus.', 'Read the text in document photos, check it, then download it as one Word file (.docx). Several photos at once are fine.'),
  },
  {
    slug: 'searchable-pdf', name: t('PDF Scan Bisa Dicari', 'Searchable PDF'), group: 'scan', icon: 'search',
    tagline: t('Buat teks pada PDF scan bisa dicari dan disalin.', 'Make the text in a scanned PDF searchable and copyable.'),
    description: t('Tambahkan lapisan teks OCR Indonesia atau Inggris ke PDF hasil scan. Tampilan halamannya tetap sama.', 'Add an Indonesian or English OCR text layer to a scanned PDF. The pages look the same as before.'),
  },
  {
    slug: 'pdf-to-word', name: t('PDF ke Word', 'PDF to Word'), group: 'convert', icon: 'word',
    tagline: t('Ubah PDF menjadi Word yang bisa diedit.', 'Turn a PDF into an editable Word file.'),
    description: t('Ubah PDF menjadi Word (.docx) lengkap dengan paragraf, tabel, gambar, dan tautannya. Halaman hasil scan dibaca dengan OCR.', 'Convert PDF to Word (.docx) with its paragraphs, tables, images, and links. Scanned pages are read with OCR.'),
  },
  {
    slug: 'pdf-to-text', name: t('Ambil Teks PDF', 'PDF to Text'), group: 'convert', icon: 'text',
    tagline: t('Salin semua teks dari PDF, termasuk hasil scan.', 'Copy all the text from a PDF, including scans.'),
    description: t('Ambil seluruh teks dari PDF untuk disalin atau diunduh sebagai .txt. Halaman hasil scan bisa dibaca dengan OCR.', 'Get all the text from a PDF to copy or download as .txt. Scanned pages can be read with OCR.'),
  },
  {
    slug: 'pdf-to-jpg', name: t('PDF ke JPG', 'PDF to JPG'), group: 'convert', icon: 'image',
    tagline: t('Ubah halaman PDF menjadi gambar JPG atau PNG.', 'Turn PDF pages into JPG or PNG images.'),
    description: t('Simpan setiap halaman PDF sebagai gambar JPG atau PNG dengan resolusi pilihan Anda.', 'Save every PDF page as a JPG or PNG image at the resolution you choose.'),
  },
  {
    slug: 'merge-pdf', name: t('Gabung PDF', 'Merge PDF'), group: 'pages', icon: 'merge',
    tagline: t('Satukan beberapa PDF menjadi satu berkas.', 'Combine several PDFs into one file.'),
    description: t('Gabungkan dua PDF atau lebih menjadi satu dokumen dengan urutan yang Anda tentukan.', 'Combine two or more PDFs into one document, in the order you choose.'),
  },
  {
    slug: 'split-pdf', name: t('Pisah PDF', 'Split PDF'), group: 'pages', icon: 'split',
    tagline: t('Ambil halaman tertentu atau pecah jadi beberapa berkas.', 'Take out certain pages or split into several files.'),
    description: t('Ambil rentang halaman tertentu dari PDF, atau simpan setiap halaman sebagai berkas sendiri.', 'Take a range of pages out of a PDF, or save every page as its own file.'),
  },
  {
    slug: 'organize-pdf', name: t('Susun Halaman PDF', 'Organize PDF'), group: 'pages', icon: 'order',
    tagline: t('Seret, putar, atau hapus halaman lewat pratinjau.', 'Drag, rotate, or delete pages in a preview.'),
    description: t('Lihat semua halaman, seret untuk mengubah urutan, putar yang miring, dan hapus yang tidak diperlukan.', 'See every page, drag to change the order, rotate sideways pages, and delete the ones you do not need.'),
  },
  {
    slug: 'rotate-pdf', name: t('Putar PDF', 'Rotate PDF'), group: 'pages', icon: 'rotate',
    tagline: t('Perbaiki halaman yang miring atau terbalik.', 'Fix pages that are sideways or upside down.'),
    description: t('Putar semua halaman, halaman ganjil, atau halaman genap sebesar 90, 180, atau 270 derajat.', 'Rotate all pages, odd pages, or even pages by 90, 180, or 270 degrees.'),
  },
  {
    slug: 'page-numbers', name: t('Nomor Halaman PDF', 'PDF Page Numbers'), group: 'pages', icon: 'number',
    tagline: t('Beri nomor halaman dan lewati sampulnya.', 'Number the pages and skip the cover.'),
    description: t('Tambahkan nomor halaman ke PDF. Pilih posisi, bentuk nomor, ukuran, serta halaman tempat penomoran dimulai.', 'Add page numbers to a PDF. Choose the position, number style, size, and the page where numbering starts.'),
  },
  {
    slug: 'crop-pdf', name: t('Potong Margin PDF', 'Crop PDF Margins'), group: 'pages', icon: 'crop',
    tagline: t('Buang tepi kosong supaya isi tampil lebih besar.', 'Remove empty edges so the content looks bigger.'),
    description: t('Potong tepi kosong pada PDF. Tarik garis batasnya sendiri atau kenali margin otomatis, lalu terapkan ke satu atau semua halaman.', 'Crop the empty edges of a PDF. Drag the crop lines yourself or detect the margins automatically, then apply it to one page or all pages.'),
  },
  {
    slug: 'pdf-workflow', name: t('Proses PDF Sekaligus', 'PDF Workflow'), group: 'pages', icon: 'workflow',
    tagline: t('Gabung, baca scan, putar, dan beri watermark sekali jalan.', 'Merge, read scans, rotate, and watermark in one go.'),
    description: t('Pilih langkah yang dibutuhkan, misalnya gabung, OCR, putar, dan watermark, lalu jalankan sekali untuk mendapat satu PDF jadi. Pengaturannya bisa disimpan.', 'Choose the steps you need, such as merge, OCR, rotate, and watermark, then run them once to get one finished PDF. You can save the settings.'),
  },
  {
    slug: 'compress-pdf', name: t('Kompres PDF', 'Compress PDF'), group: 'size', icon: 'gauge',
    tagline: t('Kecilkan ukuran PDF sampai batas yang diminta.', 'Shrink a PDF to the size limit you were given.'),
    description: t('Kompres PDF ke target KB atau MB. Pilih cara yang mempertahankan teks dan tautan, atau perkecil lebih jauh dengan mengubah halaman menjadi gambar.', 'Compress a PDF to a target in KB or MB. Keep the text and links, or shrink it further by turning pages into images.'),
  },
  {
    slug: 'compress-image', name: t('Kompres JPG', 'Compress JPG'), group: 'size', icon: 'image-down',
    tagline: t('Kecilkan foto ke 100 KB, 200 KB, atau batas lain.', 'Shrink photos to 100 KB, 200 KB, or another limit.'),
    description: t('Kompres foto JPG ke ukuran maksimum tertentu, misalnya 200 KB untuk syarat pendaftaran. Simpan sebagai JPG, JPEG, WebP, atau PNG.', 'Compress JPG photos to a maximum size, such as 200 KB for an application form. Save as JPG, JPEG, WebP, or PNG.'),
  },
  {
    slug: 'compare-pdf', name: t('Bandingkan PDF', 'Compare PDF'), group: 'size', icon: 'compare',
    tagline: t('Lihat dua PDF berdampingan dan temukan yang berubah.', 'View two PDFs side by side and find what changed.'),
    description: t('Bandingkan teks dan tampilan dua versi PDF secara berdampingan, lalu lompat langsung ke halaman yang berubah.', 'Compare the text and appearance of two PDF versions side by side, then jump straight to the pages that changed.'),
  },
  {
    slug: 'lock-pdf', name: t('Kunci PDF', 'Lock PDF'), group: 'protect', icon: 'lock',
    tagline: t('Beri kata sandi supaya tidak sembarang orang bisa membuka.', 'Add a password so not just anyone can open it.'),
    description: t('Kunci PDF dengan kata sandi dan enkripsi AES-256. Atur juga apakah penerima boleh mencetak, menyalin, atau mengubah isinya.', 'Lock a PDF with a password and AES-256 encryption. You can also decide whether the recipient may print, copy, or change it.'),
  },
  {
    slug: 'unlock-pdf', name: t('Buka Kunci PDF', 'Unlock PDF'), group: 'protect', icon: 'unlock',
    tagline: t('Lepas kata sandi PDF yang Anda ketahui.', 'Remove a PDF password that you know.'),
    description: t('Simpan salinan PDF tanpa kata sandi supaya tidak perlu mengetiknya setiap kali. Anda harus tahu kata sandinya.', 'Save a copy of a PDF without its password so you do not have to type it every time. You need to know the password.'),
  },
  {
    slug: 'redact-pdf', name: t('Sensor PDF', 'Redact PDF'), group: 'protect', icon: 'redact',
    tagline: t('Tutup data rahasia secara permanen.', 'Cover private information permanently.'),
    description: t('Tandai NIK, alamat, atau angka rahasia pada PDF. Hasilnya berupa halaman gambar, jadi teks di balik kotak ikut terhapus.', 'Mark ID numbers, addresses, or other private details in a PDF. The result is made of page images, so the text behind the boxes is removed too.'),
  },
  {
    slug: 'watermark-pdf', name: 'Watermark PDF', group: 'protect', icon: 'drop',
    tagline: t('Beri tulisan RAHASIA atau SALINAN di setiap halaman.', 'Put CONFIDENTIAL or COPY across every page.'),
    description: t('Tambahkan watermark teks ke seluruh halaman PDF. Atur ukuran, warna, kemiringan, dan kepekatannya.', 'Add a text watermark to every page of a PDF. Set its size, color, angle, and strength.'),
  },
  {
    slug: 'flatten-pdf', name: t('Ratakan PDF', 'Flatten PDF'), group: 'protect', icon: 'flatten',
    tagline: t('Satukan isian formulir dengan halaman.', 'Merge form answers into the page.'),
    description: t('Ubah kolom formulir dan catatan menjadi bagian tetap dari halaman, supaya isinya tampil sama di semua perangkat dan tidak mudah diubah.', 'Turn form fields and notes into a fixed part of the page, so they look the same on every device and are harder to change.'),
  },
]

/** Kata yang biasa diketik orang saat mencari alat, di luar nama dan keterangannya. */
export const TOOL_KEYWORDS: Record<ToolSlug, string> = {
  'write-on-pdf': t('edit ketik isi formulir form checklist ceklis tulisan nama tanggal', 'edit type fill form check tick checkbox text name date'),
  'fill-pdf-form': t('form edit pendaftaran isian', 'form edit application fields fillable'),
  'stamp-pdf': t('cap lunas toko materai logo', 'seal paid shop logo rubber'),
  'batch-sign': t('ttd banyak sekaligus paraf', 'sign many bulk multiple initials'),
  'scan-document': t('kamera foto kertas ktp nota kuitansi pindai', 'camera photo paper id card receipt invoice'),
  'photo-to-pdf': t('jpg png gambar image convert ubah jadi pdf galeri', 'jpg png picture image convert gallery'),
  'photo-to-word': t('gambar tulisan docx ocr salin teks ketik ulang', 'picture image text docx ocr copy retype'),
  'searchable-pdf': t('ocr teks scan copy', 'ocr text scan copy select'),
  'pdf-to-word': t('docx convert konversi edit ubah microsoft', 'docx convert edit change microsoft'),
  'pdf-to-text': t('copy salin txt tulisan ocr', 'copy extract txt text ocr'),
  'pdf-to-jpg': t('gambar foto png image convert konversi', 'picture photo png image convert export'),
  'merge-pdf': t('satukan merge jadi satu lampiran', 'combine join together one attachment'),
  'split-pdf': t('split potong ambil halaman bagi', 'separate cut extract pages divide'),
  'organize-pdf': t('urutkan hapus halaman pindah atur', 'sort reorder delete remove move pages'),
  'rotate-pdf': t('rotate miring terbalik balik', 'turn sideways upside down flip'),
  'page-numbers': t('penomoran angka page', 'numbering number'),
  'crop-pdf': t('crop pinggir tepi kosong', 'trim edge empty border white'),
  'pdf-workflow': t('otomatis banyak langkah gabung ocr watermark', 'automatic many steps merge ocr watermark batch'),
  'compress-pdf': t('kecilkan perkecil ukuran size mb kb kebesaran compress', 'shrink reduce smaller size mb kb too big'),
  'compress-image': t('kecilkan perkecil foto gambar ukuran size kb pas foto compress', 'shrink reduce smaller photo image size kb passport'),
  'compare-pdf': t('beda revisi perbedaan cek versi', 'difference diff changes revision versions check'),
  'lock-pdf': t('password sandi proteksi aman enkripsi', 'password protect secure encrypt'),
  'unlock-pdf': t('password sandi hapus unlock terkunci', 'password remove unlock open locked'),
  'redact-pdf': t('tutup blok hitam nik ktp rahasia hapus data blur', 'cover black box hide private delete blur censor'),
  'watermark-pdf': t('tanda air cap rahasia salinan', 'mark confidential copy text'),
  'flatten-pdf': t('flatten permanen formulir', 'permanent form fields'),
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
  { slug: 'scan-document', label: t('Foto kertas jadi PDF', 'Turn paper into a PDF') },
  { slug: 'write-on-pdf', label: t('Isi formulir tanpa print', 'Fill in a form without printing') },
  { slug: 'compress-pdf', label: t('Kecilkan ukuran PDF', 'Make a PDF smaller') },
  { slug: 'merge-pdf', label: t('Gabungkan beberapa PDF', 'Combine several PDFs') },
  { slug: 'pdf-to-word', label: t('Ubah PDF ke Word', 'Turn a PDF into Word') },
  { slug: 'lock-pdf', label: t('Kunci PDF dengan sandi', 'Lock a PDF with a password') },
]

/** Alat yang tampil di beranda, menu seluler, dan footer. */
export const FEATURED_TOOLS = ([
  'scan-document', 'write-on-pdf', 'pdf-to-word', 'compress-pdf', 'merge-pdf',
  'lock-pdf', 'stamp-pdf', 'fill-pdf-form', 'batch-sign',
] satisfies ToolSlug[]).map((slug) => TOOLS.find((tool) => tool.slug === slug)!)

export const HOME_SEO = {
  title: t('Tanda Tangan PDF Online Gratis, Tanpa Akun — UrusPDF', 'Sign PDF Online Free, No Account — UrusPDF'),
  description:
    t('Tanda tangani PDF dari HP atau komputer: tanda tangan, paraf, teks, centang, dan stempel. Gratis, tanpa akun, dan dokumen tetap di perangkat Anda.', 'Sign PDFs on your phone or computer: signature, initials, text, checks, and stamps. Free, no account, and documents stay on your device.'),
}

export const TOOLS_INDEX = {
  title: t(`${TOOLS.length} Alat PDF Gratis di Browser`, `${TOOLS.length} Free PDF Tools in Your Browser`),
  description:
    t('Scan, isi, ubah ke Word, gabung, kompres, dan kunci PDF. Semua alat gratis, tanpa akun, dan memproses dokumen di perangkat Anda.', 'Scan, fill in, convert to Word, merge, compress, and lock PDFs. Every tool is free, needs no account, and processes documents on your device.'),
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
  title: t('Panduan PDF dan tanda tangan dokumen', 'Guides to PDFs and signing documents'),
  description: t('Panduan singkat untuk menandatangani, mengisi, memindai, mengubah, dan melindungi dokumen PDF dari HP maupun komputer.', 'Short guides to signing, filling in, scanning, converting, and protecting PDF documents on a phone or computer.'),
}

export const ARTICLES: ArticleMeta[] = [
  {
    slug: 'fill-scanned-form-without-printing',
    title: t('Cara Mengisi Formulir Hasil Scan Tanpa Print', 'How to Fill In a Scanned Form Without Printing'),
    description: t('Isi formulir PDF hasil scan langsung dari HP: ketik jawaban, beri centang, tanda tangani, lalu kirim tanpa mencetaknya.', 'Fill in a scanned PDF form on your phone: type answers, add checks, sign, and send it without printing.'),
    date: '2026-12-24',
    readingMinutes: 3,
  },
  {
    slug: 'password-protect-pdf',
    title: t('Cara Mengunci PDF dengan Kata Sandi Sebelum Dikirim', 'How to Lock a PDF with a Password Before Sending'),
    description: t('Lindungi slip gaji, KTP, atau kontrak dengan kata sandi. Pelajari juga beda mengunci, menyensor, dan memberi watermark.', 'Protect payslips, ID cards, or contracts with a password. Also learn the difference between locking, redacting, and watermarking.'),
    date: '2026-12-24',
    readingMinutes: 3,
  },
  {
    slug: 'convert-pdf-to-word',
    title: t('Cara Mengubah PDF ke Word dan Merapikan Hasilnya', 'How to Convert PDF to Word and Tidy Up the Result'),
    description: t('Ubah PDF atau hasil scan menjadi Word yang bisa diedit, dan ketahui bagian mana yang perlu diperiksa ulang.', 'Turn a PDF or scan into an editable Word file, and learn which parts to double-check.'),
    date: '2026-12-24',
    readingMinutes: 3,
  },
  {
    slug: 'choose-the-right-pdf-tool',
    title: t('Panduan Memilih Alat PDF Sesuai Kebutuhan', 'How to Choose the Right PDF Tool'),
    description: t('Kenali alat yang tepat untuk mengisi, memindai, mengubah, merapikan, memperkecil, dan melindungi PDF.', 'Find the right tool to fill in, scan, convert, arrange, shrink, and protect PDFs.'),
    date: '2026-11-26',
    updated: '2026-12-27',
    readingMinutes: 4,
  },
  {
    slug: 'prepare-scanned-pdf-for-sending',
    title: t('Menyiapkan PDF dari Hasil Scan sampai Siap Dikirim', 'Getting a Scanned PDF Ready to Send'),
    description: t('Gabungkan hasil scan, tambahkan OCR dan watermark, cek revisi, lalu kompres ke batas ukuran atau gunakan template tanda tangan massal.', 'Merge your scans, add OCR and a watermark, check revisions, then compress to the size limit or use a batch signing template.'),
    date: '2026-11-26',
    updated: '2026-12-27',
    readingMinutes: 5,
  },
  {
    slug: 'sign-pdf-on-phone',
    title: t('Cara Tanda Tangan PDF di HP Tanpa Aplikasi Tambahan', 'How to Sign a PDF on Your Phone Without Installing an App'),
    description:
      t('Tanda tangani PDF dari HP Android atau iPhone lewat browser, lalu bagikan hasilnya ke WhatsApp atau email.', 'Sign a PDF on Android or iPhone in your browser, then share it by WhatsApp or email.'),
    date: '2026-11-20',
    updated: '2026-12-27',
    readingMinutes: 5,
  },
  {
    slug: 'what-is-an-electronic-signature',
    title: t('Apa Itu Tanda Tangan Elektronik dan Kapan Sah Digunakan', 'What Is an Electronic Signature and When Is It Valid?'),
    description:
      t('Penjelasan sederhana tentang tanda tangan elektronik, dasar hukumnya di Indonesia, dan kapan sebaiknya memakai yang tersertifikasi.', 'A simple explanation of electronic signatures, their legal basis in Indonesia, and when to use a certified one.'),
    date: '2026-11-20',
    updated: '2026-12-27',
    readingMinutes: 4,
  },
  {
    slug: 'electronic-vs-certified-signature',
    title: t('Beda Tanda Tangan Elektronik Biasa dan Tersertifikasi PSrE', 'Electronic Signatures vs. Certified Signatures in Indonesia'),
    description:
      t('Perbedaan tanda tangan elektronik gambar dengan tanda tangan digital bersertifikat, plus panduan memilih yang sesuai kebutuhan dokumen Anda.', 'How a signature image differs from a certificate-based digital signature, and how to choose what your document needs.'),
    date: '2026-11-20',
    updated: '2026-12-27',
    readingMinutes: 4,
  },
  {
    slug: 'sign-in-word-save-as-pdf',
    title: t('Cara Tanda Tangan di Word Lalu Simpan sebagai PDF', 'How to Sign in Word and Save as PDF'),
    description:
      t('Tiga cara menyisipkan tanda tangan di Microsoft Word, kelebihan dan kekurangannya, serta cara menyimpan hasilnya menjadi PDF yang rapi.', 'Three ways to add a signature in Microsoft Word, their pros and cons, and how to save a clean PDF.'),
    date: '2026-11-20',
    updated: '2026-12-27',
    readingMinutes: 5,
  },
]

export const STATIC_PAGES = {
  about: {
    path: '/about',
    title: t('Tentang', 'About'),
    description:
      t('Kenali UrusPDF: alat gratis untuk menandatangani dan mengolah dokumen langsung di perangkat Anda.', 'Meet UrusPDF: free tools for signing and working with documents right on your device.'),
  },
  privacy: {
    path: '/privacy',
    title: t('Kebijakan Privasi', 'Privacy Policy'),
    description:
      t('Data apa yang tetap di perangkat Anda, bagaimana kamera dan kata sandi digunakan, serta pilihan analitik dan iklan.', 'What stays on your device, how the camera and passwords are used, and your analytics and ad choices.'),
  },
  terms: {
    path: '/terms',
    title: t('Syarat dan Ketentuan', 'Terms of Use'),
    description:
      t('Ketentuan memakai UrusPDF, status tanda tangan yang dihasilkan, dan tanggung jawab pengguna.', 'The terms for using UrusPDF, the status of the signatures it makes, and what users are responsible for.'),
  },
  faq: {
    path: '/faq',
    title: t('Pertanyaan yang Sering Diajukan', 'Frequently Asked Questions'),
    description:
      t('Jawaban tentang keamanan dokumen, keabsahan tanda tangan, kata sandi, hasil scan, dan ukuran berkas.', 'Answers about document safety, whether signatures are valid, passwords, scans, and file size.'),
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
  | { kind: 'offline' }
  | { kind: 'notFound' }

/** Path dari router sudah bebas base dan selalu diawali "/" tanpa garis miring akhir. */
export function matchRoute(path: string): Match {
  if (path === '/') return { kind: 'home' }

  const toolMatch = /^\/tools\/([a-z0-9-]+)$/.exec(path)
  if (toolMatch) {
    const tool = TOOLS.find((item) => item.slug === toolMatch[1])
    return tool ? { kind: 'tool', tool } : { kind: 'notFound' }
  }

  const articleMatch = /^\/guides\/([a-z0-9-]+)$/.exec(path)
  if (articleMatch) {
    const article = ARTICLES.find((item) => item.slug === articleMatch[1])
    return article ? { kind: 'article', article } : { kind: 'notFound' }
  }

  if (path === '/offline') return { kind: 'offline' }
  if (path === '/tools') return { kind: 'tools' }
  if (path === '/guides') return { kind: 'articles' }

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
    { path: '/tools', ...TOOLS_INDEX, priority: 0.9 },
    {
      path: '/guides',
      ...ARTICLES_INDEX,
      priority: 0.8,
    },
  ]

  for (const tool of TOOLS) {
    routes.push({
      path: `/tools/${tool.slug}`,
      title: toolTitle(tool),
      description: tool.description,
      priority: 0.8,
    })
  }

  for (const article of ARTICLES) {
    routes.push({
      path: `/guides/${article.slug}`,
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
  'write-on-pdf': t('Tulis di PDF: Isi Formulir Scan Tanpa Print', 'Write on PDF: Fill In Scanned Forms Without Printing'),
  'scan-document': t('Scan Dokumen ke PDF Lewat Kamera HP', 'Scan Documents to PDF with Your Phone Camera'),
  'photo-to-word': t('Foto ke Word (DOCX) dengan OCR Gratis', 'Photo to Word (DOCX) with Free OCR'),
  'pdf-to-word': t('PDF ke Word (DOCX) Gratis, Termasuk Hasil Scan', 'Free PDF to Word (DOCX), Including Scans'),
  'pdf-to-text': t('Ambil Teks dari PDF, Termasuk Hasil Scan', 'Get Text from a PDF, Including Scans'),
  'compress-image': t('Kompres JPG ke 100 KB, 200 KB, atau Ukuran Lain', 'Compress JPG to 100 KB, 200 KB, or Any Size'),
  'lock-pdf': t('Kunci PDF dengan Kata Sandi Gratis', 'Lock a PDF with a Password for Free'),
  'unlock-pdf': t('Buka Kunci PDF: Lepas Kata Sandi yang Diketahui', 'Unlock PDF: Remove a Password You Know'),
  'batch-sign': t('Tanda Tangan Massal untuk Banyak PDF', 'Batch Sign Many PDFs at Once'),
  'pdf-workflow': t('Proses PDF Sekaligus: Gabung, OCR, Putar, Watermark', 'PDF Workflow: Merge, OCR, Rotate, and Watermark in One Go'),
}

export function toolTitle(tool: ToolMeta) {
  return TOOL_TITLES[tool.slug] ?? t(`${tool.name} Gratis di Browser`, `${tool.name} Free in Your Browser`)
}
