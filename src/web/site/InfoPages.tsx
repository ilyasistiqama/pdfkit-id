import { useEffect, useState, type ReactNode } from 'react'
import { t } from '../../i18n'
import { OPEN_PRIVACY_SETTINGS } from '../../site/privacyPreferences'
import { BATCH_TEMPLATE_KEY, clearBrowserCopy, hasBrowserCopy, SIGNATURE_STORAGE_KEY, WORKFLOW_PRESET_KEY } from '../signatureStore'
import { Link } from '../../router'
import { TOOLS } from '../../site/routes'
import { BASE_PATH, CONTACT_EMAIL, SITE_NAME } from '../../site/site'
import { consentNeeded } from '../../site/consent'

/** GitHub Pages menyajikan situs di bawah nama repo; alamat sendiri berarti server sendiri di belakang Cloudflare. */
const ON_GITHUB = BASE_PATH !== ''
const HOSTING_COOKIES = ON_GITHUB
  ? t('Penyedia hosting, GitHub Pages, mencatat alamat IP untuk keamanan.', 'Our hosting provider, GitHub Pages, records IP addresses for security.')
  : t('Cloudflare, yang melindungi situs ini, dapat memasang cookie keamanan untuk menyaring robot.', 'Cloudflare, which protects this site, may set a security cookie to filter out bots.')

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
      title={t(`Tentang ${SITE_NAME}`, `About ${SITE_NAME}`)}
      lede={t('Menandatangani surat seharusnya tidak perlu menyerahkan dokumen pribadi ke server orang lain.', "Signing a letter should not mean handing a private document to someone else's server.")}
    >
      <P>
        {SITE_NAME}{t(' adalah kumpulan ', ' is a set of ')}{TOOLS.length}{t(' alat PDF gratis ditambah layar tanda tangan. Anda bisa menandatangani, mengisi formulir hasil scan, memfoto dokumen, mengubah PDF ke Word, sampai mengunci berkas dengan kata sandi. Semuanya dikerjakan browser di HP atau komputer Anda.', ' free PDF tools plus a signing screen. You can sign, fill in scanned forms, photograph documents, turn PDFs into Word, and lock files with a password. Your browser does all of it on your own phone or computer.')}
      </P>

      <H2>{t('Kenapa dibuat', 'Why it exists')}</H2>
      <P>
        {t('Kontrak, slip gaji, dan formulir pendaftaran berisi data yang tidak ingin Anda sebar. Karena itu dokumen di sini diproses di perangkat Anda sendiri, tidak dikirim ke server. Anda juga tidak perlu membuat akun, dan jumlah dokumennya tidak dibatasi.', 'Contracts, payslips, and application forms contain details you do not want to spread around. That is why documents here are processed on your own device and not sent to a server. You do not need an account, and there is no limit on how many documents you use.')}
      </P>

      <H2>{t('Cara kerjanya', 'How it works')}</H2>
      <UL>
        <li>{t('Browser membuka berkas langsung dari perangkat Anda dan membuat salinan baru sebagai hasil.', 'The browser opens files straight from your device and creates a new copy as the result.')}</li>
        <li>{t('Tanda tangan, teks, dan stempel ditambahkan di atas halaman. Isi PDF asli tidak diubah.', 'Signatures, text, and stamps are added on top of the page. The content of the original PDF does not change.')}</li>
        <li>{t('Halaman hasil scan dibaca dengan OCR yang juga berjalan di perangkat.', 'Scanned pages are read with OCR that also runs on your device.')}</li>
        <li>{t('Situs bisa dipasang seperti aplikasi. Alat yang sudah pernah dibuka umumnya tetap bisa dipakai tanpa internet.', 'You can install the site like an app. Tools you have opened before usually keep working without internet.')}</li>
      </UL>
      <P>
        {t('Di baliknya ada proyek sumber terbuka: pdf.js, pdf-lib, qpdf, Tesseract, dan docx.', 'It is built on open source projects: pdf.js, pdf-lib, qpdf, Tesseract, and docx.')}
      </P>

      <H2>{t('Yang perlu Anda ketahui', 'Good to know')}</H2>
      <P>
        {t('Tanda tangan yang dihasilkan berupa gambar pada salinan PDF. Bila penerima mensyaratkan tanda tangan elektronik tersertifikasi, gunakan Penyelenggara Sertifikasi Elektronik (PSrE) Indonesia yang diakui.', 'The signatures you make are images on a copy of the PDF. If the recipient requires a certified electronic signature, use a recognized Indonesian Electronic Certification Provider (PSrE).')}
      </P>

      <H2>{t('Kontak', 'Contact')}</H2>
      <P>
        {t('Pertanyaan, laporan bug, atau masukan bisa dikirim ke', 'Send questions, bug reports, or feedback to')}{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-gold hover:underline">
          {CONTACT_EMAIL}
        </a>{' '}
        {t('atau lewat halaman ', 'or see the ')}<Link to="/faq" className="font-medium text-gold hover:underline">FAQ</Link>.
      </P>
    </Page>
  )
}

