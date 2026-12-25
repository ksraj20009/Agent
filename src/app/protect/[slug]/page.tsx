import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { PROTECT_PAGES } from "@/lib/protect-pages";

export function generateStaticParams() {
  return Object.keys(PROTECT_PAGES).map((slug) => ({ slug }));
}

export default async function ProtectSlugPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const page = PROTECT_PAGES[slug];
  if (!page) notFound();

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-4xl w-full safe-x py-12 space-y-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/12 px-3 py-1 text-[11px] font-mono font-bold text-brand uppercase">
          <ShieldCheck className="w-3.5 h-3.5" /> Protect {page.name}
        </span>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-ink">{page.headline}</h1>
        <p className="text-base text-ink-muted">{page.summary}</p>
        <pre className="terminal-box rounded-2xl p-5 text-xs font-mono text-emerald-300 overflow-x-auto">
          <code>{page.snippet}</code>
        </pre>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PROTECT_PAGES).map(([k, v]) => (
            <Link key={k} href={`/protect/${k}`} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${k === slug ? "btn-orange border-brand" : "border-line bg-surface text-ink-muted hover:text-ink"}`}>
              {v.name}
            </Link>
          ))}
        </div>
        <Link href="/login?mode=signup" className="inline-flex items-center gap-2 rounded-2xl btn-orange px-6 py-3 text-sm font-bold">
          Protect {page.name} Free <ArrowRight className="w-4 h-4" />
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
