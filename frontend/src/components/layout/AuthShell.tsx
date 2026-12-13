import { ReactNode } from 'react';
import { BRAND_NAME } from '../../config/brand';

/**
 * Two-column Box Office authentication shell (ink editorial panel on left, paper form on right).
 */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-xs border border-ink bg-surface lg:grid-cols-12">
        <aside className="relative flex flex-col justify-between bg-ink p-6 text-paper lg:col-span-5 lg:min-h-[480px] lg:p-10">
          <div>
            <p className="font-mono text-xs tracking-widest text-ticket uppercase">{BRAND_NAME}</p>
            <h2 className="mt-3 font-display text-3xl leading-none font-bold tracking-tight uppercase lg:text-5xl">
              Your seat is waiting.
            </h2>
          </div>

          <div
            aria-hidden="true"
            className="mt-6 hidden rounded-xs border border-dashed border-line-strong p-4 font-mono text-xs text-paper/75 lg:block"
          >
            <div className="flex items-center justify-between border-b border-dashed border-line-strong pb-2">
              <span>ADMIT ONE</span>
              <span className="text-ticket">BOX OFFICE</span>
            </div>
            <p className="mt-2">LOCAL TIME · INR PAISE SAFE · INSTANT CONFIRM</p>
          </div>
        </aside>

        <section className="bg-paper p-6 sm:p-8 lg:col-span-7 lg:p-12">
          <div className="max-w-sm">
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