function StoredDataControls() {
  const entries = [
    [SIGNATURE_STORAGE_KEY, t('Hapus gambar tanda tangan tersimpan', 'Delete saved signature images')],
    [BATCH_TEMPLATE_KEY, t('Hapus template tanda tangan tersimpan', 'Delete saved signing templates')],
    [WORKFLOW_PRESET_KEY, t('Hapus pengaturan Proses PDF Sekaligus yang tersimpan', 'Delete saved PDF Workflow settings')],
  ] as const
  const [copies, setCopies] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const refresh = () => setCopies(entries.map(([key]) => key).filter(hasBrowserCopy))
  useEffect(refresh, [])
  if (!copies.length && !message) return null
  return <div className="space-y-2 rounded-xl bg-sunken p-3 text-sm">
    {copies.length > 0 && <p>{t('Unduh gambar PNG yang ingin disimpan sebelum menghapus salinan browser. Data sementara dalam tab akan hilang saat tab ditutup atau dimuat ulang.', 'Download any PNG images you want to keep before deleting the browser copy. Temporary data in a tab is lost when you close or reload it.')}</p>}
    {entries.filter(([key]) => copies.includes(key)).map(([key, label]) => (
      <button key={key} type="button" className="block font-medium text-loss hover:underline" onClick={() => {
        const removed = clearBrowserCopy(key)
        refresh()
        setMessage(removed ? t('Salinan penyimpanan browser sudah dihapus.', 'The copy saved in your browser has been deleted.') : t('Salinan belum bisa dihapus dari browser.', 'The copy could not be deleted from your browser.'))
      }}>{label}</button>
    ))}
    {message && <p role="status">{message}</p>}
  </div>
}

