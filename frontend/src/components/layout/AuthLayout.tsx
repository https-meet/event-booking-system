import { ReactNode } from 'react';
import { BRAND_NAME } from '../../config/brand';
import { AuthShowcase } from './AuthShowcase';

/**
 * Unified Box Office authentication layout shared by Login and Register pages.
 * Enforces identical desktop dimensions (max-w-1024px, min-h-640px at lg+) with a 5/12
 * editorial left panel and vertically centered 7/12 right form panel.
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
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-[1024px] grid-cols-1 overflow-hidden rounded-xs border border-ink bg-surface lg:h-[640px] lg:min-h-[640px] lg:grid-cols-12">
        <aside className="flex flex-col justify-between bg-ink p-6 text-paper lg:col-span-5 lg:p-8">
          <div>
            <p className="font-mono text-xs tracking-widest text-ticket uppercase">{BRAND_NAME}</p>
            <h2 className="mt-2.5 font-display text-3xl leading-none font-bold tracking-tight uppercase lg:text-[44px]">
              Your seat is waiting.
            </h2>
          </div>

          <div className="my-6 hidden lg:block">
            <AuthShowcase />
          </div>

          <div className="hidden space-y-1 border-t border-dashed border-line-strong pt-3 font-mono text-xs text-paper/80 lg:block">
            <p>Times shown in your local time</p>
            <p>Cancel any time before the event starts</p>
            <p>Seats are held the moment you book</p>
          </div>
        </aside>

        <section className="flex flex-col justify-center bg-paper p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <div className="mx-auto w-full max-w-sm">
            <h1 className="font-display text-[32px] leading-tight font-bold tracking-tight text-ink uppercase">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-ink-2">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
