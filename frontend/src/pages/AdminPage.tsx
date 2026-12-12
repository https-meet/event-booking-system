import { useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { ApiError } from '../api/client';
import { deleteEventApi } from '../api/events.api';
import { AddSeatsModal } from '../components/admin/AddSeatsModal';
import { EventFormModal } from '../components/admin/EventFormModal';
import { PageContainer } from '../components/layout/PageContainer';
import { Badge } from '../components/ui/Badge';
import { getCategoryTone } from '../components/ui/badgeTones';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Toast, ToastMessage } from '../components/ui/Toast';
import { useEvents } from '../hooks/useEvents';
import { EventItem } from '../types/event';
import { formatDateTime } from '../utils/formatDateTime';
import { formatPrice } from '../utils/formatPrice';

function AdminTableSkeleton() {
  return (
    <div
      aria-label="Loading admin events"
      className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
    >
      <div className="space-y-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-10 w-full rounded-lg bg-slate-100" />
        ))}
      </div>
    </div>
  );
}

export function AdminPage() {
  const { events, loading, error, reload } = useEvents({});
  const [formOpen, setFormOpen] = useState(false);
  const [eventToEdit, setEventToEdit] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function openCreateModal() {
    setEventToEdit(null);
    setFormOpen(true);
  }

  function openEditModal(event: EventItem) {
    setEventToEdit(event);
    setFormOpen(true);
  }

  function closeFormModal() {
    setFormOpen(false);
    setEventToEdit(null);
  }

  function handleEventSaved(saved: EventItem, mode: 'create' | 'edit') {
    closeFormModal();
    setToast({
      id: Date.now(),
      type: 'success',
      message:
        mode === 'create'
          ? `Event "${saved.name}" created successfully.`
          : `Event "${saved.name}" updated successfully.`,
    });
    reload();
  }

  function handleSeatsAdded(updated: EventItem) {
    const addedDelta = seatsEvent ? updated.totalSeats - seatsEvent.totalSeats : 0;
    setSeatsEvent(null);
    setToast({
      id: Date.now(),
      type: 'success',
      message:
        addedDelta > 0
          ? `Added ${addedDelta} seats to "${updated.name}".`
          : `Updated seats for "${updated.name}".`,
    });
    reload();
  }

  function openDeleteDialog(event: EventItem) {
    setDeleteError(null);
    setEventToDelete(event);
  }

  function closeDeleteDialog() {
    if (deleting) return;
    setEventToDelete(null);
    setDeleteError(null);
  }

  async function handleConfirmDelete() {
    if (!eventToDelete) return;
    setDeleteError(null);
    setDeleting(true);

    try {
      await deleteEventApi(eventToDelete.id);
      const deletedName = eventToDelete.name;
      setEventToDelete(null);
      setToast({
        id: Date.now(),
        type: 'success',
        message: `Event "${deletedName}" deleted.`,
      });
      reload();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Unable to delete event.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageContainer>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Panel</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage upcoming events, pricing, capacity, and seat additions.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add event
        </Button>
      </div>

      {loading && <AdminTableSkeleton />}

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center"
        >
          <p className="text-sm font-semibold text-rose-800">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={reload}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          title="No upcoming events"
          message="Create your first upcoming event to start accepting ticket bookings."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add event
            </Button>
          }
        />
      )}

      {!loading && !error && events.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Code
                </th>
                <th scope="col" className="px-4 py-3">
                  Event
                </th>
                <th scope="col" className="px-4 py-3">
                  Date
                </th>
                <th scope="col" className="px-4 py-3">
                  Price
                </th>
                <th scope="col" className="px-4 py-3">
                  Seats
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold whitespace-nowrap text-slate-700">
                    {event.code}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{event.name}</span>
                      <Badge tone={getCategoryTone(event.category)}>{event.category}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">{event.venue}</p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-slate-600">
                    {formatDateTime(event.startsAt)}
                  </td>
                  <td
                    data-testid={`admin-price-${event.id}`}
                    className="px-4 py-3.5 font-semibold whitespace-nowrap text-slate-900"
                  >
                    {formatPrice(event.priceMinor)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-slate-700">
                    {event.seatsAvailable} / {event.totalSeats}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Button variant="secondary" onClick={() => openEditModal(event)}>
                        Edit
                      </Button>
                      <Button variant="secondary" onClick={() => setSeatsEvent(event)}>
                        Add seats
                      </Button>
                      <Button variant="danger" onClick={() => openDeleteDialog(event)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EventFormModal
        open={formOpen}
        eventToEdit={eventToEdit}
        onClose={closeFormModal}
        onSaved={handleEventSaved}
      />

      <AddSeatsModal
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onAdded={handleSeatsAdded}
      />

      <ConfirmDialog
        open={Boolean(eventToDelete)}
        title="Delete event"
        message={
          eventToDelete
            ? `Delete "${eventToDelete.name}" (${eventToDelete.code})? Events with confirmed bookings cannot be deleted.`
            : ''
        }
        confirmLabel="Yes, delete"
        confirmVariant="danger"
        loading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={closeDeleteDialog}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </PageContainer>
  );
}