export function PrivacyPage() {
  return (
    <Page
      title={t('Kebijakan Privasi', 'Privacy Policy')}
      lede={t('Dokumen Anda tetap di perangkat. Halaman ini menjelaskan apa yang disimpan browser, apa yang dicatat penyedia hosting, dan pilihan yang Anda punya.', 'Your documents stay on your device. This page explains what your browser saves, what the hosting provider records, and the choices you have.')}
    >
      <p className="text-xs text-muted">{t('Terakhir diperbarui 27 Desember 2026', 'Last updated 27 December 2026')}</p>

      <H2>{t('1. Dokumen dan hosting', '1. Documents and hosting')}</H2>
      <P>{t('Semua alat membaca dan mengolah berkas di browser Anda. Isi berkas, nama berkas, kata sandi PDF, dan gambar tanda tangan tidak dikirim ke server. Hasilnya tersimpan di folder unduhan perangkat.', "Every tool reads and processes files in your browser. File contents, file names, PDF passwords, and signature images are not sent to a server. Results are saved in your device's downloads folder.")}</P>
      {ON_GITHUB
        ? <P>{t('GitHub Pages sebagai penyedia hosting mencatat alamat IP pengunjung untuk keamanan, termasuk saat analitik dan iklan opsional dimatikan. ', "GitHub Pages, our hosting provider, records visitors' IP addresses for security, even when optional analytics and ads are off. ")}<a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection" className="text-gold underline">{t('Penjelasan GitHub Pages', 'GitHub Pages explanation')}</a></P>
        : <P>{t('Server kami mencatat alamat IP, waktu kunjungan, dan halaman yang dibuka untuk keamanan. Kunjungan melewati Cloudflare, yang juga memproses alamat IP dan dapat memasang cookie keamanan untuk menyaring robot. ', 'Our server records IP addresses, visit times, and the pages opened, for security. Visits pass through Cloudflare, which also processes IP addresses and may set a security cookie to filter out bots. ')}<a href="https://www.cloudflare.com/privacypolicy/" className="text-gold underline">{t('Kebijakan privasi Cloudflare', 'Cloudflare privacy policy')}</a></P>}

      <H2>{t('2. Kamera, kata sandi, dan tombol Bagikan', '2. Camera, passwords, and the Share button')}</H2>
      <P>{t('Scan Dokumen memakai kamera hanya setelah Anda memberi izin dan selama layar kamera terbuka. Fotonya diolah di perangkat dan tidak dikirim ke server.', 'Scan Document uses the camera only after you allow it and while the camera screen is open. Photos are processed on your device and not sent to a server.')}</P>
      <P>{t('Kata sandi yang Anda ketik untuk mengunci atau membuka PDF tidak disimpan. Bila lupa, kami tidak bisa memulihkannya.', 'Passwords you type to lock or unlock a PDF are not saved. If you forget one, we cannot recover it.')}</P>
      <P>{t('Tombol Bagikan menyerahkan berkas ke aplikasi yang Anda pilih, misalnya WhatsApp atau email. Setelah itu berlaku kebijakan privasi aplikasi tersebut. Hasil terakhir hanya diingat selama tab terbuka.', "The Share button hands the file to the app you choose, such as WhatsApp or email. From then on, that app's privacy policy applies. The latest result is only remembered while the tab is open.")}</P>

      <H2>{t('3. Penyimpanan di browser', '3. Storage in your browser')}</H2>
      <P>{t('Gambar tanda tangan, paraf, dan stempel hanya tersedia selama tab terbuka, kecuali Anda memilih “Simpan di browser” saat pilihan itu ditampilkan. Template dan pengaturan yang Anda simpan dapat memuat nama, jabatan, tanggal, atau teks watermark. Pilihan privasi disimpan di perangkat bila browser mengizinkannya.', 'Signature, initials, and stamp images are only available while the tab is open, unless you choose “Save in browser” when that option is shown. Templates and settings you save may include names, job titles, dates, or watermark text. Your privacy choices are stored on your device if your browser allows it.')}</P>
      <StoredDataControls />

      <H2>{t('4. Analitik dan iklan opsional', '4. Optional analytics and ads')}</H2>
      <P>{t('Jika fitur analitik tersedia dan Anda mengizinkannya, penyedia analitik dapat menerima catatan unduhan, yaitu alat dan halaman yang dipakai, serta data koneksi yang biasa terkirim saat membuka situs. Kode analitik dijalankan terpisah dari halaman, sehingga tidak bisa membaca dokumen Anda. Setelah izin dicabut, situs ini berhenti mengirim catatan baru.', 'If analytics are available and you allow them, the analytics provider may receive download records, meaning the tool and page used, plus the connection data normally sent when you open a website. The analytics code runs separately from the page, so it cannot read your documents. After you withdraw permission, this site stops sending new records.')}</P>
      <P>{t('Jika iklan diaktifkan, Google AdSense dan layanan pengelola izin iklan dapat memproses data seperti alamat IP, jenis perangkat, kode pengenal, dan halaman panduan yang dikunjungi. Iklan hanya dimuat bila Anda mengizinkannya di situs ini dan izin yang diperlukan juga tercatat di layanan pengelola izin tersebut. Bila izin dicabut saat layanan iklan sudah berjalan, halaman panduan dimuat ulang.', 'If ads are enabled, Google AdSense and an ad consent service may process data such as IP address, device type, identifiers, and the guide pages you visit. Ads only load if you allow them on this site and the required consent is also recorded by the consent service. If you withdraw permission while the ad service is running, the guide page reloads.')}</P>
      {consentNeeded() && <button type="button" className="font-medium text-gold hover:underline"
        onClick={() => window.dispatchEvent(new Event(OPEN_PRIVACY_SETTINGS))}>{t('Buka pengaturan privasi', 'Open privacy settings')}</button>}

      <H2>{t('5. Kontak dan hak privasi', '5. Contact and privacy rights')}</H2>
      <P>{t('Untuk pertanyaan, akses, koreksi, penghapusan, atau permintaan terkait data yang dikelola situs ini, hubungi ', 'For questions, access, correction, deletion, or other requests about data managed by this site, contact ')}<a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline">{CONTACT_EMAIL}</a>{t('. Hindari melampirkan berkas sensitif pada laporan awal.', '. Please do not attach sensitive files to your first message.')}</P>

      <H2>{t('6. Anak-anak', '6. Children')}</H2>
      <P>
        {t('Situs ini tidak ditujukan untuk anak di bawah 13 tahun dan tidak dengan sengaja mengumpulkan data dari mereka.', 'This site is not intended for children under 13 and does not knowingly collect data from them.')}
      </P>

      <H2>{t('7. Perubahan kebijakan', '7. Changes to this policy')}</H2>
      <P>
        {t('Kebijakan ini diperbarui bila ada fitur atau penyedia layanan yang mengubah cara data diproses. Tanggal pembaruannya dicantumkan di atas.', 'This policy is updated when a feature or service provider changes how data is processed. The date of the update is shown above.')}
      </P>
    </Page>
  )
}

