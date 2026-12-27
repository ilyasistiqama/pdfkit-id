import type { ReactNode } from 'react'
import { LOCALE, t } from '../../i18n'
import { Link } from '../../router'
import { ARTICLES, TOOLS, type ArticleMeta, type ToolSlug } from '../../site/routes'
import { CONTACT_EMAIL } from '../../site/site'
import { AdSlot } from './AdSlot'
import { ChevronLeft } from 'lucide-react'

export type Block =
  | { h2: string; p?: string[]; ul?: string[]; ol?: string[]; tools?: ToolSlug[] }
  | { callout: string }

type Reference = { label: string; url: string }
export type ArticleBody = {
  intro: string
  blocks: Block[]
  closing?: string
  cta?: { label: string; to: string }
  sources?: Reference[]
}

const signatureRules = {
  label: t('PP 71 Tahun 2019, Pasal 59–60 (JDIH Komdigi)', 'Government Regulation (PP) 71 of 2019, Articles 59–60 (JDIH Komdigi)'),
  url: 'https://jdih.komdigi.go.id/produk_hukum/view/id/695/t/common',
}

const BODIES: Record<string, ArticleBody> = {
  'fill-scanned-form-without-printing': {
    intro:
      t('Formulir pendaftaran atau surat pernyataan sering dikirim sebagai PDF hasil scan. Kolomnya tidak bisa diklik karena halamannya hanya gambar. Anda tetap bisa mengisinya tanpa printer.', 'Application forms and statement letters are often sent as scanned PDFs. You cannot click the fields because the pages are only images. You can still fill them in without a printer.'),
    blocks: [
      {
        h2: t('Kenali jenis formulirnya', 'Find out what kind of form it is'),
        p: [
          t('Ketuk salah satu kolom. Bila kursor muncul, formulir itu punya kolom digital dan bisa diisi lewat Isi Formulir PDF. Bila tidak terjadi apa-apa, gunakan Tulis di PDF.', 'Tap one of the fields. If a cursor appears, the form has digital fields and you can use Fill PDF Form. If nothing happens, use Write on PDF.'),
        ],
        tools: ['fill-pdf-form', 'write-on-pdf'],
      },
      {
        h2: t('Isi langsung di atas halamannya', 'Write straight on the page'),
        ol: [
          t('Buka Tulis di PDF dan pilih formulirnya.', 'Open Write on PDF and choose your form.'),
          t('Ketik jawaban, tekan “Taruh teks”, lalu ketuk tempatnya di halaman. Geser bila belum pas dengan garis.', 'Type an answer, tap “Place text”, then tap where it goes on the page. Drag it if it does not line up yet.'),
          t('Pilih centang atau silang, lalu ketuk setiap kotak yang perlu ditandai.', 'Choose a check or a cross, then tap every box you need to mark.'),
          t('Pilih “Tanda tangan” untuk membubuhkan tanda tangan di dokumen yang sama.', 'Choose “Signature” to sign the same document.'),
          t('Unduh atau bagikan hasilnya.', 'Download or share the result.'),
        ],
      },
      {
        h2: t('Kalau formulirnya masih berupa kertas', 'If the form is still on paper'),
        p: [
          t('Foto dulu dengan Scan Dokumen. Tepi kertas diluruskan dan bayangannya dibersihkan, sehingga tulisan yang Anda tambahkan mudah disejajarkan dengan garis formulir.', 'Photograph it first with Scan Document. The paper edges are straightened and shadows are cleaned up, so your text lines up easily with the form.'),
        ],
        tools: ['scan-document'],
      },
    ],
    closing: t('Buka hasil unduhan sekali lagi dan cocokkan nama, NIK, serta tanggal sebelum mengirimnya.', 'Open the downloaded file once more and check the name, ID number, and dates before you send it.'),
    cta: { label: t('Buka Tulis di PDF', 'Open Write on PDF'), to: '/tools/write-on-pdf' },
  },
  'password-protect-pdf': {
    intro:
      t('Slip gaji, salinan KTP, dan kontrak sering berpindah lewat chat atau email. Kata sandi membuat isinya tidak bisa dibaca bila berkasnya sampai ke orang yang salah.', 'Payslips, ID copies, and contracts often travel by chat or email. A password keeps them unreadable if the file reaches the wrong person.'),
    blocks: [
      {
        h2: t('Pasang kata sandi', 'Add a password'),
        ol: [
          t('Buka Kunci PDF dan pilih dokumennya.', 'Open Lock PDF and choose your document.'),
          t('Buat kata sandi sedikitnya 8 karakter. Hindari tanggal lahir atau nomor telepon.', 'Create a password with at least 8 characters. Avoid birthdays and phone numbers.'),
          t('Tentukan apakah penerima boleh mencetak, menyalin, atau mengubah isi.', 'Decide whether the recipient may print, copy, or change the content.'),
          t('Unduh PDF terkunci dan coba buka sekali untuk memastikan kata sandinya benar.', 'Download the locked PDF and open it once to make sure the password works.'),
        ],
        tools: ['lock-pdf'],
      },
      {
        h2: t('Kirim kata sandinya terpisah', 'Send the password separately'),
        p: [
          t('Bila berkas dikirim lewat email, sampaikan kata sandinya lewat telepon atau aplikasi lain. Simpan juga catatannya di tempat aman, karena kata sandi yang lupa tidak bisa kami pulihkan.', 'If you email the file, give the password by phone or in another app. Keep a note of it somewhere safe too, because we cannot recover a forgotten password.'),
        ],
      },
      {
        h2: t('Mengunci, menyensor, atau memberi watermark?', 'Lock, redact, or watermark?'),
        ul: [
          t('Kunci PDF membatasi siapa yang bisa membuka berkas. Orang yang tahu kata sandinya tetap melihat seluruh isi.', 'Lock PDF limits who can open the file. Anyone with the password still sees everything in it.'),
          t('Sensor PDF menghapus bagian tertentu, misalnya NIK, sehingga penerima pun tidak bisa membacanya.', 'Redact PDF removes certain parts, such as an ID number, so even the recipient cannot read them.'),
          t('Watermark PDF menandai tujuan salinan, misalnya “Khusus pendaftaran sekolah”, tetapi tidak mencegah berkas dibuka.', 'Watermark PDF shows what a copy is for, such as “For school enrollment only”, but it does not stop anyone from opening the file.'),
        ],
        tools: ['redact-pdf', 'watermark-pdf'],
      },
      {
        callout: t('Izin cetak, salin, dan ubah dipatuhi aplikasi PDF pada umumnya, tetapi bukan pengaman mutlak. Untuk data yang tidak boleh dilihat penerima, gunakan sensor.', 'Most PDF apps respect print, copy, and edit permissions, but they are not absolute protection. For information the recipient must not see, use redaction.'),
      },
    ],
    cta: { label: t('Buka alat Kunci PDF', 'Open Lock PDF'), to: '/tools/lock-pdf' },
  },
  'convert-pdf-to-word': {
    intro:
      t('Anda menerima surat dalam bentuk PDF, sementara beberapa kalimatnya harus diganti. Daripada mengetik ulang, ubah dulu menjadi Word lalu perbaiki seperlunya.', 'You received a letter as a PDF, but a few sentences need to change. Instead of retyping it, convert it to Word and fix what you need.'),
    blocks: [
      {
        h2: t('Ubah PDF menjadi DOCX', 'Convert the PDF to DOCX'),
        ol: [
          t('Buka PDF ke Word dan pilih dokumennya.', 'Open PDF to Word and choose your document.'),
          t('Bila ada halaman hasil scan, pilih bahasa teksnya supaya bisa dibaca dengan OCR.', 'If some pages are scans, choose the language of the text so OCR can read it.'),
          t('Unduh berkas .docx, lalu buka di Word, Google Dokumen, atau aplikasi sejenis.', 'Download the .docx file, then open it in Word, Google Docs, or a similar app.'),
        ],
        tools: ['pdf-to-word'],
      },
      {
        h2: t('Bagian yang perlu diperiksa', 'What to check'),
        ul: [
          t('Angka, nama, dan tanda baca pada halaman scan, terutama bila hasil fotonya buram.', 'Numbers, names, and punctuation on scanned pages, especially if the photo is blurry.'),
          t('Tabel dengan sel gabungan atau tanpa garis.', 'Tables with merged cells or no lines.'),
          t('Jenis huruf. Word akan memakai huruf pengganti bila huruf aslinya tidak terpasang.', 'Fonts. Word uses a substitute if the original font is not installed.'),
          t('Halaman dengan banyak kolom atau hiasan, karena tata letaknya paling mudah bergeser.', 'Pages with many columns or decorations, because their layout shifts most easily.'),
        ],
      },
      {
        h2: t('Kalau hanya perlu tulisannya', 'If you only need the words'),
        p: [
          t('Ambil Teks PDF lebih cepat bila Anda sekadar ingin menyalin isi. Hasilnya teks polos tanpa tabel dan gambar. Bila sumbernya foto, langsung gunakan Foto ke Word.', 'PDF to Text is faster if you just want to copy the content. The result is plain text without tables or images. If your source is a photo, go straight to Photo to Word.'),
        ],
        tools: ['pdf-to-text', 'photo-to-word'],
      },
    ],
    closing: t('Setelah selesai mengedit, simpan sebagai PDF dari Word supaya tampilannya tidak berubah di perangkat penerima.', "When you finish editing, save it as a PDF from Word so it looks the same on the recipient's device."),
    cta: { label: t('Buka PDF ke Word', 'Open PDF to Word'), to: '/tools/pdf-to-word' },
  },
  'choose-the-right-pdf-tool': {
    intro:
      t('Formulir hasil scan harus diisi, lampiran harus muat dalam 2 MB, atau kontrak perlu dikunci sebelum dikirim. Cari kebutuhan Anda di bawah, lalu buka alatnya. Semua berkas diproses di perangkat Anda.', 'A scanned form needs filling in, an attachment must fit in 2 MB, or a contract needs locking before you send it. Find what you need below and open the tool. Every file is processed on your device.'),
    blocks: [
      {
        h2: t('Gabungkan lampiran atau rapikan satu dokumen', 'Combine attachments or tidy up one document'),
        ul: [
          t('Gabung PDF menyatukan beberapa berkas sesuai urutan daftar. Cocok untuk mengirim surat utama bersama semua lampirannya.', 'Merge PDF combines several files in the order of the list. It suits sending a main letter together with all its attachments.'),
          t('Pisah PDF mengambil rentang tertentu, misalnya halaman 1–3 dan 8. Susun Halaman PDF menyediakan pratinjau untuk mengurutkan, memutar, dan membuang halaman.', 'Split PDF takes out a range, such as pages 1–3 and 8. Organize PDF shows a preview so you can reorder, rotate, and remove pages.'),
          t('Putar PDF memutar semua halaman, halaman ganjil, atau halaman genap sekaligus. Ini membantu saat arah halaman bolak-balik setelah dipindai.', 'Rotate PDF turns all pages, odd pages, or even pages at once. It helps when scanned pages face different directions.'),
          t('Nomor Halaman PDF menambahkan nomor dan bisa melewati sampul. Potong Margin PDF membuang tepi kosong supaya isinya tampil lebih besar di layar HP.', 'PDF Page Numbers adds numbers and can skip the cover. Crop PDF Margins removes empty edges so the content looks bigger on a phone screen.'),
          t('Proses PDF Sekaligus mengerjakan beberapa langkah dalam sekali jalan. Contohnya, gabungkan lampiran, tambahkan OCR, lalu beri watermark sebelum diunduh.', 'PDF Workflow does several steps in one go. For example, merge attachments, add OCR, then add a watermark before downloading.'),
        ],
        tools: ['merge-pdf', 'split-pdf', 'organize-pdf', 'rotate-pdf', 'page-numbers', 'crop-pdf', 'pdf-workflow'],
      },
      {
        h2: t('Ubah foto, gambar, atau hasil scan', 'Convert photos, images, or scans'),
        ul: [
          t('Scan Dokumen membuka kamera, mengenali tepi kertas, meluruskannya, lalu menyimpan semua halaman sebagai PDF.', 'Scan Document opens the camera, finds the paper edges, straightens them, and saves all pages as a PDF.'),
          t('PDF ke Word menghasilkan DOCX yang bisa diedit. Ambil Teks PDF cocok bila Anda hanya perlu menyalin tulisannya.', 'PDF to Word creates an editable DOCX. PDF to Text is best if you only need to copy the words.'),
          t('Foto ke PDF menyusun foto seperti JPG, PNG, WebP, atau AVIF sebagai halaman PDF. Dukungan HEIC, HEIF, dan TIFF mengikuti browser. PDF ke JPG mengekspor halaman ke JPG atau PNG.', 'Photo to PDF arranges photos such as JPG, PNG, WebP, or AVIF as PDF pages. HEIC, HEIF, and TIFF depend on your browser. PDF to JPG exports pages as JPG or PNG.'),
          t('PDF Scan Bisa Dicari memakai OCR Indonesia atau Inggris untuk menambahkan teks yang dapat dicari atau disalin sambil mempertahankan tampilan scan.', 'Searchable PDF uses Indonesian or English OCR to add text you can search and copy while keeping the look of the scan.'),
          t('Foto ke Word cocok kalau isi foto dokumen perlu diedit. Periksa hasil OCR sambil melihat foto asli sebelum mengekspor dokumen DOCX.', 'Photo to Word is for editing the text in a document photo. Compare the OCR result with the original photo before exporting the DOCX.'),
        ],
        tools: ['scan-document', 'pdf-to-word', 'pdf-to-text', 'photo-to-pdf', 'pdf-to-jpg', 'searchable-pdf', 'photo-to-word'],
      },
      {
        h2: t('Periksa revisi dan ukuran sebelum dikirim', 'Check revisions and size before sending'),
        ul: [
          t('Bandingkan PDF menampilkan dua versi berdampingan dan menandai halaman yang berbeda berdasarkan teks dan tampilan. Pencocokan mengikuti nomor halaman, sehingga sisipan dapat menggeser perbandingan setelahnya.', 'Compare PDF shows two versions side by side and marks pages whose text or appearance differs. Pages are matched by number, so an inserted page can shift everything after it.'),
          t('Kompres PDF menerima target KB atau MB. Mulai dengan mode yang menjaga teks dan tautan jika penerima masih perlu menyalin teks atau membuka tautan. Cek ukuran akhir dan pratinjau sebelum mengirim.', 'Compress PDF accepts a target in KB or MB. Start with the mode that keeps text and links if the recipient still needs to copy text or open links. Check the final size and preview before you send it.'),
        ],
        tools: ['compare-pdf', 'compress-pdf'],
      },
      {
        h2: t('Isi, lindungi, dan siapkan dokumen untuk ditandatangani', 'Fill in, protect, and prepare documents for signing'),
        ul: [
          t('Isi Formulir PDF dipakai bila kolomnya bisa diklik. Untuk formulir hasil scan, gunakan Tulis di PDF. Ratakan PDF menyatukan isian dengan halaman sebelum dikirim.', 'Use Fill PDF Form when the fields can be clicked. For scanned forms, use Write on PDF. Flatten PDF merges the answers into the page before you send it.'),
          t('Kunci PDF memasang kata sandi. Stempel PDF membubuhkan stempel teks atau gambar dengan ukuran dalam milimeter.', 'Lock PDF adds a password. Stamp PDF adds a text or image stamp sized in millimeters.'),
          t('Watermark PDF memberi label seperti “DRAF” atau “SALINAN”. Untuk menutupi informasi sensitif, gunakan Sensor PDF. Hasil sensor berupa salinan PDF berbasis gambar.', 'Watermark PDF adds a label such as “DRAFT” or “COPY”. To cover sensitive information, use Redact PDF. Its result is an image-based copy of the PDF.'),
          t('Tanda Tangan Massal menempelkan gambar tanda tangan dan paraf di banyak berkas. Simpan posisi dan keterangan sebagai template, lalu cek pratinjau untuk memastikan gambar tidak menutupi isi dokumen.', 'Batch Sign places signature and initials images on many files. Save the position and details as a template, then check the preview to make sure the images do not cover the content.'),
        ],
        tools: ['write-on-pdf', 'fill-pdf-form', 'flatten-pdf', 'lock-pdf', 'stamp-pdf', 'watermark-pdf', 'redact-pdf', 'batch-sign'],
      },
    ],
    closing: t('Simpan PDF asli. Untuk dokumen yang sudah bertanda tangan digital, cek hasil sebelum membagikan salinan yang diedit atau diekspor ulang.', 'Keep the original PDF. If a document already has a digital signature, check the result before sharing an edited or re-exported copy.'),
    cta: { label: t('Lihat semua alat PDF', 'See all PDF tools'), to: '/tools' },
  },
  'prepare-scanned-pdf-for-sending': {
    intro:
      t('Anda punya surat pengantar, hasil scan, dan beberapa lampiran yang harus dikirim sebagai satu PDF berukuran maksimal 2 MB. Contoh ini menunjukkan cara menyusun dokumen, mengecek revisi, lalu memilih hasil yang siap dikirim. Semua langkah berjalan di perangkat Anda.', 'You have a cover letter, scans, and several attachments to send as one PDF of at most 2 MB. This example shows how to put the document together, check revisions, and choose a result that is ready to send. Every step runs on your device.'),
    blocks: [
      {
        h2: t('Satukan berkas, tambahkan OCR dan watermark', 'Combine the files, add OCR and a watermark'),
        ol: [
          t('Buka Proses PDF Sekaligus. Pilih surat pengantar dan semua lampiran, lalu urutkan sesuai susunan yang ingin dibaca penerima.', 'Open PDF Workflow. Choose the cover letter and all attachments, then put them in the order the recipient should read them.'),
          t('Tambahkan “OCR agar teks bisa dicari” untuk halaman scan. Pilih bahasa sesuai isi dokumen. Kalau perlu label seperti “DRAF” atau “SALINAN”, isi teks watermark. Jalankan OCR sebelum watermark agar halaman scan bisa dibaca.', 'Add “OCR to make text searchable” for scanned pages. Choose the language of the document. If you need a label such as “DRAFT” or “COPY”, enter the watermark text. Run OCR before the watermark so scanned pages can be read.'),
          t('Pilih “Jalankan dan unduh PDF”. Coba cari kata yang muncul pada halaman scan dan periksa apakah urutan halaman sudah benar. Simpan pengaturannya jika susunan langkah ini akan sering dipakai.', 'Choose “Run and download PDF”. Search for a word that appears on a scanned page and check that the page order is right. Save the settings if you will use these steps often.'),
        ],
        tools: ['pdf-workflow', 'searchable-pdf'],
      },
      {
        h2: t('Cek revisi sebelum membuat salinan akhir', 'Check revisions before making the final copy'),
        p: [
          t('Jika ada dua versi, buka Bandingkan PDF. Pilih versi awal dan revisi, tekan “Bandingkan semua halaman”, lalu gunakan “Lompat ke perubahan”. Kedua tampilan bisa digulir bersama saat Anda memeriksa halaman.', 'If there are two versions, open Compare PDF. Choose the original and the revision, tap “Compare all pages”, then use “Jump to a change”. Both views can scroll together while you check the pages.'),
          t('Halaman dibandingkan dengan halaman bernomor sama. Kalau versi baru punya halaman sisipan di tengah, periksa sendiri mulai dari halaman sisipan itu.', 'Pages are compared with the page of the same number. If the new version has a page inserted in the middle, check by eye from that page on.'),
        ],
        tools: ['compare-pdf'],
      },
      {
        h2: t('Kompres sesuai batas pengiriman', 'Compress to the size limit'),
        p: [
          t('Buka Kompres PDF, aktifkan “Tetapkan ukuran maksimum”, lalu masukkan 2 MB atau batas yang diminta. Coba “Pertahankan teks dan tautan” dulu jika hasil OCR masih diperlukan.', 'Open Compress PDF, turn on “Set a maximum size”, then enter 2 MB or the limit you were given. Try “Keep text and links” first if you still need the OCR text.'),
          t('Jika ukurannya masih terlalu besar, pilih “Ubah halaman jadi gambar”. Teks hasil OCR tidak bisa disalin atau dicari lagi, dan tautannya tidak bisa diklik. Periksa apakah ukurannya sudah memenuhi target, lalu lihat pratinjaunya, terutama angka kecil dan catatan kaki.', 'If it is still too big, choose “Turn pages into images”. The OCR text can no longer be copied or searched, and links cannot be clicked. Check that the size meets the target, then look at the preview, especially small numbers and footnotes.'),
        ],
        tools: ['compress-pdf'],
      },
      {
        h2: t('Pakai template jika banyak berkas punya tata letak yang sama', 'Use a template when many files share a layout'),
        p: [
          t('Untuk sekumpulan berkas terpisah seperti surat dengan format sama, buka Tanda Tangan Massal. Pilih gambar tanda tangan yang berhak Anda gunakan, atur halaman dan posisi, serta tambahkan paraf bila diperlukan.', 'For a set of separate files, such as letters in the same format, open Batch Sign. Choose a signature image you are entitled to use, set the page and position, and add initials if needed.'),
          t('Simpan posisi, ukuran, nama, jabatan, dan tanggal sebagai template. Saat memakai template, pilih kembali gambar yang akan dipakai. Buka pratinjau sebelum memproses semua berkas.', 'Save the position, size, name, job title, and date as a template. When you use a template, choose the images again. Open the preview before processing all the files.'),
        ],
        tools: ['batch-sign'],
      },
      {
        callout: t('Jika PDF sudah memakai tanda tangan digital, simpan versi aslinya. Menggabungkan, mengompres, atau menambah watermark dapat membatalkan tanda tangan pada salinan hasil.', 'If a PDF already has a digital signature, keep the original. Merging, compressing, or watermarking can invalidate the signature in the new copy.'),
      },
    ],
    cta: { label: t('Buka Proses PDF Sekaligus', 'Open PDF Workflow'), to: '/tools/pdf-workflow' },
  },
  'sign-pdf-on-phone': {
    intro:
      t('Dokumen masuk lewat WhatsApp dan harus ditandatangani saat itu juga. Anda tidak perlu mencetak atau memasang aplikasi. Browser di Android maupun iPhone sudah cukup.', 'A document arrives on WhatsApp and has to be signed right away. You do not need to print it or install an app. The browser on Android or iPhone is enough.'),
    blocks: [
      {
        h2: t('Yang perlu disiapkan', 'What you need'),
        ul: [
          t('Berkas PDF yang akan ditandatangani, tersimpan di HP.', 'The PDF you want to sign, saved on your phone.'),
          t('Foto tanda tangan di kertas putih (opsional) bila Anda tidak ingin menggambar langsung.', 'A photo of your signature on white paper (optional), if you would rather not draw it.'),
          t('Koneksi internet hanya untuk membuka halaman, bukan untuk memproses dokumen.', 'An internet connection only to open the page, not to process the document.'),
        ],
      },
      {
        h2: t('Langkah 1: buka dokumen', 'Step 1: open the document'),
        p: [
          t('Buka halaman utama alat ini, lalu tekan “Pilih PDF”. Pilih PDF dari folder Unduhan atau dari aplikasi penyimpanan Anda.', 'Open the home page of this site and tap “Choose PDF”. Pick the PDF from your Downloads folder or your storage app.'),
          t('Setelah dimuat, halaman akan tampil seperti aslinya. Geser ke atas atau ke bawah untuk berpindah halaman.', 'Once loaded, the pages look just like the original. Swipe up or down to move between pages.'),
        ],
      },
      {
        h2: t('Langkah 2: buat dan tempel tanda tangan', 'Step 2: make and place your signature'),
        p: [
          t('Buka halaman yang mau ditandatangani, lalu tekan “Tanda tangan” di bagian bawah layar. Pilih “Gambar sendiri” untuk menggambar dengan jari, atau “Pakai foto” untuk memakai foto tanda tangan di kertas putih. Latar putih pada foto dihapus otomatis sehingga tersisa goresan tintanya.', 'Open the page you want to sign, then tap “Signature” at the bottom of the screen. Choose “Draw it” to draw with your finger, or “Use a photo” to use a photo of your signature on white paper. The white background is removed automatically, leaving only the ink.'),
          t('Kalau dokumen membutuhkan nama dan jabatan di bawah tanda tangan, buka “Tambah nama dan tanggal”. Tulisannya menyatu dengan gambar, jadi ikut tercetak di posisi yang sama.', 'If the document needs your name and job title under the signature, open “Add name and date”. The text becomes part of the image, so it is always printed in the same place.'),
          t('Tekan “Tempel di halaman”. Tanda tangan langsung muncul di halaman yang sedang Anda buka.', 'Tap “Place on page”. The signature appears right away on the page you have open.'),
        ],
      },
      {
        h2: t('Langkah 3: atur posisi', 'Step 3: adjust the position'),
        p: [
          t('Geser tanda tangan dengan jari ke posisi yang tepat. Tarik titik emas di sudut untuk mengubah ukuran, dan pakai tombol putar bila perlu dimiringkan sedikit agar sejajar dengan garis tanda tangan.', 'Drag the signature with your finger to the right spot. Pull the gold dot in the corner to resize it, and use the rotate button if it needs a slight tilt to match the signature line.'),
          t('Untuk presisi, gunakan dua jari untuk memperbesar tampilan. Posisi tanda tangan tetap benar saat zoom berubah.', 'For more precision, zoom in with two fingers. The signature stays in the right place when the zoom changes.'),
        ],
      },
      {
        h2: t('Tambahkan paraf, teks, atau stempel', 'Add initials, text, or a stamp'),
        p: [
          t('Bila setiap halaman perlu diparaf, tekan “Tanda tangan” lagi, buat gambar parafnya, lalu tekan “Simpan dulu, tempel nanti”. Setelah itu buka “Paraf semua halaman”. Geser salah satu paraf, dan posisi di halaman lain ikut menyesuaikan.', 'If every page needs your initials, tap “Signature” again, draw your initials, then tap “Save now, place later”. After that, open “Initial every page”. Drag one of the initials and the other pages follow.'),
          t('Tombol “Teks & centang” dipakai untuk mengisi nama, tanggal, atau kotak pilihan. Tombol “Stempel” untuk membubuhkan stempel, dengan lebar yang bisa diatur dalam milimeter.', 'Use the “Text & marks” button to fill in names, dates, or checkboxes. Use the “Stamp” button to add a stamp, with a width you can set in millimeters.'),
        ],
        tools: ['write-on-pdf', 'stamp-pdf'],
      },
      {
        h2: t('Langkah 4: unduh atau bagikan', 'Step 4: download or share'),
        p: [
          t('Tekan “Unduh PDF”. File baru akan tersimpan di folder Unduhan HP Anda dengan akhiran “-ttd”. PDF asli tidak diubah, jadi Anda tetap punya salinan tanpa tanda tangan bila perlu.', "Tap “Download PDF”. A new file is saved in your phone's Downloads folder with “-signed” at the end of its name. The original PDF does not change, so you still have an unsigned copy if you need it."),
          t('Panel hasil juga menyediakan tombol “Bagikan” di browser yang mendukung, sehingga berkasnya bisa langsung dikirim ke WhatsApp atau email.', 'The result panel also has a “Share” button in browsers that support it, so you can send the file straight to WhatsApp or email.'),
        ],
      },
      {
        h2: t('Kalau dokumennya lebih dari satu', 'If you have more than one document'),
        p: [
          t('Jika beberapa PDF memakai posisi yang sama, buka Tanda Tangan Massal. Anda bisa menyiapkan tanda tangan di halaman terakhir, paraf di semua halaman, dan keterangan nama atau jabatan. Cek satu atau beberapa berkas lewat pratinjau sebelum memproses semuanya.', 'If several PDFs use the same positions, open Batch Sign. You can put a signature on the last page, initials on every page, and a name or job title. Check one or more files in the preview before processing them all.'),
          t('Kalau penerima meminta satu berkas gabungan untuk dokumen dan lampirannya, susun dulu dengan Gabung PDF atau Proses PDF Sekaligus, lalu buka hasilnya di alat tanda tangan.', 'If the recipient wants the document and its attachments as one file, put them together first with Merge PDF or PDF Workflow, then open the result in the signing tool.'),
        ],
        tools: ['batch-sign', 'merge-pdf', 'pdf-workflow'],
      },
      {
        h2: t('Kendala yang sering muncul di HP', 'Common problems on a phone'),
        ul: [
          t('Layar kecil membuat penempatan presisi sulit: perbesar halaman dulu, lalu geser dengan gerakan pendek.', 'A small screen makes precise placement hard: zoom in first, then drag in short movements.'),
          t('Safari di iPhone kadang membuka PDF di penampil bawaan: pastikan Anda memilih berkas lewat tombol di halaman ini, bukan membukanya dari aplikasi Files.', 'Safari on iPhone sometimes opens PDFs in its own viewer: choose the file with the button on this page instead of opening it from the Files app.'),
          t('File sangat besar bisa lambat: tutup tab lain agar memori cukup.', 'Very large files can be slow: close other tabs to free up memory.'),
        ],
      },
    ],
    closing:
      t('Setelah selesai, periksa hasil unduhan di penampil PDF HP Anda untuk memastikan tanda tangan berada di tempat yang benar sebelum dikirim.', "When you finish, check the downloaded file in your phone's PDF viewer to make sure the signature is in the right place before you send it."),
  },
  'what-is-an-electronic-signature': {
    intro:
      t('Tanda tangan bisa terlihat serupa di atas PDF meski cara memeriksa identitas penanda tangan dan keutuhan dokumennya berbeda. Di Indonesia, syarat keabsahan berkaitan dengan proses yang dipakai untuk menandatangani dokumen.', "Signatures can look alike on a PDF even though the way to check the signer's identity and the document's integrity differs. In Indonesia, validity depends on the process used to sign the document."),
    blocks: [
      {
        h2: t('Definisi singkat', 'A short definition'),
        p: [
          t('Tanda tangan elektronik mengaitkan penanda tangan dengan informasi elektronik untuk membantu memeriksa identitas dan keutuhan informasi tersebut.', 'An electronic signature links a signer to electronic information, to help verify who signed and that the information is intact.'),
          t('Pasal 59 PP No. 71 Tahun 2019 antara lain mensyaratkan kendali penanda tangan atas data pembuatan tanda tangan, cara untuk menunjukkan identitas dan persetujuannya, serta kemampuan mengetahui perubahan setelah penandatanganan.', 'Article 59 of Government Regulation (PP) No. 71 of 2019 requires, among other things, that the signer controls the signature creation data, that there is a way to show their identity and consent, and that changes made after signing can be detected.'),
        ],
      },
      {
        h2: t('Dua jenis menurut aturan Indonesia', 'Two types under Indonesian rules'),
        ol: [
          t('Tanda tangan elektronik tersertifikasi menggunakan sertifikat dari Penyelenggara Sertifikasi Elektronik (PSrE) Indonesia dan perangkat pembuat tanda tangan tersertifikasi.', 'A certified electronic signature uses a certificate from an Indonesian Electronic Certification Provider (PSrE) and a certified signature creation device.'),
          t('Tanda tangan elektronik tidak tersertifikasi dibuat tanpa jasa PSrE Indonesia. Kekuatan pembuktiannya bergantung pada bukti dan proses yang menyertai penandatanganan.', 'An uncertified electronic signature is made without an Indonesian PSrE. How strong it is as evidence depends on the records and process that go with the signing.'),
        ],
      },
      {
        h2: t('Periksa format yang diterima', 'Check which format is accepted'),
        p: [
          t('Tanyakan format tanda tangan yang diterima sebelum mengisi surat, formulir, atau dokumen internal. Kalau penerima menerima gambar tanda tangan, simpan dokumen asli dan pastikan pihak yang bersangkutan menyetujui isi dokumen.', 'Ask which kind of signature is accepted before you fill in a letter, form, or internal document. If the recipient accepts a signature image, keep the original document and make sure everyone involved agrees with its content.'),
        ],
      },
      {
        h2: t('Kapan sebaiknya memakai PSrE', 'When to use a PSrE'),
        p: [
          t('Jika penerima mensyaratkan tanda tangan tersertifikasi, siapkan dokumen final dan gunakan layanan PSrE. Selesaikan pekerjaan seperti mengisi formulir, menggabungkan lampiran, dan mengompres PDF sebelum penandatanganan.', 'If the recipient requires a certified signature, prepare the final document and use a PSrE service. Finish work such as filling in forms, merging attachments, and compressing the PDF before signing.'),
          t('Alat tanda tangan di situs ini menempelkan gambar dan keterangan ke halaman, bukan tanda tangan tersertifikasi. Bila PDF yang Anda buka sudah memuat tanda tangan digital, beberapa alat akan memberi peringatan sebelum Anda mengubah salinannya.', 'The signing tool on this site places images and text on the page. It does not create certified signatures. If a PDF you open already has a digital signature, several tools warn you before you change the copy.'),
        ],
        tools: ['fill-pdf-form', 'pdf-workflow', 'compress-pdf'],
      },
    ],
    sources: [signatureRules],
    cta: { label: t('Lihat alat untuk menyiapkan PDF', 'See tools for preparing a PDF'), to: '/tools' },
  },
  'electronic-vs-certified-signature': {
    intro:
      t('Dua PDF bisa menampilkan gambar tanda tangan yang sama, tetapi pembaca mungkin hanya dapat memeriksa identitas dan keutuhan dokumen lewat informasi yang tersimpan di salah satunya.', "Two PDFs can show the same signature image, while only one of them stores the information a reader needs to check the signer's identity and the document's integrity."),
    blocks: [
      {
        h2: t('Gambar tanda tangan di halaman PDF', 'A signature image on a PDF page'),
        p: [
          t('Gambar menampilkan bentuk tanda tangan yang ditambahkan ke halaman. Bukti siapa yang menyetujui isi dokumen perlu dilihat dari proses yang menyertainya. Gunakan gambar milik sendiri atau gambar yang penggunaannya sudah diizinkan pemiliknya.', 'The image shows the shape of a signature added to the page. Proof of who agreed to the content has to come from the process around it. Use your own image, or one its owner has allowed you to use.'),
        ],
      },
      {
        h2: t('Tanda tangan tersertifikasi PSrE', 'A signature certified by a PSrE'),
        p: [
          t('Tanda tangan elektronik tersertifikasi menggunakan sertifikat dari PSrE Indonesia. Sertifikat dan data tanda tangan kriptografis membantu pemeriksaan identitas serta keutuhan bagian dokumen yang ditandatangani.', "A certified electronic signature uses a certificate from an Indonesian PSrE. The certificate and cryptographic signature data help verify the signer's identity and the integrity of the signed part of the document."),
          t('Perubahan setelah penandatanganan dapat memengaruhi hasil pemeriksaan, termasuk ketika PDF digabung atau diekspor ulang. Simpan berkas asli yang sudah ditandatangani dan selesaikan penyuntingan sebelum menandatangani versi final.', 'Changes after signing can affect verification, including when a PDF is merged or exported again. Keep the original signed file and finish editing before you sign the final version.'),
        ],
      },
      {
        h2: t('Cara memeriksa revisi sebelum tanda tangan', 'How to check revisions before signing'),
        p: [
          t('Gunakan Bandingkan PDF untuk melihat perbedaan teks dan tampilan sebelum memilih versi final. Jika muncul peringatan tanda tangan digital, pertahankan berkas aslinya dan gunakan layanan PSrE yang sesuai untuk memeriksa status sertifikat.', 'Use Compare PDF to see differences in text and appearance before you choose the final version. If a digital signature warning appears, keep the original file and use a suitable PSrE service to check the certificate status.'),
        ],
        tools: ['compare-pdf'],
      },
      {
        h2: t('Pilih cara yang diterima pihak tujuan', 'Choose what the recipient accepts'),
        p: [
          t('Tanyakan syarat penerima sebelum mengirim dokumen. Jika gambar diterima dan ada beberapa dokumen berformat sama, gunakan template di Tanda Tangan Massal supaya posisi gambar dan parafnya tidak perlu diatur ulang.', "Ask about the recipient's requirements before you send a document. If an image is accepted and you have several documents in the same format, use a template in Batch Sign so you do not have to position the signature and initials again."),
        ],
        tools: ['batch-sign'],
      },
    ],
    sources: [signatureRules],
    cta: { label: t('Buka Bandingkan PDF', 'Open Compare PDF'), to: '/tools/compare-pdf' },
  },
  'sign-in-word-save-as-pdf': {
    intro:
      t('Microsoft Word menyediakan beberapa cara menyisipkan tanda tangan. Masing-masing punya kelebihan, dan semuanya berakhir pada satu langkah yang sama: menyimpan dokumen sebagai PDF agar tampilannya tidak bergeser.', 'Microsoft Word offers several ways to add a signature. Each has its strengths, and all of them end with the same step: saving the document as a PDF so the layout does not shift.'),
    blocks: [
      {
        h2: t('Cara 1: sisipkan gambar tanda tangan', 'Way 1: insert a signature image'),
        p: [
          t('Kelebihannya, bentuknya sama dengan tanda tangan Anda di kertas dan gambarnya bisa dipakai lagi. Kekurangannya, foto yang gelap atau berbayang sulit dibersihkan latarnya.', 'The advantage is that it looks like your signature on paper and you can use the image again. The drawback is that the background of a dark or shadowy photo is hard to clean.'),
        ],
        ol: [
          t('Buat tanda tangan di kertas putih, foto dengan pencahayaan rata, lalu pindahkan fotonya ke komputer.', 'Sign on white paper, photograph it in even light, then move the photo to your computer.'),
          t('Di Word, buka Insert → Pictures dan pilih foto tanda tangan.', 'In Word, open Insert → Pictures and choose the signature photo.'),
          t('Gunakan Picture Format → Remove Background atau atur transparansi agar latar putih hilang.', 'Use Picture Format → Remove Background, or adjust the transparency, so the white background disappears.'),
          t('Ubah tata letak gambar menjadi “In Front of Text” supaya bisa digeser bebas tanpa mengganggu teks.', 'Change the image layout to “In Front of Text” so you can move it freely without disturbing the text.'),
        ],
      },
      {
        h2: t('Cara 2: gambar langsung dengan fitur Draw', 'Way 2: draw it with the Draw feature'),
        p: [
          t('Kalau Anda memakai Word versi terbaru dengan layar sentuh, tab Draw memungkinkan Anda menggambar tanda tangan langsung di dokumen. Hasilnya berupa objek tinta yang bisa dipindah dan diubah ukurannya seperti gambar.', 'If you have a recent version of Word and a touch screen, the Draw tab lets you draw your signature right in the document. The result is an ink object you can move and resize like an image.'),
          t('Kelebihannya, Anda tidak perlu memfoto apa pun. Kekurangannya, hasil gambar dengan mouse kurang natural dibanding tanda tangan asli yang dipindai.', 'The advantage is that you do not have to photograph anything. The drawback is that drawing with a mouse looks less natural than a scanned signature.'),
        ],
      },
      {
        h2: t('Cara 3: gunakan Signature Line di Word desktop', 'Way 3: use a Signature Line in desktop Word'),
        p: [
          t('Menu Insert → Signature Line menambahkan tempat tanda tangan yang bisa memuat nama dan jabatan. Saat penanda tangan menyelesaikan proses Sign, Word menambahkan tampilan tanda tangan dan tanda tangan digital berbasis sertifikat pada file Word.', 'Insert → Signature Line adds a place to sign that can include a name and job title. When the signer completes the Sign step, Word adds a visible signature and a certificate-based digital signature to the Word file.'),
          t('Kelebihannya, perubahan isi setelah ditandatangani bisa diketahui. Kekurangannya, penanda tangan harus punya sertifikat digital, dan tanda tangan digitalnya tidak ikut terbawa saat dokumen disimpan sebagai PDF.', 'The advantage is that later changes can be detected. The drawback is that the signer needs a digital certificate, and the digital signature is not carried over when the document is saved as a PDF.'),
          t('Kalau penerima meminta PDF yang ditandatangani secara digital, ekspor PDF final terlebih dahulu dan gunakan layanan penandatanganan yang sesuai untuk berkas PDF tersebut.', 'If the recipient asks for a digitally signed PDF, export the final PDF first and use a suitable signing service for that PDF.'),
        ],
      },
      {
        h2: t('Menyimpan sebagai PDF', 'Saving as a PDF'),
        p: [
          t('Untuk menyimpan salinan PDF, pilih File → Save As atau Export, lalu pilih format PDF. Periksa hasilnya di penampil PDF untuk memastikan tanda tangan berada di halaman dan posisi yang benar.', 'To save a PDF copy, choose File → Save As or Export, then pick the PDF format. Check the result in a PDF viewer to make sure the signature is on the right page and in the right place.'),
        ],
      },
      {
        h2: t('Kalau Anda hanya punya PDF, bukan file Word', 'If you only have a PDF, not the Word file'),
        p: [
          t('Jika isinya sudah final, buka PDF di alat tanda tangan, tempel tanda tangan, lalu unduh salinannya. Jika isinya masih perlu diubah, gunakan PDF ke Word dulu.', 'If the content is final, open the PDF in the signing tool, place your signature, and download the copy. If the content still needs changes, use PDF to Word first.'),
        ],
        tools: ['pdf-to-word'],
      },
      {
        h2: t('Kalau sumbernya foto dokumen', 'If your source is a photo of a document'),
        p: [
          t('Pilih Foto ke Word jika teks dari beberapa foto perlu disunting dalam satu DOCX. Tinjau hasil OCR sebelum mengunduh. Jika cukup menyusun foto sebagai halaman PDF, gunakan Foto ke PDF, lalu tambahkan gambar tanda tangan setelah susunan halaman final.', 'Choose Photo to Word if the text from several photos needs editing in one DOCX. Review the OCR result before downloading. If you only need the photos as PDF pages, use Photo to PDF, then add your signature image once the page order is final.'),
        ],
        tools: ['photo-to-word', 'photo-to-pdf'],
      },
    ],
    sources: [{
      label: t('Panduan tanda tangan digital Microsoft 365', 'Microsoft 365 digital signature guide'),
      url: 'https://support.microsoft.com/en-us/office/security-privacy/add-or-remove-a-digital-signature-for-microsoft-365-files',
    }],
    closing:
      t('Selesaikan penyuntingan dan periksa posisi tanda tangan pada PDF akhir sebelum membagikannya.', "Finish editing and check the signature's position in the final PDF before you share it."),
  },
}

