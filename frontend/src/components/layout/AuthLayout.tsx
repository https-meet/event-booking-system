import { ReactNode } from 'react';
import { AuthShowcase } from './AuthShowcase';

/**
 * Unified Box Office authentication layout shared by Login and Register pages.
 * Fills remaining 100dvh viewport flexibly without fixed heights, scale transforms,
 * or overflow-hidden so desktop fits without scrolling and shorter viewports scroll cleanly.
 */
export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <div className="mx-auto grid w-full max-w-[1024px] grid-cols-1 rounded-xs border border-ink bg-surface lg:min-h-[540px] lg:grid-cols-12">
        <aside className="hidden bg-ink p-6 text-paper lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-7">
          <h2 className="font-display text-3xl leading-none font-bold tracking-tight uppercase lg:text-[40px]">
            Your seat is waiting.
          </h2>

          <div className="flex flex-1 items-center justify-center py-6">
            <AuthShowcase />
          </div>

          <div className="space-y-1 border-t border-dashed border-line-strong pt-3 font-mono text-xs text-paper/80">
            <p>Times shown in your local time</p>
            <p>Cancel any time before the event starts</p>
            <p>Seats are held the moment you book</p>
          </div>
        </aside>

        <section className="flex flex-col justify-center bg-paper p-5 sm:p-7 lg:col-span-7 lg:p-8">
          <div className="mx-auto w-full max-w-sm">
            <h1 className="font-display text-[32px] leading-tight font-bold tracking-tight text-ink uppercase">
              {title}
            </h1>
            <p className="mt-1 text-sm text-ink-2">{subtitle}</p>
            <div className="mt-4">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
