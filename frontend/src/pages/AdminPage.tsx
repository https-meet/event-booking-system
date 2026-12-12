import { PageContainer } from '../components/layout/PageContainer';

export function AdminPage() {
  return (
    <PageContainer>
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
        <p className="mt-2 text-sm text-slate-600">
          Event management and seat controls will be completed in Phase 7.
        </p>
      </div>
    </PageContainer>
  );
}