/** Alat utama sebuah panduan, untuk ikon dan warnanya di daftar. */
export const articleTool = (slug: ArticleMeta['slug']) => {
  const first = BODIES[slug].blocks.flatMap((block) => ('tools' in block && block.tools) || [])[0]
  return TOOLS.find((tool) => tool.slug === first)
}

const toolNames = new Map(TOOLS.map((tool) => [tool.slug, tool.name]))
const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: 'UTC' })

export function ArticlePage({ article }: { article: ArticleMeta }) {
  const body = BODIES[article.slug]
  const others = ARTICLES.filter((item) => item.slug !== article.slug).slice(0, 2)
  const date = article.updated ?? article.date
  const cta = body.cta ?? { label: t('Buka alat tanda tangan', 'Open the signing tool'), to: '/' }

  return (
    <article className="mx-auto w-full max-w-3xl px-5 pt-3 pb-4 sm:pt-8">
      <Link to="/guides" className="-ml-1.5 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-gold hover:underline">
        <ChevronLeft className="size-4.5" aria-hidden />{t(' Semua panduan', ' All guides')}
      </Link>
      <h1 className="mt-1 font-serif text-3xl leading-tight tracking-tight sm:text-[2.4rem]">
        {article.title}
      </h1>
      <p className="mt-2 text-xs text-muted">
        {article.readingMinutes}{t(' menit baca · ', ' min read · ')}{article.updated ? t('Diperbarui', 'Updated') : t('Terbit', 'Published')}{' '}
        <time dateTime={date}>{dateFormat.format(new Date(date))}</time>
      </p>
      <p className="mt-4 text-base leading-relaxed text-ink-soft">{body.intro}</p>

      <div className="mt-8 space-y-2">
        {body.blocks.map((block, index) => (
          <section key={index}>
            {'callout' in block ? (
              <p className="my-5 rounded-2xl bg-gold-soft px-4 py-3 text-sm leading-relaxed text-ink-soft">
                {block.callout}
              </p>
            ) : (
              <div className="mt-7 first:mt-0">
                <h2 className="font-serif text-xl tracking-tight text-ink">{block.h2}</h2>
                {block.p?.map((paragraph) => (
                  <p key={paragraph} className="mt-2.5 text-base leading-relaxed text-ink-soft">
                    {paragraph}
                  </p>
                ))}
                {block.ul && (
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-base leading-relaxed text-ink-soft">
                    {block.ul.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
                {block.ol && (
                  <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-base leading-relaxed text-ink-soft">
                    {block.ol.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                )}
                {block.tools && (
                  <ul className="mt-3 flex flex-wrap gap-2" aria-label={t(`Alat untuk ${block.h2.toLowerCase()}`, `Tools for ${block.h2.toLowerCase()}`)}>
                    {block.tools.map((slug) => (
                      <li key={slug}>
                        <Link to={`/tools/${slug}`} className="inline-flex rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-gold ring-1 ring-line hover:underline">
                          {toolNames.get(slug)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>
        ))}
      </div>

      {body.closing && (
        <p className="mt-7 border-l-2 border-gold pl-4 text-base leading-relaxed text-ink-soft">
          {body.closing}
        </p>
      )}

      {body.sources && (
        <div className="mt-6 space-y-1 text-sm">
          <p className="font-medium text-ink-soft">{t('Rujukan', 'References')}</p>
          {body.sources.map((source) => (
            <a key={source.url} href={source.url} className="block text-gold underline-offset-2 hover:underline">
              {source.label}
            </a>
          ))}
        </div>
      )}

      <div className="mt-8 rounded-2xl bg-surface p-5 ring-1 ring-line/70">
        <p className="font-serif text-lg tracking-tight">{t('Coba langsung', 'Try it now')}</p>
        <Link
          to={cta.to}
          className="mt-3 inline-flex h-11 items-center justify-center rounded-xl bg-ink px-5 text-sm font-medium text-on-ink transition active:scale-[0.99]"
        >
          {cta.label}
        </Link>
      </div>

      <AdSlot slot="content" className="mt-8" />

      <section className="mt-10">
        <h2 className="font-serif text-2xl tracking-tight">{t('Baca juga', 'Read next')}</h2>
        <ul className="mt-3 space-y-2">
          {others.map((item) => (
            <li key={item.slug}>
              <Link
                to={`/guides/${item.slug}`}
                className="block rounded-xl bg-surface/70 px-4 py-3 ring-1 ring-line/70 transition hover:ring-gold/60"
              >
                <span className="text-base font-medium text-ink">{item.title}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          {t('Ada pertanyaan? Kirim ke', 'Questions? Write to')}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-gold hover:underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </article>
  )
}

export function ArticleBody({ kind }: { kind: string }): ReactNode {
  return BODIES[kind]?.intro ?? null
}
