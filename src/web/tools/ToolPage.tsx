import { ChevronLeft } from 'lucide-react'
import { TOOLS, type ToolMeta, type ToolSlug } from '../../site/routes'
import { Link } from '../../router'
import { PrivacyLine } from '../components/PickArea'
import { ToolIcon } from '../site/ToolIcon'

const STEPS: Record<ToolSlug, string[]> = {
  'kunci-pdf': [
    'Pilih PDF yang akan dilindungi.',
    'Buat kata sandi dan tentukan izin cetak, salin, dan ubah.',
    'Unduh PDF terkunci, lalu kirim kata sandinya lewat jalur lain.',
  ],
  'buka-kunci-pdf': [
    'Pilih PDF yang terkunci.',
    'Masukkan kata sandinya.',
    'Unduh salinan yang bisa dibuka tanpa kata sandi.',
  ],
  'nomor-halaman-pdf': [
    'Pilih PDF.',
    'Atur posisi, bentuk nomor, dan halaman awal.',
    'Periksa pratinjau, lalu unduh.',
  ],
  'potong-margin-pdf': [
    'Pilih PDF dan halaman yang ingin dilihat.',
    'Tarik garis batas atau kenali margin otomatis.',
    'Terapkan ke satu atau semua halaman, lalu unduh.',
  ],
  'ratakan-pdf': [
    'Pilih PDF yang kolomnya sudah diisi.',
    'Tekan “Ratakan dan unduh PDF”.',
    'Kirim hasilnya dan simpan PDF aslinya.',
  ],
  'pdf-ke-word': [
    'Pilih PDF.',
    'Tentukan cara membaca halaman hasil scan.',
    'Unduh Word dan periksa tata letaknya.',
  ],
  'pdf-ke-teks': [
    'Pilih PDF. Teksnya langsung diambil.',
    'Baca halaman scan dengan OCR bila diminta.',
    'Salin teksnya atau unduh sebagai .txt.',
  ],
  'scan-dokumen': [
    'Buka kamera dan foto setiap halaman, atau pilih dari galeri.',
    'Periksa keempat sudutnya dan pilih tampilan.',
    'Simpan semua halaman sebagai satu PDF.',
  ],
  'tulis-di-pdf': [
    'Buka PDF atau formulir hasil scan.',
    'Ketik teks atau pilih centang, lalu ketuk tempatnya di halaman.',
    'Geser dan atur ukurannya, lalu unduh.',
  ],
  'stempel-pdf': [
    'Buka PDF yang akan distempel.',
    'Buat stempel teks atau pilih gambar stempel.',
    'Tempel di halaman, geser ke posisi yang pas, lalu unduh.',
  ],
  'workflow-pdf': [
    'Pilih satu PDF atau urutkan beberapa PDF untuk digabung.',
    'Atur langkah OCR, putar, atau watermark. Simpan pengaturan bila akan dipakai lagi.',
    'Jalankan proses dan unduh satu PDF hasil akhir.',
  ],
  'bandingkan-pdf': [
    'Pilih dua PDF sebagai versi awal dan versi revisi.',
    'Bandingkan tampilan dan teks pada nomor halaman yang sama.',
    'Lompat ke perubahan dan periksa kedua versi berdampingan.',
  ],
  'gabung-pdf': [
    'Pilih dua berkas PDF atau lebih.',
    'Atur urutan dengan tombol panah pada daftar.',
    'Tekan “Gabung” untuk mengunduh satu PDF hasil gabungan.',
  ],
  'pisah-pdf': [
    'Pilih PDF yang ingin dipisah.',
    'Tentukan rentang halaman (mis. 1-3, 5) atau pilih pecah tiap halaman.',
    'Unduh satu berkas, atau semua berkas sekaligus.',
  ],
  'pdf-ke-jpg': [
    'Pilih PDF.',
    'Tentukan format gambar dan resolusinya.',
    'Unduh semua gambar yang dihasilkan.',
  ],
  'foto-ke-pdf': [
    'Pilih beberapa foto sekaligus.',
    'Atur urutan dan ukuran halaman.',
    'Tekan “Buat PDF” lalu unduh hasilnya.',
  ],
  'foto-ke-word': [
    'Pilih foto dokumen, lalu atur urutan dan arahnya.',
    'Baca teksnya, lalu koreksi sambil melihat foto.',
    'Unduh semua halaman sebagai satu dokumen Word.',
  ],
  'pdf-bisa-dicari': [
    'Pilih PDF hasil scan.',
    'Pilih bahasa teks pada halaman.',
    'Unduh PDF dan cari kata di dalamnya.',
  ],
  'susun-pdf': [
    'Buka PDF untuk melihat pratinjau halaman.',
    'Seret, putar, atau hapus halaman.',
    'Unduh PDF dengan susunan baru.',
  ],
  'sensor-pdf': [
    'Buka PDF dan pilih halaman.',
    'Tarik kotak untuk menutup bagian sensitif.',
    'Unduh salinan PDF yang sudah disensor.',
  ],
  'kompres-pdf': [
    'Pilih PDF yang ukurannya terlalu besar.',
    'Pilih metode kompresi dan tetapkan ukuran maksimum jika diperlukan.',
    'Cek ukuran hasil dan pratinjau kualitas, lalu unduh salinannya.',
  ],
  'kompres-jpg': [
    'Pilih satu atau beberapa foto JPG/JPEG.',
    'Isi ukuran maksimum, misalnya 200 KB, atau pilih ukuran cepat.',
    'Pilih format JPG, JPEG, WebP, atau PNG, lalu unduh foto yang sudah di bawah batas.',
  ],
  'putar-pdf': [
    'Pilih PDF.',
    'Tentukan sudut putar dan halaman yang ingin diputar.',
    'Unduh PDF dengan arah halaman yang sudah diperbaiki.',
  ],
  'watermark-pdf': [
    'Pilih PDF.',
    'Isi teks watermark, lalu atur warna, ukuran, dan kepekatannya.',
    'Unduh PDF yang sudah diberi watermark.',
  ],
  'isi-formulir-pdf': [
    'Pilih PDF yang memiliki kolom formulir.',
    'Isi kolom teks, centang, dan pilihan yang tersedia.',
    'Ratakan isian bila perlu, lalu unduh PDF.',
  ],
  'tanda-tangan-massal': [
    'Pilih beberapa PDF sekaligus.',
    'Atur gambar tanda tangan dan paraf. Simpan posisi dan keterangan sebagai template.',
    'Lihat pratinjau, proses dokumen, lalu unduh salinannya.',
  ],
}

