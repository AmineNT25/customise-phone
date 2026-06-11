import Link from 'next/link';
import HeroSceneLoader from '@/components/HeroSceneLoader';

const STEPS: [string, string, string][] = [
  ['01', 'Pick your model', 'iPhone 16, Galaxy S25 or Pixel 9 — accurate back-glass geometry, camera modules included.'],
  ['02', 'Design it', 'Colors, gradients, patterns, Google Fonts, your own type files and artwork.'],
  ['03', 'Preview in 3D', 'Spin the phone, zoom in, check every corner and curve before you commit.'],
  ['04', 'Get the print guide', 'A hi-res, print-ready export you can take to any local print shop.'],
];

const SMALL_FEATURES: [string, string][] = [
  ['Google Fonts & custom fonts', 'Pick from the most popular families or upload your own .ttf, .otf or .woff.'],
  ['Image upload', 'Drop in a photo or artwork, then scale, position and rotate it on the glass.'],
  ['Scan your own phone', 'Match the design to your exact device before you print.'],
  ['Hi-res export', '1200×2400 PNG export with every layer exactly as previewed.'],
];

export default function LandingPage() {
  return (
    <main>
      {/* ── HERO ── */}
      <section className="relative flex min-h-svh items-center overflow-hidden">
        <HeroSceneLoader />
        {/* Readability scrim over the canvas, strongest on the text side */}
        <div className="pointer-events-none absolute inset-0 z-[1] bg-linear-to-r from-paper via-paper/75 to-transparent md:via-paper/35" />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 py-24">
          <div className="max-w-xl">
            <p className="font-mono text-xs font-medium tracking-[0.28em] text-ink-soft">
              CUSTOM BACK GLASS
            </p>
            <h1 className="mt-5 text-5xl font-semibold leading-[1.02] tracking-tight md:text-7xl">
              Your phone.
              <br />
              Your glass.
              <br />
              Your design.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
              Design your back glass in 3D, preview it instantly, and print it at
              a shop near you.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/studio"
                className="rounded-lg bg-ink px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-paper transition hover:opacity-85"
              >
                Start Designing →
              </Link>
              <a
                href="#how"
                className="rounded-lg border border-ink/25 px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink transition hover:border-ink"
              >
                How it works
              </a>
            </div>

            <p className="mt-7 font-mono text-[11px] tracking-[0.14em] text-ink-soft">
              No account needed · Free preview · Print-ready export
            </p>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how" className="border-t border-ink/10">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-mono text-xs font-medium tracking-[0.28em] text-ink-soft">
            HOW IT WORKS
          </p>
          <div className="mt-12 grid gap-10 md:grid-cols-4 md:gap-8">
            {STEPS.map(([n, title, body]) => (
              <div key={n} className="border-t border-ink/15 pt-5">
                <span className="font-mono text-xs font-semibold text-accent">{n}</span>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="border-t border-ink/10">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-mono text-xs font-medium tracking-[0.28em] text-ink-soft">
            FEATURES
          </p>
          <div className="mt-12 grid gap-6 md:grid-cols-5">
            {/* Large block: live 3D preview */}
            <div className="rounded-2xl border border-ink/10 bg-white p-8 md:col-span-3 md:p-12">
              <div className="flex h-full flex-col justify-between gap-10">
                <div>
                  <h3 className="text-2xl font-semibold tracking-tight md:text-3xl">
                    A live 3D preview, not a flat mockup
                  </h3>
                  <p className="mt-3 max-w-md leading-relaxed text-ink-soft">
                    Every change — color, pattern, text, artwork — lands on an
                    accurate 3D model of your phone the moment you make it. Drag
                    to rotate, scroll to zoom, judge it like the real thing.
                  </p>
                </div>
                {/* Stylized still of the preview */}
                <div className="flex items-end justify-center gap-6">
                  <div className="relative h-64 w-32 rotate-[-6deg] rounded-[2rem] bg-linear-to-br from-teal-200 via-accent to-teal-900 shadow-xl">
                    <div className="absolute right-2.5 top-2.5 h-14 w-7 rounded-full bg-ink/85">
                      <div className="mx-auto mt-2 h-4 w-4 rounded-full bg-zinc-700 ring-1 ring-zinc-500" />
                      <div className="mx-auto mt-1.5 h-4 w-4 rounded-full bg-zinc-700 ring-1 ring-zinc-500" />
                    </div>
                  </div>
                  <div className="relative h-64 w-32 rotate-[5deg] rounded-[1.2rem] bg-zinc-900 shadow-xl">
                    <div className="absolute left-3 top-3 space-y-1.5">
                      <div className="h-5 w-5 rounded-full bg-zinc-700 ring-1 ring-zinc-500" />
                      <div className="h-5 w-5 rounded-full bg-zinc-700 ring-1 ring-zinc-500" />
                      <div className="h-5 w-5 rounded-full bg-zinc-700 ring-1 ring-zinc-500" />
                    </div>
                    <span className="absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-[9px] tracking-widest text-zinc-400">
                      MARBLE/02
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stacked smaller features */}
            <div className="flex flex-col gap-6 md:col-span-2">
              {SMALL_FEATURES.map(([title, body]) => (
                <div key={title} className="rounded-2xl border border-ink/10 bg-white p-6">
                  <h3 className="font-semibold tracking-tight">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── FOR SHOPS ── */}
      <section className="bg-ink text-paper">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 py-20 md:flex-row md:items-center">
          <div>
            <p className="font-mono text-xs font-medium tracking-[0.28em] text-paper/55">
              FOR SHOPS
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight">
              Run a printing service?
            </h2>
            <p className="mt-3 max-w-lg leading-relaxed text-paper/65">
              Every design exports as a dimensioned, print-ready guide — your
              customers design at home, you print and fit.
            </p>
          </div>
          <Link
            href="/studio"
            className="shrink-0 rounded-lg border border-paper/35 px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-paper transition hover:border-paper"
          >
            See the print guide →
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-ink/10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 py-12 md:flex-row md:items-center">
          <span className="font-mono text-sm font-bold tracking-[0.04em]">
            Glass Studio
          </span>
          <nav className="flex flex-wrap gap-6 font-mono text-xs tracking-[0.1em] text-ink-soft">
            <Link href="/studio" className="transition hover:text-ink">Studio</Link>
            <a href="#how" className="transition hover:text-ink">How it works</a>
            <a href="#features" className="transition hover:text-ink">Features</a>
          </nav>
          <p className="font-mono text-[11px] tracking-[0.08em] text-ink-soft">
            Built by Ahmed Amine Nammat —{' '}
            <a
              href="https://nammat.dev"
              className="underline decoration-ink/30 underline-offset-2 transition hover:text-ink"
            >
              nammat.dev
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}
