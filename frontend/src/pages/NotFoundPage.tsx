import { Link } from 'react-router-dom';
import { PageContainer } from '../components/layout/PageContainer';

export function NotFoundPage() {
  return (
    <PageContainer>
      <div className="mx-auto my-8 max-w-lg rounded-xs border border-line bg-surface p-8 sm:p-10">
        <p className="font-mono text-xs font-medium tracking-wider text-ink-3 uppercase">
          Box Office
        </p>
        <h1 className="mt-2 font-display text-6xl leading-none font-bold text-ink sm:text-7xl">
          404
        </h1>
        <div className="mt-3 h-1 w-14 bg-ticket" aria-hidden="true" />
        <p className="mt-4 text-sm text-ink-2">This page is not on the programme.</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xs bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Back to events
        </Link>
      </div>
    </PageContainer>
  );
}
