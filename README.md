# Tanda Tangan PDF

A browser-only PDF toolkit. Sign a document by drawing with mouse or finger, or import an existing
signature image, place it on any page, then download or share a signed copy. There are also 26 tools
for scanning, filling, converting, arranging, compressing, and protecting PDFs. Nothing about the
document is uploaded to a server.

**Live app:** https://ilyasistiqama.github.io/pdfkit-id/

## Features

### Signing

- **Sign by drawing or by uploading.** A pointer pad (mouse, trackpad, touch) with a few ink colors,
  or an image file. Transparent PNGs keep their transparency; scans and photos on white paper get
  their background stripped automatically, and everything is trimmed to its ink.
- **Placement on the real page.** Drag a signature anywhere on any page, resize it from the corner
  handle, or rotate it up to ±40° to match a signature line. Multiple signatures per document and
  guide lines that snap to the page center and margins.
- **Initials on every page.** Stamp the selected image in a corner of all pages; dragging one moves the rest.
- **Free text and marks.** Type anywhere, or tap to place checks, crosses, and dots, including on scanned forms.
- **Stamps.** Text stamps or stamp images, sized in millimetres, with ink opacity.
- **Share from the phone.** Results can go straight to another app through the Web Share API.
- **Caption block.** Optionally merge a name, role, and date under the signature.
- **Export to the original PDF.** The signature is embedded as a PNG on top of the existing page, so
  text, links, and form fields stay intact, and the file metadata is updated.
- **Rotated pages handled correctly.** Pages with `/Rotate` 90, 180, or 270 degrees receive the
  signature in the visually correct orientation and position.
- **Undo, redo, and keyboard control.** Arrow keys nudge, `Shift`+arrow moves faster, `Del` removes,
  `Esc` deselects, `Ctrl`/`Cmd`+`Z` undoes.
- **Comfortable on long documents.** Thumbnail rail, lazy rendering, and canvases released once pages
  leave the viewport.
- **Works offline.** Installable PWA with precached assets; every route has its own prerendered HTML.

### Tools

| Tool | What it does |
| --- | --- |
| Tulis di PDF | Type, check, cross, and dot anywhere on a page, including scanned forms |
| Isi Formulir PDF | Fill AcroForm fields, optionally flattened |
| Stempel PDF | Place text or image stamps with real-world width and opacity |
| Tanda Tangan Massal | Apply signature images, initials, and captions to many PDFs with templates |
| Scan Dokumen | Camera or photos, paper edge detection, perspective correction, clean-up, PDF export |
| Foto ke PDF | Compose photos/scans into a PDF (A4 or image-sized) |
| Foto ke Word | Arrange multiple photos and export one editable DOCX or photo copy |
| PDF Scan Bisa Dicari | Add searchable Indonesian/English OCR text to scanned PDF pages |
| PDF ke Word | Paragraphs, tables, images, links, and OCR for scanned pages as DOCX |
| Ambil Teks PDF | Copy or download all text, with OCR for scanned pages |
| PDF ke JPG | Render pages to JPG/PNG at selectable resolution |
| Gabung PDF | Merge several PDFs into one, order adjustable |
| Pisah PDF | Extract ranges or split into one file per page |
| Susun Halaman PDF | Reorder, rotate, and remove pages with thumbnails |
| Putar PDF | Rotate all/odd/even pages by 90/180/270 |
| Nomor Halaman PDF | Page numbers with position, format, start page, and preview |
| Potong Margin PDF | Crop by dragging or by detected content (sets CropBox, content is hidden, not removed) |
| Proses PDF Sekaligus | Run merge, OCR, rotation, and watermark in one pass, with local presets |
| Kompres PDF | Set a maximum file size and preview the result, with a mode that retains text and links |
| Kompres JPG | Compress photos below a size limit |
| Bandingkan PDF | Review two versions side by side, with synced scrolling and change markers by page |
| Kunci PDF | AES-256 password with print/copy/edit permissions |
| Buka Kunci PDF | Remove a password the user already knows |
| Sensor PDF | Permanently cover selected regions and export a new image-only PDF |
| Watermark PDF | Text watermark with color, size, opacity, diagonal |
| Ratakan PDF | Merge form fields and annotations into the page |

Multi-file results are delivered as a single ZIP (browsers block multiple automatic downloads).

### OCR accuracy

