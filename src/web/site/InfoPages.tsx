import { useEffect, useState, type ReactNode } from 'react'
import { OPEN_PRIVACY_SETTINGS } from '../../site/privacyPreferences'
import { BATCH_TEMPLATE_KEY, clearBrowserCopy, hasBrowserCopy, SIGNATURE_STORAGE_KEY, WORKFLOW_PRESET_KEY } from '../signatureStore'
import { Link } from '../../router'
import { TOOLS } from '../../site/routes'
import { CONTACT_EMAIL, SITE_NAME } from '../../site/site'
import { consentNeeded } from '../../site/consent'

export function Page({ title, lede, children }: { title: string; lede: string; children: ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-3xl px-5 pt-10 pb-4">
      <h1 className="font-serif text-3xl leading-tight tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-ink-soft">{lede}</p>
      <div className="mt-7 space-y-5 text-base leading-relaxed text-ink-soft">{children}</div>
    </article>
  )
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-8 font-serif text-xl tracking-tight text-ink">{children}</h2>
}

export function P({ children }: { children: ReactNode }) {
  return <p>{children}</p>
}

export function UL({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5">{children}</ul>
}

export function AboutPage() {
  return (
    <Page
      title={`Tentang ${SITE_NAME}`}
      lede="Menandatangani surat seharusnya tidak perlu menyerahkan dokumen pribadi ke server orang lain."
    >
      <P>
        {SITE_NAME} adalah kumpulan {TOOLS.length} alat PDF gratis ditambah layar tanda tangan. Anda bisa
        menandatangani, mengisi formulir hasil scan, memfoto dokumen, mengubah PDF ke Word, sampai
        mengunci berkas dengan kata sandi. Semuanya dikerjakan browser di HP atau komputer Anda.
      </P>

      <H2>Kenapa dibuat</H2>
      <P>
        Kontrak, slip gaji, dan formulir pendaftaran berisi data yang tidak ingin Anda sebar. Karena
        itu dokumen di sini diproses di perangkat Anda sendiri, tidak dikirim ke server. Anda juga tidak perlu membuat akun, dan jumlah
        dokumennya tidak dibatasi.
      </P>

      <H2>Cara kerjanya</H2>
      <UL>
        <li>Browser membuka berkas langsung dari perangkat Anda dan membuat salinan baru sebagai hasil.</li>
        <li>Tanda tangan, teks, dan stempel ditambahkan di atas halaman. Isi PDF asli tidak diubah.</li>
        <li>Halaman hasil scan dibaca dengan OCR yang juga berjalan di perangkat.</li>
        <li>Situs bisa dipasang seperti aplikasi. Alat yang sudah pernah dibuka umumnya tetap bisa dipakai tanpa internet.</li>
      </UL>
      <P>
        Di baliknya ada proyek sumber terbuka: pdf.js, pdf-lib, qpdf, Tesseract, dan docx.
      </P>

      <H2>Yang perlu Anda ketahui</H2>
      <P>
        Tanda tangan yang dihasilkan berupa gambar pada salinan PDF. Bila penerima mensyaratkan tanda
        tangan elektronik tersertifikasi, gunakan Penyelenggara Sertifikasi Elektronik (PSrE) Indonesia
        yang diakui.
      </P>

      <H2>Kontak</H2>
      <P>
        Pertanyaan, laporan bug, atau masukan bisa dikirim ke{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-gold hover:underline">
          {CONTACT_EMAIL}
        </a>{' '}
        atau lewat halaman <Link to="/faq" className="font-medium text-gold hover:underline">FAQ</Link>.
      </P>
    </Page>
  )
}

function StoredDataControls() {
  const entries = [
    [SIGNATURE_STORAGE_KEY, 'Hapus gambar tanda tangan tersimpan'],
    [BATCH_TEMPLATE_KEY, 'Hapus template tanda tangan tersimpan'],
    [WORKFLOW_PRESET_KEY, 'Hapus pengaturan Proses PDF Sekaligus yang tersimpan'],
  ] as const
  const [copies, setCopies] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const refresh = () => setCopies(entries.map(([key]) => key).filter(hasBrowserCopy))
  useEffect(refresh, [])
  if (!copies.length && !message) return null
  return <div className="space-y-2 rounded-xl bg-sunken p-3 text-sm">
    {copies.length > 0 && <p>Unduh gambar PNG yang ingin disimpan sebelum menghapus salinan browser. Data sementara dalam tab akan hilang saat tab ditutup atau dimuat ulang.</p>}
    {entries.filter(([key]) => copies.includes(key)).map(([key, label]) => (
      <button key={key} type="button" className="block font-medium text-loss hover:underline" onClick={() => {
        const removed = clearBrowserCopy(key)
        refresh()
        setMessage(removed ? 'Salinan penyimpanan browser sudah dihapus.' : 'Salinan belum bisa dihapus dari browser.')
      }}>{label}</button>
    ))}
    {message && <p role="status">{message}</p>}
  </div>
}

export function PrivacyPage() {
  return (
    <Page
      title="Kebijakan Privasi"
      lede="Dokumen Anda tetap di perangkat. Halaman ini menjelaskan apa yang disimpan browser, apa yang dicatat penyedia hosting, dan pilihan yang Anda punya."
    >
      <p className="text-xs text-muted">Terakhir diperbarui 27 Desember 2026</p>

      <H2>1. Dokumen dan hosting</H2>
      <P>Semua alat membaca dan mengolah berkas di browser Anda. Isi berkas, nama berkas, kata sandi PDF, dan gambar tanda tangan tidak dikirim ke server. Hasilnya tersimpan di folder unduhan perangkat.</P>
      <P>GitHub Pages sebagai penyedia hosting mencatat alamat IP pengunjung untuk keamanan, termasuk saat analitik dan iklan opsional dimatikan. <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" className="text-gold underline">Penjelasan GitHub Pages</a></P>

      <H2>2. Kamera, kata sandi, dan tombol Bagikan</H2>
      <P>Scan Dokumen memakai kamera hanya setelah Anda memberi izin dan selama layar kamera terbuka. Fotonya diolah di perangkat dan tidak dikirim ke server.</P>
      <P>Kata sandi yang Anda ketik untuk mengunci atau membuka PDF tidak disimpan. Bila lupa, kami tidak bisa memulihkannya.</P>
      <P>Tombol Bagikan menyerahkan berkas ke aplikasi yang Anda pilih, misalnya WhatsApp atau email. Setelah itu berlaku kebijakan privasi aplikasi tersebut. Hasil terakhir hanya diingat selama tab terbuka.</P>

      <H2>3. Penyimpanan di browser</H2>
      <P>Gambar tanda tangan, paraf, dan stempel hanya tersedia selama tab terbuka, kecuali Anda memilih “Simpan di browser” saat pilihan itu ditampilkan. Template dan pengaturan yang Anda simpan dapat memuat nama, jabatan, tanggal, atau teks watermark. Pilihan privasi disimpan di perangkat bila browser mengizinkannya.</P>
      <StoredDataControls />

      <H2>4. Analitik dan iklan opsional</H2>
      <P>Jika fitur analitik tersedia dan Anda mengizinkannya, penyedia analitik dapat menerima catatan unduhan, yaitu alat dan halaman yang dipakai, serta data koneksi yang biasa terkirim saat membuka situs. Kode analitik dijalankan terpisah dari halaman, sehingga tidak bisa membaca dokumen Anda. Setelah izin dicabut, situs ini berhenti mengirim catatan baru.</P>
      <P>Jika iklan diaktifkan, Google AdSense dan layanan pengelola izin iklan dapat memproses data seperti alamat IP, jenis perangkat, kode pengenal, dan halaman panduan yang dikunjungi. Iklan hanya dimuat bila Anda mengizinkannya di situs ini dan izin yang diperlukan juga tercatat di layanan pengelola izin tersebut. Bila izin dicabut saat layanan iklan sudah berjalan, halaman panduan dimuat ulang.</P>
      {consentNeeded() && <button type="button" className="font-medium text-gold hover:underline"
        onClick={() => window.dispatchEvent(new Event(OPEN_PRIVACY_SETTINGS))}>Buka pengaturan privasi</button>}

      <H2>5. Kontak dan hak privasi</H2>
      <P>Untuk pertanyaan, akses, koreksi, penghapusan, atau permintaan terkait data yang dikelola situs ini, hubungi <a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline">{CONTACT_EMAIL}</a>. Hindari melampirkan berkas sensitif pada laporan awal.</P>

      <H2>6. Anak-anak</H2>
      <P>
        Situs ini tidak ditujukan untuk anak di bawah 13 tahun dan tidak dengan sengaja mengumpulkan
        data dari mereka.
      </P>

      <H2>7. Perubahan kebijakan</H2>
      <P>
        Kebijakan ini diperbarui bila ada fitur atau penyedia layanan yang mengubah cara data diproses.
        Tanggal pembaruannya dicantumkan di atas.
      </P>
    </Page>
  )
}

export function TermsPage() {
  return (
    <Page
      title="Syarat dan Ketentuan"
      lede="Dengan memakai situs ini, Anda menyetujui ketentuan berikut."
    >
      <p className="text-xs text-muted">Terakhir diperbarui 27 Desember 2026</p>

      <H2>1. Penggunaan layanan</H2>
      <P>
        {SITE_NAME} boleh dipakai untuk keperluan pribadi maupun komersial tanpa biaya. Anda
        hanya boleh memproses dokumen yang berhak Anda gunakan. Pakailah tanda tangan, paraf, dan stempel milik sendiri atau yang sudah diizinkan pemiliknya. Dilarang memakai situs ini untuk menyamar sebagai pihak lain atau memalsukan dokumen.
      </P>
      <P>
        Buka Kunci PDF hanya untuk dokumen yang berhak Anda akses dan yang kata sandinya Anda ketahui.
      </P>

      <H2>2. Status tanda tangan</H2>
      <P>
        Alat tanda tangan menghasilkan salinan PDF berisi gambar tanda tangan. Bila tanda tangan tersertifikasi disyaratkan, gunakan layanan PSrE Indonesia yang diakui. Simpan dokumen asli yang sudah ditandatangani secara digital, karena mengedit salinannya bisa membatalkan tanda tangan tersebut.
      </P>

      <H2>3. Tidak ada jaminan</H2>
      <P>
        Layanan disediakan “sebagaimana adanya”. Kami tidak menjamin bahwa hasil akan diterima oleh
        setiap instansi, bahwa hasil OCR dan konversi selalu tepat, atau bahwa situs selalu tersedia.
        Periksa hasilnya sebelum dikirim, dan simpan kata sandi PDF Anda di tempat aman.
      </P>

      <H2>4. Tanggung jawab dan pelaporan</H2>
      <P>
        Hak pengguna dan tanggung jawab pengelola mengikuti hukum yang berlaku. Laporkan dugaan pelanggaran, penyalahgunaan, atau masalah keamanan melalui alamat kontak yang tercantum di Kebijakan Privasi.
      </P>

      <H2>5. Kekayaan intelektual</H2>
      <P>
        Hak atas dokumen tetap pada pemegang haknya. Pastikan Anda memiliki izin untuk menyalin, mengubah, atau membagikan dokumen. Kode dan desain situs dilindungi hak cipta masing-masing pemegangnya.
      </P>

      <H2>6. Iklan</H2>
      <P>
        Jika diaktifkan, iklan hanya ditampilkan di halaman katalog atau panduan dan diberi label “Iklan”.
      </P>

      <H2>7. Perubahan ketentuan</H2>
      <P>
        Ketentuan ini dapat berubah sewaktu-waktu. Versi terbaru selalu tersedia di halaman ini.
      </P>
    </Page>
  )
}

const FAQ_ITEMS = [
  {
    q: 'Saat saya memilih PDF, apakah berkasnya dikirim ke server?',
    a: 'Tidak. Berkas yang Anda pilih dibuka dan diproses oleh browser di HP atau komputer Anda sendiri. Kami tidak menerima maupun menyimpan salinannya.',
  },
  {
    q: 'Apakah tanda tangan ini sah secara hukum?',
    a: 'Hasilnya berupa gambar tanda tangan pada PDF. Diterima atau tidaknya bergantung pada syarat dokumen dan pihak penerima. Bila tanda tangan elektronik tersertifikasi disyaratkan, gunakan PSrE Indonesia yang diakui.',
  },
  {
    q: 'Apakah saya perlu akun atau membayar?',
    a: 'Tidak. Semua alat gratis, tanpa akun, dan tanpa batas jumlah dokumen.',
  },
  {
    q: 'Bagaimana mengisi formulir hasil scan?',
    a: 'Buka Tulis di PDF. Ketik teks atau pilih centang, lalu ketuk posisinya di halaman. Untuk PDF yang sudah punya kolom isian, Isi Formulir PDF lebih cepat.',
  },
  {
    q: 'Bisakah memaraf semua halaman sekaligus?',
    a: 'Bisa. Di layar tanda tangan, pilih gambar paraf, buka “Paraf semua halaman”, lalu tentukan sudutnya. Untuk banyak berkas, gunakan Tanda Tangan Massal.',
  },
  {
    q: 'PDF saya terkunci kata sandi. Apa bisa dibuka?',
    a: 'Bisa, selama Anda tahu kata sandinya. Layar tanda tangan akan memintanya. Untuk alat lain, buat dulu salinan tanpa kata sandi lewat Buka Kunci PDF. Hasil unduhan tidak lagi terkunci, tetapi bisa dikunci kembali dengan Kunci PDF.',
  },
  {
    q: 'Saya lupa kata sandi PDF. Apa bisa dipulihkan?',
    a: 'Tidak. Situs ini tidak menebak atau membobol kata sandi, dan tidak menyimpan kata sandi yang pernah Anda ketik.',
  },
  {
    q: 'Apakah hasil PDF ke Word sama persis?',
    a: 'Belum tentu. Paragraf, tabel, gambar, dan tautan ikut dibawa, tetapi tata letak yang rumit bisa bergeser. Periksa hasilnya, terutama angka dan tabel dari halaman scan.',
  },
  {
    q: 'Gambar tanda tangan seperti apa yang paling baik?',
    a: 'PNG berlatar transparan paling bersih. Foto tanda tangan di kertas putih juga bisa, karena latarnya dapat dihapus otomatis.',
  },
  {
    q: 'Apakah tautan dan formulir di PDF tetap berfungsi?',
    a: 'Ya, setelah ditandatangani teks, tautan, dan kolom formulir tetap ada. Alat yang mengubah halaman menjadi gambar, seperti Sensor PDF, akan menghilangkannya.',
  },
  {
    q: 'Bagaimana mengirim hasilnya dari HP?',
    a: 'Setelah berkas jadi, tekan “Bagikan” pada panel hasil lalu pilih WhatsApp, email, atau aplikasi lain. Tombol ini muncul bila browser Anda mendukungnya.',
  },
  {
    q: 'Bagaimana memasang UrusPDF seperti aplikasi?',
    a: 'Di Android atau laptop, buka lewat Chrome atau Edge lalu tekan “Pasang”. Di iPhone, tekan tombol Bagikan di browser lalu pilih “Tambah ke Layar Utama”. Setelah terpasang, sebagian besar alat tetap bisa dipakai tanpa internet.',
  },
  {
    q: 'Berapa ukuran dokumen yang didukung?',
    a: 'Tidak ada batas tetap. Berkas dengan ratusan halaman atau puluhan megabita bergantung pada memori perangkat, jadi di HP lama prosesnya bisa lambat.',
  },
  {
    q: 'Apakah tanda tangan saya tersimpan?',
    a: 'Hanya selama tab terbuka. Bila pilihan “Simpan di browser” tersedia, Anda bisa mengaktifkannya. Anda juga bisa mengunduh gambarnya sebagai PNG untuk dipakai lagi.',
  },
  {
    q: 'Apakah situs ini memakai cookie?',
    a: consentNeeded()
      ? 'Iklan dan analitik hanya berjalan bila Anda mengizinkannya, dan pilihannya bisa diubah lewat Pengaturan privasi. Penyedia hosting, GitHub Pages, mencatat alamat IP untuk keamanan.'
      : 'Saat ini tidak ada iklan atau analitik yang aktif. Penyedia hosting, GitHub Pages, mencatat alamat IP untuk keamanan.',
  },
]

export function FaqPage() {
  return (
    <Page
      title="Pertanyaan yang Sering Diajukan"
      lede="Tentang keamanan dokumen, keabsahan tanda tangan, dan hal yang paling sering ditanyakan."
    >
      <dl className="space-y-3">
        {FAQ_ITEMS.map((item) => (
          <div key={item.q} className="rounded-2xl bg-surface p-4 ring-1 ring-line/70">
            <dt className="font-medium text-ink">{item.q}</dt>
            <dd className="mt-1.5 text-sm leading-relaxed text-muted">{item.a}</dd>
          </div>
        ))}
      </dl>
      <P>
        Belum terjawab? Kirim pertanyaan ke{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-gold hover:underline">
          {CONTACT_EMAIL}
        </a>
        .
      </P>
    </Page>
  )
}

export const FAQ_ITEMS_EXPORT = FAQ_ITEMS
