import { ChevronLeft } from 'lucide-react'
import { t } from '../../i18n'
import { TOOLS, type ToolMeta, type ToolSlug } from '../../site/routes'
import { Link } from '../../router'
import { PrivacyLine } from '../components/PickArea'
import { ToolIcon } from '../site/ToolIcon'

const STEPS: Record<ToolSlug, string[]> = {
  'lock-pdf': [
    t('Pilih PDF yang akan dilindungi.', 'Choose the PDF you want to protect.'),
    t('Buat kata sandi dan tentukan izin cetak, salin, dan ubah.', 'Create a password and decide whether printing, copying, and changes are allowed.'),
    t('Unduh PDF terkunci, lalu kirim kata sandinya lewat jalur lain.', 'Download the locked PDF, then send the password another way.'),
  ],
  'unlock-pdf': [
    t('Pilih PDF yang terkunci.', 'Choose the locked PDF.'),
    t('Masukkan kata sandinya.', 'Enter its password.'),
    t('Unduh salinan yang bisa dibuka tanpa kata sandi.', 'Download a copy that opens without a password.'),
  ],
  'page-numbers': [
    t('Pilih PDF.', 'Choose a PDF.'),
    t('Atur posisi, bentuk nomor, dan halaman awal.', 'Set the position, number style, and first page.'),
    t('Periksa pratinjau, lalu unduh.', 'Check the preview, then download.'),
  ],
  'crop-pdf': [
    t('Pilih PDF dan halaman yang ingin dilihat.', 'Choose a PDF and the page you want to see.'),
    t('Tarik garis batas atau kenali margin otomatis.', 'Drag the crop lines or detect the margins automatically.'),
    t('Terapkan ke satu atau semua halaman, lalu unduh.', 'Apply it to one page or all pages, then download.'),
  ],
  'flatten-pdf': [
    t('Pilih PDF yang kolomnya sudah diisi.', 'Choose a PDF whose fields are already filled in.'),
    t('Tekan “Ratakan dan unduh PDF”.', 'Tap “Flatten and download PDF”.'),
    t('Kirim hasilnya dan simpan PDF aslinya.', 'Send the result and keep the original PDF.'),
  ],
  'pdf-to-word': [
    t('Pilih PDF.', 'Choose a PDF.'),
    t('Tentukan cara membaca halaman hasil scan.', 'Choose how scanned pages should be read.'),
    t('Unduh Word dan periksa tata letaknya.', 'Download the Word file and check its layout.'),
  ],
  'pdf-to-text': [
    t('Pilih PDF. Teksnya langsung diambil.', 'Choose a PDF. Its text is read right away.'),
    t('Baca halaman scan dengan OCR bila diminta.', 'Read scanned pages with OCR if asked.'),
    t('Salin teksnya atau unduh sebagai .txt.', 'Copy the text or download it as .txt.'),
  ],
  'scan-document': [
    t('Buka kamera dan foto setiap halaman, atau pilih dari galeri.', 'Open the camera and photograph each page, or choose photos from your gallery.'),
    t('Periksa keempat sudutnya dan pilih tampilan.', 'Check the four corners and choose a look.'),
    t('Simpan semua halaman sebagai satu PDF.', 'Save all pages as one PDF.'),
  ],
  'write-on-pdf': [
    t('Buka PDF atau formulir hasil scan.', 'Open a PDF or scanned form.'),
    t('Ketik teks atau pilih centang, lalu ketuk tempatnya di halaman.', 'Type text or choose a check, then tap where it goes on the page.'),
    t('Geser dan atur ukurannya, lalu unduh.', 'Move and resize it, then download.'),
  ],
  'stamp-pdf': [
    t('Buka PDF yang akan distempel.', 'Open the PDF you want to stamp.'),
    t('Buat stempel teks atau pilih gambar stempel.', 'Make a text stamp or choose a stamp image.'),
    t('Tempel di halaman, geser ke posisi yang pas, lalu unduh.', 'Place it on the page, move it to the right spot, then download.'),
  ],
  'pdf-workflow': [
    t('Pilih satu PDF atau urutkan beberapa PDF untuk digabung.', 'Choose one PDF, or put several in order to merge them.'),
    t('Atur langkah OCR, putar, atau watermark. Simpan pengaturan bila akan dipakai lagi.', 'Set the OCR, rotate, or watermark steps. Save the settings if you will use them again.'),
    t('Jalankan proses dan unduh satu PDF hasil akhir.', 'Run it and download one finished PDF.'),
  ],
  'compare-pdf': [
    t('Pilih dua PDF sebagai versi awal dan versi revisi.', 'Choose two PDFs as the original and the revision.'),
    t('Bandingkan tampilan dan teks pada nomor halaman yang sama.', 'Compare the look and text of pages with the same number.'),
    t('Lompat ke perubahan dan periksa kedua versi berdampingan.', 'Jump to a change and check both versions side by side.'),
  ],
  'merge-pdf': [
    t('Pilih dua berkas PDF atau lebih.', 'Choose two or more PDF files.'),
    t('Atur urutan dengan tombol panah pada daftar.', 'Change the order with the arrow buttons in the list.'),
    t('Tekan “Gabung” untuk mengunduh satu PDF hasil gabungan.', 'Tap “Merge” to download one combined PDF.'),
  ],
  'split-pdf': [
    t('Pilih PDF yang ingin dipisah.', 'Choose the PDF you want to split.'),
    t('Tentukan rentang halaman (mis. 1-3, 5) atau pilih pecah tiap halaman.', 'Enter page ranges (such as 1-3, 5) or choose to split every page.'),
    t('Unduh satu berkas, atau semua berkas sekaligus.', 'Download one file, or all files at once.'),
  ],
  'pdf-to-jpg': [
    t('Pilih PDF.', 'Choose a PDF.'),
    t('Tentukan format gambar dan resolusinya.', 'Choose the image format and resolution.'),
    t('Unduh semua gambar yang dihasilkan.', 'Download all the images.'),
  ],
  'photo-to-pdf': [
    t('Pilih beberapa foto sekaligus.', 'Choose several photos at once.'),
    t('Atur urutan dan ukuran halaman.', 'Set their order and the page size.'),
    t('Tekan “Buat PDF” lalu unduh hasilnya.', 'Tap “Create PDF” and download the result.'),
  ],
  'photo-to-word': [
    t('Pilih foto dokumen, lalu atur urutan dan arahnya.', 'Choose document photos, then set their order and direction.'),
    t('Baca teksnya, lalu koreksi sambil melihat foto.', 'Read the text, then correct it while looking at the photo.'),
    t('Unduh semua halaman sebagai satu dokumen Word.', 'Download all pages as one Word document.'),
  ],
  'searchable-pdf': [
    t('Pilih PDF hasil scan.', 'Choose a scanned PDF.'),
    t('Pilih bahasa teks pada halaman.', 'Choose the language of the text on the pages.'),
    t('Unduh PDF dan cari kata di dalamnya.', 'Download the PDF and search for words in it.'),
  ],
  'organize-pdf': [
    t('Buka PDF untuk melihat pratinjau halaman.', 'Open a PDF to see a preview of its pages.'),
    t('Seret, putar, atau hapus halaman.', 'Drag, rotate, or delete pages.'),
    t('Unduh PDF dengan susunan baru.', 'Download the PDF in its new order.'),
  ],
  'redact-pdf': [
    t('Buka PDF dan pilih halaman.', 'Open a PDF and choose a page.'),
    t('Tarik kotak untuk menutup bagian sensitif.', 'Drag boxes over the sensitive parts.'),
    t('Unduh salinan PDF yang sudah disensor.', 'Download the redacted copy.'),
  ],
  'compress-pdf': [
    t('Pilih PDF yang ukurannya terlalu besar.', 'Choose the PDF that is too big.'),
    t('Pilih metode kompresi dan tetapkan ukuran maksimum jika diperlukan.', 'Choose a compression method and set a maximum size if you need one.'),
    t('Cek ukuran hasil dan pratinjau kualitas, lalu unduh salinannya.', 'Check the final size and preview the quality, then download the copy.'),
  ],
  'compress-image': [
    t('Pilih satu atau beberapa foto JPG/JPEG.', 'Choose one or more JPG/JPEG photos.'),
    t('Isi ukuran maksimum, misalnya 200 KB, atau pilih ukuran cepat.', 'Enter a maximum size, such as 200 KB, or pick a quick size.'),
    t('Pilih format JPG, JPEG, WebP, atau PNG, lalu unduh foto yang sudah di bawah batas.', 'Choose JPG, JPEG, WebP, or PNG, then download the photos that are under the limit.'),
  ],
  'rotate-pdf': [
    t('Pilih PDF.', 'Choose a PDF.'),
    t('Tentukan sudut putar dan halaman yang ingin diputar.', 'Choose the rotation angle and which pages to rotate.'),
    t('Unduh PDF dengan arah halaman yang sudah diperbaiki.', 'Download the PDF with its pages facing the right way.'),
  ],
  'watermark-pdf': [
    t('Pilih PDF.', 'Choose a PDF.'),
    t('Isi teks watermark, lalu atur warna, ukuran, dan kepekatannya.', 'Enter the watermark text, then set its color, size, and strength.'),
    t('Unduh PDF yang sudah diberi watermark.', 'Download the watermarked PDF.'),
  ],
  'fill-pdf-form': [
    t('Pilih PDF yang memiliki kolom formulir.', 'Choose a PDF that has form fields.'),
    t('Isi kolom teks, centang, dan pilihan yang tersedia.', 'Fill in the text fields, checkboxes, and choices.'),
    t('Ratakan isian bila perlu, lalu unduh PDF.', 'Flatten the answers if you like, then download the PDF.'),
  ],
  'batch-sign': [
    t('Pilih beberapa PDF sekaligus.', 'Choose several PDFs at once.'),
    t('Atur gambar tanda tangan dan paraf. Simpan posisi dan keterangan sebagai template.', 'Set the signature and initials images. Save the positions and details as a template.'),
    t('Lihat pratinjau, proses dokumen, lalu unduh salinannya.', 'Check the preview, process the documents, then download the copies.'),
  ],
}