export function TermsPage() {
  return (
    <Page
      title={t('Syarat dan Ketentuan', 'Terms of Use')}
      lede={t('Dengan memakai situs ini, Anda menyetujui ketentuan berikut.', 'By using this site, you agree to the following terms.')}
    >
      <p className="text-xs text-muted">{t('Terakhir diperbarui 27 Desember 2026', 'Last updated 27 December 2026')}</p>

      <H2>{t('1. Penggunaan layanan', '1. Using the service')}</H2>
      <P>
        {SITE_NAME}{t(' boleh dipakai untuk keperluan pribadi maupun komersial tanpa biaya. Anda hanya boleh memproses dokumen yang berhak Anda gunakan. Pakailah tanda tangan, paraf, dan stempel milik sendiri atau yang sudah diizinkan pemiliknya. Dilarang memakai situs ini untuk menyamar sebagai pihak lain atau memalsukan dokumen.', ' may be used for personal and commercial purposes at no cost. You may only process documents you are entitled to use. Use your own signature, initials, and stamps, or ones their owner has allowed you to use. Using this site to impersonate someone or forge documents is prohibited.')}
      </P>
      <P>
        {t('Buka Kunci PDF hanya untuk dokumen yang berhak Anda akses dan yang kata sandinya Anda ketahui.', 'Unlock PDF is only for documents you are entitled to access and whose password you know.')}
      </P>

      <H2>{t('2. Status tanda tangan', '2. Status of signatures')}</H2>
      <P>
        {t('Alat tanda tangan menghasilkan salinan PDF berisi gambar tanda tangan. Bila tanda tangan tersertifikasi disyaratkan, gunakan layanan PSrE Indonesia yang diakui. Simpan dokumen asli yang sudah ditandatangani secara digital, karena mengedit salinannya bisa membatalkan tanda tangan tersebut.', 'The signing tool creates a copy of the PDF containing a signature image. If a certified signature is required, use a recognized Indonesian PSrE service. Keep the original of any digitally signed document, because editing a copy can invalidate its signature.')}
      </P>

      <H2>{t('3. Tidak ada jaminan', '3. No warranty')}</H2>
      <P>
        {t('Layanan disediakan “sebagaimana adanya”. Kami tidak menjamin bahwa hasil akan diterima oleh setiap instansi, bahwa hasil OCR dan konversi selalu tepat, atau bahwa situs selalu tersedia. Periksa hasilnya sebelum dikirim, dan simpan kata sandi PDF Anda di tempat aman.', 'The service is provided “as is”. We do not guarantee that every institution will accept the results, that OCR and conversions are always accurate, or that the site is always available. Check results before you send them, and keep your PDF passwords somewhere safe.')}
      </P>

      <H2>{t('4. Tanggung jawab dan pelaporan', '4. Responsibility and reporting')}</H2>
      <P>
        {t('Hak pengguna dan tanggung jawab pengelola mengikuti hukum yang berlaku. Laporkan dugaan pelanggaran, penyalahgunaan, atau masalah keamanan melalui alamat kontak yang tercantum di Kebijakan Privasi.', "User rights and the operator's responsibilities follow applicable law. Report suspected violations, misuse, or security problems to the contact address in the Privacy Policy.")}
      </P>

      <H2>{t('5. Kekayaan intelektual', '5. Intellectual property')}</H2>
      <P>
        {t('Hak atas dokumen tetap pada pemegang haknya. Pastikan Anda memiliki izin untuk menyalin, mengubah, atau membagikan dokumen. Kode dan desain situs dilindungi hak cipta masing-masing pemegangnya.', "Rights in documents stay with their owners. Make sure you have permission to copy, change, or share a document. The site's code and design are protected by the copyrights of their respective owners.")}
      </P>

      <H2>{t('6. Iklan', '6. Ads')}</H2>
      <P>
        {t('Jika diaktifkan, iklan hanya ditampilkan di halaman katalog atau panduan dan diberi label “Iklan”.', 'If enabled, ads only appear on the tool list or guide pages and are labeled “Advertisement”.')}
      </P>

      <H2>{t('7. Perubahan ketentuan', '7. Changes to these terms')}</H2>
      <P>
        {t('Ketentuan ini dapat berubah sewaktu-waktu. Versi terbaru selalu tersedia di halaman ini.', 'These terms may change at any time. The latest version is always available on this page.')}
      </P>
    </Page>
  )
}