Foto ke Word and PDF Scan Bisa Dicari run Tesseract (LSTM, `best_int` Indonesian/English models)
in the browser. Skewed scans are straightened before recognition and the recognized text is mapped
back onto the original page, so the invisible text layer follows the tilt of the scan and search
highlights land on the printed words. Edge specks and stains are dropped, and the common form label
"tgl" (often misread as "tgi") is restored.

Measured with `npm run test:ocr` on photos degraded like phone shots (character accuracy):

| Scenario | Foto ke Word | PDF scan |
| --- | --- | --- |
| Clean, tilted camera, heavy shadow, dull paper, blur | 100% | 100% |
| Tilted 6°, small serif/sans text, combined heavy damage | 100% | 100% |
| Very low resolution (A4 at ~60 dpi) | 100% | 99.66% |

Photo inputs accept JPEG, PNG, WebP, AVIF, GIF, BMP, HEIC/HEIF, and TIFF when supported by the browser.
Animated photos are treated as still images. Photo tools detect the input format from the file contents.

## SEO and content

The site is a static multi-page build, not a single-page app:

- Every route is prerendered to its own `index.html` at build time (`scripts/prerender.mjs`), so
  crawlers see real content without JavaScript. React hydrates the markup afterwards.
- Per-route `<title>`, description, canonical, Open Graph, Twitter card, and JSON-LD
  (`SoftwareApplication`, `Article`, `FAQPage`).
- `sitemap.xml`, `robots.txt`, `ads.txt`, and `404.html` are generated on build.
- Content pages: Tentang, Kontak (via email), Privasi, Syarat, FAQ, plus articles on PDF workflows and signing.
- Client-side navigation uses the History API with trailing-slash URLs, matching GitHub Pages.

## Monetisation

Ads are built in but disabled until configured:

- `AdSlot` lazy-loads and shows the "Iklan" frame only when AdSense fills the slot. Empty or
  unconfigured placements leave no gap. Ads sit outside the document area and away from download buttons.
- No ad or analytics script loads before the visitor accepts the cookie notice.
- Configure the publisher, slot IDs, and a certified CMP. Ads are restricted to the tool directory and guides.
  `ads.txt` is generated from the publisher ID.

## Tech stack

