import { useState } from 'react';
import { Plus } from 'lucide-react';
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
import { ErrorState } from '../components/ui/ErrorState';
import { Toast, ToastMessage } from '../components/ui/Toast';
import { useEvents } from '../hooks/useEvents';
import { EventItem } from '../types/event';
import { formatDateTime } from '../utils/formatDateTime';
import { formatPrice } from '../utils/formatPrice';

function AdminTableSkeleton() {
  return (
    <div
      aria-label="Loading admin events"
      className="animate-pulse rounded-xs border border-line bg-surface p-6"
    >
      <div className="space-y-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-10 w-full rounded-xs bg-paper" />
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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink uppercase">
            Admin Panel
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            Manage upcoming events, pricing, capacity, and seat additions.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add event
        </Button>
      </div>

      {loading && <AdminTableSkeleton />}

      {!loading && error && <ErrorState message={error} onRetry={reload} />}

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
        <div className="overflow-x-auto rounded-xs border border-line bg-surface">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead className="border-b border-ink bg-surface font-mono text-xs font-medium tracking-wider text-ink-2 uppercase">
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
            <tbody className="divide-y divide-line">
              {events.map((event) => (
                <tr key={event.id} className="transition-colors hover:bg-paper">
                  <td className="px-4 py-3.5 font-mono text-xs font-medium whitespace-nowrap text-ink-2">
                    {event.code}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{event.name}</span>
                      <Badge tone={getCategoryTone(event.category)}>{event.category}</Badge>
                    </div>
                    <p className="text-xs text-ink-3">{event.venue}</p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs whitespace-nowrap text-ink-2">
                    {formatDateTime(event.startsAt)}
                  </td>
                  <td
                    data-testid={`admin-price-${event.id}`}
                    className="px-4 py-3.5 font-mono font-semibold whitespace-nowrap text-ink tabular-nums"
                  >
                    {formatPrice(event.priceMinor)}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs whitespace-nowrap text-ink-2 tabular-nums">
                    {event.seatsAvailable} / {event.totalSeats}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEditModal(event)}>
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setSeatsEvent(event)}>
                        Add seats
                      </Button>
                      <button
                        type="button"
                        onClick={() => openDeleteDialog(event)}
                        className="inline-flex cursor-pointer items-center justify-center rounded-xs px-3 py-1.5 text-xs font-medium text-danger transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        Delete
                      </button>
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
