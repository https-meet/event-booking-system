import { PageContainer } from '../components/layout/PageContainer';

export function MyBookingsPage() {
  return (
    <PageContainer>
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
        <p className="mt-2 text-sm text-slate-600">
          Booking history and cancellation controls will be completed in Phase 7.
        </p>
      </div>
    </PageContainer>
  );
}