/** Kop halaman alat dibuat pendek supaya tombol pilih berkas langsung terlihat. */
export function ToolIntro({ tool }: { tool: ToolMeta }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-3 sm:pt-7">
      <Link to="/alat" className="-ml-1.5 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-gold hover:underline">
        <ChevronLeft className="size-4.5" aria-hidden /> Semua alat
      </Link>
      <h1 className="mt-1 font-serif text-[2rem] leading-tight tracking-tight sm:text-[2.6rem]">{tool.name}</h1>
      <p className="mt-1.5 text-[1.06rem] leading-relaxed text-ink-soft">{tool.tagline}</p>
    </div>
  )
}

/** Cara pakai, penjelasan, dan alat sejenis. Dirender statis agar terbaca mesin pencari. */
export function ToolFooter({ tool }: { tool: ToolMeta }) {
  const related = TOOLS.filter((item) => item.group === tool.group && item.slug !== tool.slug).slice(0, 4)
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-4">
      <PrivacyLine className="mt-5" />

      <section aria-labelledby="cara-pakai" className="mt-12 border-t border-line pt-8">
        <h2 id="cara-pakai" className="font-serif text-2xl tracking-tight">Cara pakai</h2>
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

      <section aria-labelledby="alat-sejenis" className="mt-10">
        <h2 id="alat-sejenis" className="font-serif text-2xl tracking-tight">Mungkin Anda juga perlu</h2>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {related.map((item) => (
            <li key={item.slug}>
              <Link to={`/alat/${item.slug}`} className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface px-4 py-2.5 font-medium ring-1 ring-line transition hover:ring-gold/60">
                <ToolIcon name={item.icon} className="size-5 shrink-0 text-gold" /> {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