/** Kop halaman alat dibuat pendek supaya tombol pilih berkas langsung terlihat. */
export function ToolIntro({ tool }: { tool: ToolMeta }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-3 sm:pt-7">
      <Link to="/tools" className="-ml-1.5 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-gold hover:underline">
        <ChevronLeft className="size-4.5" aria-hidden />{t(' Semua alat', ' All tools')}
      </Link>
      <div data-tone={tool.group} className="mt-1 flex items-start gap-4">
        <span className="mt-1 grid size-12 shrink-0 place-items-center rounded-2xl bg-tone-soft text-tone sm:size-14"><ToolIcon name={tool.icon} className="size-6 sm:size-7" /></span>
        <div>
          <h1 className="font-serif text-[2rem] leading-tight tracking-tight sm:text-[2.6rem]">{tool.name}</h1>
          <p className="mt-1 text-[1.06rem] leading-relaxed text-ink-soft">{tool.tagline}</p>
        </div>
      </div>
    </div>
  )
}

/** Cara pakai, penjelasan, dan alat sejenis. Dirender statis agar terbaca mesin pencari. */
export function ToolFooter({ tool }: { tool: ToolMeta }) {
  const related = TOOLS.filter((item) => item.group === tool.group && item.slug !== tool.slug).slice(0, 4)
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-4">
      <PrivacyLine className="mt-5" />

      <section aria-labelledby="how-to-use" className="reveal mt-12 border-t border-line pt-8">
        <h2 id="how-to-use" className="font-serif text-2xl tracking-tight">{t('Cara pakai', 'How to use it')}</h2>
        <ol className="mt-4 space-y-3.5">
          {STEPS[tool.slug].map((step, index) => (
            <li key={step} className="flex gap-3.5 leading-relaxed">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold-soft text-sm font-semibold text-gold">{index + 1}</span>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-5 leading-relaxed text-ink-soft">{tool.description}</p>
      </section>

      <section aria-labelledby="related-tools" data-tone={tool.group} className="reveal mt-10">
        <h2 id="related-tools" className="font-serif text-2xl tracking-tight">{t('Mungkin Anda juga perlu', 'You may also need')}</h2>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {related.map((item) => (
            <li key={item.slug}>
              <Link to={`/tools/${item.slug}`} className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface px-4 py-2.5 font-medium ring-1 ring-line transition hover:ring-tone/50">
                <ToolIcon name={item.icon} className="size-5 shrink-0 text-tone" /> {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