- [React 19](https://react.dev/) with TypeScript, hand-rolled router (no runtime dependency)
- [Vite](https://vite.dev/), [Tailwind CSS v4](https://tailwindcss.com/)
- [pdf.js](https://mozilla.github.io/pdf.js/) (`pdfjs-dist`) for rendering
- [pdf-lib](https://pdf-lib.js.org/) for editing/exporting
- [qpdf](https://qpdf.readthedocs.io/) (WebAssembly) for encryption and flattening
- [Tesseract.js](https://tesseract.projectnaptha.com/) for OCR, [docx](https://docx.js.org/) for Word export
- [Lucide](https://lucide.dev/), Inter and Fraunces
- `vite-plugin-pwa` for offline support

pdf.js, pdf-lib, and the OCR models are loaded on demand, so content pages stay small.

## Getting started

Requirements: Node.js 20 or later.

```bash
npm install
npm run dev
```

```bash
npm run build     # typecheck + vite build + prerender all routes
npm run preview   # preview the production build (serves per-route HTML)
```

## Environment variables (build time)

All optional; the site works without them.

| Variable | Purpose |
| --- | --- |
| `BASE_PATH` | Sub-path for project pages, e.g. `/ttd-pdf/` |
| `VITE_SITE_URL` | Absolute site URL; enables canonical, OG URLs, and `sitemap.xml` |
| `VITE_ADSENSE_CLIENT` | Public publisher ID; generates `ads.txt` |
| `VITE_ADSENSE_CMP_SCRIPT` | HTTPS script URL for the certified TCF CMP |
| `VITE_SIGNATURE_STORAGE_ORIGIN` | Exact HTTPS origin dedicated to PDFKit for optional browser storage |
| `VITE_ADSENSE_SLOT_CONTENT` / `_SIDEBAR` / `_ANCHOR` | Ad unit ids per placement |
| `VITE_ANALYTICS_SCRIPT` | GA4/Plausible/Umami script URL (loaded only after consent) |
| `VITE_ANALYTICS_DOMAIN` | Measurement id or domain for the analytics provider |

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` builds, runs unit tests, verifies the prerendered output, and
publishes `dist/`. For a project page it derives `BASE_PATH` from the repo name automatically; for a
custom domain set the repository variables `BASE_PATH=/` and `VITE_SITE_URL=https://your-domain`.
The workflow defaults `VITE_SITE_URL` to `https://ilyasistiqama.github.io/pdfkit-id`, so canonical
URLs and the sitemap are generated without configuring repository variables.
Also enable **Settings → Pages → Source: GitHub Actions**.

## Tests

```bash
npm test                            # unit tests
npm run test:dev                     # dev routes and Vite bootstrap modules
npm run build && npm run test:e2e        # signing flow in headless Chrome
npm run build && node scripts/e2e-tools.mjs   # every PDF tool in headless Chrome
npm run build && npm run test:fitur      # marks, stamps, lock, Word/text export, and scanning
npm run test:ocr                     # OCR accuracy on degraded photos (fails below 99%)
```

`test:ocr` renders an Indonesian letter in Chrome, damages it (tilt, shadow, noise, blur, JPEG,
low resolution), and reads it with the same pipeline as the tools. Options: `OCR_ONLY=buram,miring-6`
runs selected scenarios, `OCR_VERBOSE=1` prints misread text, `OCR_MIN=0.995` changes the threshold.

The e2e scripts start `vite preview`, drive Chrome over the DevTools Protocol, and verify outputs
with `pdfinfo`/`pdftoppm`/`pdftotext`/`unzip` when installed.

## How placement works

A signature is stored as a fraction of the visible page width and height (`x`, `y`, `w` in `0..1`),
a tilt in degrees, and the image aspect ratio. Fractions keep the position stable across zoom levels
and let the same data drive both the on-screen overlay and the PDF export.

On export, the fraction is converted to PDF points using the page's visible size (swapped for 90/270
degree rotation), then back into the page's unrotated coordinate space. See `src/core/geometry.ts`.

## Privacy

Everything happens in the browser. Signatures live in tab memory unless the visitor opts in to browser
storage on a dedicated origin. PDFs, passwords, and camera images are never sent to a server. Ads and
analytics are the only third-party scripts, and they load only after cookie consent.

## Limitations

- This produces an **electronic signature image**, not a certified digital signature.
- Password-protected PDFs open through a password prompt; the signed copy is unlocked and can be
  locked again with Kunci PDF.
- The raster compression mode turns pages into images, so text stops being selectable.
- PDF ke Word rebuilds the layout from positions; complex designs need manual clean-up.
- Export adds an image layer; it does not remove or alter existing content.

## Project layout

```
src/
  App.tsx           router + page shell (prerendered per route)
  router.tsx        History API router, Link, usePath
  prerender.tsx     SSR entry used by scripts/prerender.mjs
  site/
    routes.ts       single source of truth: routes, tools, articles, metadata
    site.ts       site identity, base path, canonical helpers
    head.ts, useSeo.ts   per-route meta tags and JSON-LD
    consent.ts, analytics.ts, ads.ts
  core/
    geometry.ts     coordinate mapping (fractions → PDF points, rotation, tilt, snapping)
    image.ts        canvas trimming, background removal, caption composition
    exportPdf.ts    stamps signatures into the PDF
    pdfOps.ts       merge, split, rotate, watermark, images→PDF, forms
    raster.ts       PDF page → image, re-assemble compressed PDF
    photoOcr.ts     Tesseract worker, deskew, scan line reading
    photoLayout.ts  OCR rows → lines, columns, tabs, text fixes
    photoDocx.ts    Word (.docx) export for Foto ke Word
    searchablePdf.ts  invisible OCR text layer for scanned PDFs
    qpdf.ts, pdfLock.ts, flattenPdf.ts   encryption and flattening through qpdf WASM
    pdfText.ts, pdfWordLayout.ts, pdfDocx.ts   text extraction, layout analysis, DOCX export
    docScan.ts, scanPage.ts   paper detection, perspective correction, clean-up
    zip.ts          dependency-free ZIP writer for multi-file downloads
    download.ts     download helpers
  web/
    components/     signing workspace, viewer, signature pad/upload, dialogs
    site/           header, footer, ad slot, consent notice, content pages
    tools/          one component per PDF tool
    sign/           the signing workspace screen
scripts/
  prerender.mjs     writes per-route HTML, sitemap, robots, 404, ads.txt
  e2e.mjs           signing flow e2e
  e2e-tools.mjs     every tool e2e
  e2e-fitur.mjs     text, stamps, lock, share, Word/text, and scan e2e
  ocr-bench.mjs     OCR accuracy benchmark on degraded photos
docs/
  rencana-monetisasi-iklan.md   monetisation plan
  catatan-kerja-lanjutan.md     what is done vs. what waits for a VPS/domain
```
