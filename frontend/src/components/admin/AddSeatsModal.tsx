import { FormEvent, useState } from 'react';
import { ApiError } from '../../api/client';
import { addSeatsApi } from '../../api/events.api';
import { EventItem } from '../../types/event';
import { MAX_SEATS } from '../../utils/limits';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

export interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onAdded: (event: EventItem) => void;
}

const POSITIVE_INT_PATTERN = /^\d+$/;

export function AddSeatsModal({ event, onClose, onAdded }: AddSeatsModalProps) {
  if (!event) return null;

  return <AddSeatsForm key={event.id} event={event} onClose={onClose} onAdded={onAdded} />;
}

function AddSeatsForm({
  event,
  onClose,
  onAdded,
}: {
  event: EventItem;
  onClose: () => void;
  onAdded: (event: EventItem) => void;
}) {
  const [seatsInput, setSeatsInput] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    const trimmed = seatsInput.trim();
    const seats = POSITIVE_INT_PATTERN.test(trimmed) ? Number(trimmed) : NaN;
    if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS) {
      setFieldError('Enter a whole number between 1 and 1,000,000 (at least 1).');
      return;
    }

    setFieldError(undefined);
    setSubmitting(true);

    try {
      const response = await addSeatsApi(event.id, { seats });
      onAdded(response.event);
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Unable to add seats.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title={`Add seats — ${event.name}`} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-ink-2">
          Current capacity:{' '}
          <span className="font-mono font-semibold text-ink tabular-nums">
            {event.seatsAvailable} / {event.totalSeats}
          </span>{' '}
          seats available.
        </p>

        <Input
          label="Seats to add"
          type="number"
          min={1}
          step={1}
          value={seatsInput}
          onChange={(e) => {
            setSeatsInput(e.target.value);
            setFieldError(undefined);
          }}
          placeholder="25"
          error={fieldError}
        />

        {serverError && (
          <div
            role="alert"
            className="rounded-xs border border-danger/40 bg-danger/5 px-3 py-2 text-sm font-medium text-danger"
          >
            {serverError}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Confirm seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