const FAQ_ITEMS = [
  {
    q: t('Saat saya memilih PDF, apakah berkasnya dikirim ke server?', 'When I choose a PDF, is the file sent to a server?'),
    a: t('Tidak. Berkas yang Anda pilih dibuka dan diproses oleh browser di HP atau komputer Anda sendiri. Kami tidak menerima maupun menyimpan salinannya.', 'No. The file you choose is opened and processed by the browser on your own phone or computer. We do not receive or keep a copy.'),
  },
  {
    q: t('Apakah tanda tangan ini sah secara hukum?', 'Is this signature legally valid?'),
    a: t('Hasilnya berupa gambar tanda tangan pada PDF. Diterima atau tidaknya bergantung pada syarat dokumen dan pihak penerima. Bila tanda tangan elektronik tersertifikasi disyaratkan, gunakan PSrE Indonesia yang diakui.', "The result is a signature image on a PDF. Whether it is accepted depends on the document's requirements and the recipient. If a certified electronic signature is required in Indonesia, use a recognized PSrE."),
  },
  {
    q: t('Apakah saya perlu akun atau membayar?', 'Do I need an account or have to pay?'),
    a: t('Tidak. Semua alat gratis, tanpa akun, dan tanpa batas jumlah dokumen.', 'No. Every tool is free, needs no account, and has no limit on the number of documents.'),
  },
  {
    q: t('Bagaimana mengisi formulir hasil scan?', 'How do I fill in a scanned form?'),
    a: t('Buka Tulis di PDF. Ketik teks atau pilih centang, lalu ketuk posisinya di halaman. Untuk PDF yang sudah punya kolom isian, Isi Formulir PDF lebih cepat.', 'Open Write on PDF. Type text or choose a check, then tap where it goes on the page. If the PDF already has form fields, Fill PDF Form is faster.'),
  },
  {
    q: t('Bisakah memaraf semua halaman sekaligus?', 'Can I initial every page at once?'),
    a: t('Bisa. Di layar tanda tangan, pilih gambar paraf, buka “Paraf semua halaman”, lalu tentukan sudutnya. Untuk banyak berkas, gunakan Tanda Tangan Massal.', 'Yes. On the signing screen, choose your initials image, open “Initial every page”, then pick a corner. For many files, use Batch Sign.'),
  },
  {
    q: t('PDF saya terkunci kata sandi. Apa bisa dibuka?', 'My PDF is locked with a password. Can I open it?'),
    a: t('Bisa, selama Anda tahu kata sandinya. Layar tanda tangan akan memintanya. Untuk alat lain, buat dulu salinan tanpa kata sandi lewat Buka Kunci PDF. Hasil unduhan tidak lagi terkunci, tetapi bisa dikunci kembali dengan Kunci PDF.', 'Yes, as long as you know the password. The signing screen asks for it. For other tools, first make a copy without the password in Unlock PDF. The downloaded result is no longer locked, but you can lock it again with Lock PDF.'),
  },
  {
    q: t('Saya lupa kata sandi PDF. Apa bisa dipulihkan?', 'I forgot my PDF password. Can it be recovered?'),
    a: t('Tidak. Situs ini tidak menebak atau membobol kata sandi, dan tidak menyimpan kata sandi yang pernah Anda ketik.', 'No. This site does not guess or crack passwords, and it does not save passwords you have typed.'),
  },
  {
    q: t('Apakah hasil PDF ke Word sama persis?', 'Is the PDF to Word result exactly the same?'),
    a: t('Belum tentu. Paragraf, tabel, gambar, dan tautan ikut dibawa, tetapi tata letak yang rumit bisa bergeser. Periksa hasilnya, terutama angka dan tabel dari halaman scan.', 'Not always. Paragraphs, tables, images, and links are carried over, but complex layouts can shift. Check the result, especially numbers and tables from scanned pages.'),
  },
  {
    q: t('Gambar tanda tangan seperti apa yang paling baik?', 'What kind of signature image works best?'),
    a: t('PNG berlatar transparan paling bersih. Foto tanda tangan di kertas putih juga bisa, karena latarnya dapat dihapus otomatis.', 'A PNG with a transparent background is cleanest. A photo of your signature on white paper also works, because the background can be removed automatically.'),
  },
  {
    q: t('Apakah tautan dan formulir di PDF tetap berfungsi?', 'Do links and forms in the PDF still work?'),
    a: t('Ya, setelah ditandatangani teks, tautan, dan kolom formulir tetap ada. Alat yang mengubah halaman menjadi gambar, seperti Sensor PDF, akan menghilangkannya.', 'Yes, text, links, and form fields stay after signing. Tools that turn pages into images, such as Redact PDF, remove them.'),
  },
  {
    q: t('Bagaimana mengirim hasilnya dari HP?', 'How do I send the result from my phone?'),
    a: t('Setelah berkas jadi, tekan “Bagikan” pada panel hasil lalu pilih WhatsApp, email, atau aplikasi lain. Tombol ini muncul bila browser Anda mendukungnya.', 'When the file is ready, tap “Share” in the result panel and choose WhatsApp, email, or another app. The button appears if your browser supports it.'),
  },
  {
    q: t('Bagaimana memasang UrusPDF seperti aplikasi?', 'How do I install UrusPDF like an app?'),
    a: t('Di Android atau laptop, buka lewat Chrome atau Edge lalu tekan “Pasang”. Di iPhone, tekan tombol Bagikan di browser lalu pilih “Tambah ke Layar Utama”. Setelah terpasang, sebagian besar alat tetap bisa dipakai tanpa internet.', 'On Android or a laptop, open it in Chrome or Edge and tap “Install”. On iPhone, tap the Share button in your browser and choose “Add to Home Screen”. Once installed, most tools keep working without internet.'),
  },
  {
    q: t('Berapa ukuran dokumen yang didukung?', 'How big can my documents be?'),
    a: t('Tidak ada batas tetap. Berkas dengan ratusan halaman atau puluhan megabita bergantung pada memori perangkat, jadi di HP lama prosesnya bisa lambat.', "There is no fixed limit. Files with hundreds of pages or tens of megabytes depend on your device's memory, so they can be slow on older phones."),
  },
  {
    q: t('Apakah tanda tangan saya tersimpan?', 'Is my signature saved?'),
    a: t('Hanya selama tab terbuka. Bila pilihan “Simpan di browser” tersedia, Anda bisa mengaktifkannya. Anda juga bisa mengunduh gambarnya sebagai PNG untuk dipakai lagi.', 'Only while the tab is open. If the “Save in browser” option is available, you can turn it on. You can also download the image as a PNG to use again.'),
  },
  {
    q: t('Apakah situs ini memakai cookie?', 'Does this site use cookies?'),
    a: consentNeeded()
      ? t('Iklan dan analitik hanya berjalan bila Anda mengizinkannya, dan pilihannya bisa diubah lewat Pengaturan privasi. ', 'Ads and analytics only run if you allow them, and you can change your choice in Privacy settings. ') + HOSTING_COOKIES
      : t('Saat ini tidak ada iklan atau analitik yang aktif. ', 'No ads or analytics are active right now. ') + HOSTING_COOKIES,
  },
]

export function FaqPage() {
  return (
    <Page
      title={t('Pertanyaan yang Sering Diajukan', 'Frequently Asked Questions')}
      lede={t('Tentang keamanan dokumen, keabsahan tanda tangan, dan hal yang paling sering ditanyakan.', 'About document safety, whether signatures are valid, and the things people ask most.')}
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
        {t('Belum terjawab? Kirim pertanyaan ke', 'Still have a question? Write to')}{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-gold hover:underline">
          {CONTACT_EMAIL}
        </a>
        .
      </P>
    </Page>
  )
}

export const FAQ_ITEMS_EXPORT = FAQ_ITEMS
