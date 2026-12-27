import { useEffect, useState, useSyncExternalStore } from 'react'
import { t } from '../../i18n'
import { advertisingStarted, adsConfigured } from '../../site/ads'
import { analyticsReady, enableAnalytics, stopAnalytics } from '../../site/analytics'
import { noConsent, onConsentChange, OPEN_PRIVACY_SETTINGS, readConsent, writeConsent, type Consent } from '../../site/privacyPreferences'
import { consentNeeded } from '../../site/consent'
import { Link } from '../../router'
import { btnPrimary } from '../ui'

export function ConsentNotice() {
  const consent = useSyncExternalStore(onConsentChange, readConsent, () => null)
  const [mounted, setMounted] = useState(false)
  const [open, setOpen] = useState(false)
  const [choice, setChoice] = useState(noConsent)

  useEffect(() => {
    setMounted(true)
    const show = () => { setChoice(readConsent() ?? noConsent); setOpen(true) }
    window.addEventListener(OPEN_PRIVACY_SETTINGS, show)
    return () => window.removeEventListener(OPEN_PRIVACY_SETTINGS, show)
  }, [])

  useEffect(() => {
    if (consent?.analytics) enableAnalytics()
    else stopAnalytics()
    if (!consent?.ads && advertisingStarted()) window.location.reload()
  }, [consent])

  const decide = (value: Consent) => {
    writeConsent({ analytics: analyticsReady() && value.analytics, ads: adsConfigured() && value.ads })
    setOpen(false)
  }

  if (!mounted || !consentNeeded() || (consent && !open)) return null

  return (
    <section aria-label={t('Pilihan privasi', 'Privacy choices')} className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3">
      <div className="mx-auto max-w-2xl space-y-3 rounded-2xl bg-surface p-4 shadow-xl ring-1 ring-line">
        <h2 className="text-sm font-medium text-ink">{t('Pilihan privasi', 'Privacy choices')}</h2>
        <p className="text-xs text-muted">{t('Analitik dan iklan bersifat opsional. Alat tetap dapat digunakan. ', 'Analytics and ads are optional. The tools work either way. ')}<Link to="/privacy" className="text-gold hover:underline">{t('Kebijakan Privasi', 'Privacy Policy')}</Link></p>
        {analyticsReady() && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={choice.analytics} onChange={(event) => setChoice({ ...choice, analytics: event.target.checked })} />
          {t('Izinkan statistik penggunaan alat', 'Allow tool usage statistics')}
        </label>}
        {adsConfigured() && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={choice.ads} onChange={(event) => setChoice({ ...choice, ads: event.target.checked })} />
          {t('Izinkan layanan iklan di halaman panduan', 'Allow the ad service on guide pages')}
        </label>}
        {consent?.ads && advertisingStarted() && <p className="text-xs text-muted">{t('Halaman panduan dimuat ulang jika izin iklan dicabut.', 'Guide pages reload if you withdraw ad permission.')}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="flex-1 rounded-xl px-3 py-2 text-sm ring-1 ring-line" onClick={() => decide(noConsent)}>{t('Tolak semua', 'Reject all')}</button>
          <button type="button" className={`${btnPrimary} flex-1`} onClick={() => decide(choice)}>{t('Simpan pilihan', 'Save choices')}</button>
          {open && consent && <button type="button" className="px-3 text-sm text-muted" onClick={() => setOpen(false)}>{t('Tutup', 'Close')}</button>}
        </div>
      </div>
    </section>
  )
}
