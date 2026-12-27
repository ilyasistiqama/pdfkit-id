import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import { LANG } from './i18n'
import App from './App.tsx'

// 404.html ditulis dalam bahasa Indonesia; samakan dengan alamatnya.
document.documentElement.lang = LANG

const container = document.getElementById('root')!

// Prerender mencatat alamat asal markup. 404.html dan halaman luring disajikan di alamat lain,
// jadi isinya dibuang dan dirender sesuai alamat yang sebenarnya.
const path = window.location.pathname.replace(/index\.html$/, '').replace(/\/*$/, '/')
if (container.firstElementChild && container.dataset.path === path) {
  hydrateRoot(
    container,
    <StrictMode>
      <App />
    </StrictMode>,
  )
} else {
  container.replaceChildren()
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
