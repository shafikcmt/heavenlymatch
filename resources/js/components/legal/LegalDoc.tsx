import { Head } from '@inertiajs/react'
import MarketingLayout from '@/layouts/MarketingLayout'

export interface LegalSection { h: string; p?: string[]; ul?: string[] }

export default function LegalDoc({ title, updated, intro, sections, children }: {
  title: string; updated: string; intro?: string; sections: LegalSection[]; children?: React.ReactNode
}) {
  return (
    <MarketingLayout>
      <Head title={title} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-14">
        <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{updated}</p>
        {intro && <p className="mt-5 text-[15px] leading-relaxed text-slate-700">{intro}</p>}
        <div className="mt-6 space-y-7">
          {sections.map(s => (
            <section key={s.h}>
              <h2 className="mb-2 text-lg font-bold text-slate-900">{s.h}</h2>
              {s.p?.map(x => <p key={x} className="mb-2 text-[15px] leading-relaxed text-slate-700">{x}</p>)}
              {s.ul && <ul className="ml-5 list-disc space-y-1.5 text-[15px] leading-relaxed text-slate-700">{s.ul.map(x => <li key={x}>{x}</li>)}</ul>}
            </section>
          ))}
        </div>
        {children}
      </main>
    </MarketingLayout>
  )
}
