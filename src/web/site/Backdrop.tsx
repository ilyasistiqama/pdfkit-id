/** Latar garis ukir di belakang isi halaman. Hanya hiasan. */
export function Backdrop({ home }: { home?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[60rem] overflow-hidden mask-b-from-60%">
      <div className={home
        ? 'guilloche absolute -top-20 left-1/2 size-[54rem] opacity-30 max-lg:top-[21rem] max-lg:size-[38rem] max-lg:-translate-x-1/2 max-lg:opacity-25 dark:opacity-25'
        : 'guilloche absolute -top-[26rem] left-[55%] size-[46rem] opacity-25 sm:-top-80 sm:left-[70%] dark:opacity-20'} />
      {home && <div className="guilloche absolute top-[22rem] -left-80 size-[36rem] opacity-20 max-lg:hidden dark:opacity-15" />}
    </div>
  )
}
