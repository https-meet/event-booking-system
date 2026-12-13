import { FormEvent, useState } from 'react';
import { ApiError } from '../../api/client';
import { createEventApi, updateEventApi } from '../../api/events.api';
import { EventCategory, EventItem } from '../../types/event';
import {
  buildCreateEventPayload,
  buildUpdateEventPayload,
  EventFormErrors,
  EventFormValues,
  isoToLocalDateTimeInput,
  paiseToRupeesInput,
} from '../../utils/eventForm';
import { validatePosterImageUrl } from '../../utils/posterUrl';
import { EventPoster } from '../events/EventPoster';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';

export interface EventFormModalProps {
  open: boolean;
  eventToEdit: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem, mode: 'create' | 'edit') => void;
}

const CATEGORY_OPTIONS: { value: EventCategory; label: string }[] = [
  { value: 'CONCERT', label: 'Concert' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
];

const SERVER_FIELD_MAP: Record<string, keyof EventFormValues> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'startsAtLocal',
  priceMinor: 'priceRupees',
  totalSeats: 'totalSeats',
  imageUrl: 'imageUrl',
};

function getInitialValues(eventToEdit: EventItem | null): EventFormValues {
  if (!eventToEdit) {
    return {
      code: '',
      name: '',
      venue: '',
      category: 'CONCERT',
      startsAtLocal: '',
      priceRupees: '',
      totalSeats: '',
      imageUrl: '',
    };
  }

  return {
    code: eventToEdit.code,
    name: eventToEdit.name,
    venue: eventToEdit.venue,
    category: eventToEdit.category,
    startsAtLocal: isoToLocalDateTimeInput(eventToEdit.startsAt),
    priceRupees: paiseToRupeesInput(eventToEdit.priceMinor),
    totalSeats: String(eventToEdit.totalSeats),
    imageUrl: eventToEdit.imageUrl ?? '',
  };
}

/**
 * Keying the inner form ensures local field state resets cleanly when switching between
 * Create mode and different events in Edit mode.
 */
export function EventFormModal({ open, eventToEdit, onClose, onSaved }: EventFormModalProps) {
  if (!open) return null;

  return (
    <EventFormModalContent
      key={eventToEdit ? eventToEdit.id : 'create'}
      eventToEdit={eventToEdit}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function EventFormModalContent({
  eventToEdit,
  onClose,
  onSaved,
}: {
  eventToEdit: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem, mode: 'create' | 'edit') => void;
}) {
  const isEdit = Boolean(eventToEdit);
  const [values, setValues] = useState<EventFormValues>(() => getInitialValues(eventToEdit));
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const trimmedPoster = (values.imageUrl ?? '').trim();
  const posterCheck = trimmedPoster.length > 0 ? validatePosterImageUrl(trimmedPoster) : null;
  const previewImageUrl = posterCheck?.valid && posterCheck.value ? posterCheck.value : null;

  function updateField<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    if (isEdit && eventToEdit) {
      const validation = buildUpdateEventPayload(values, new Date(), eventToEdit.imageUrl);
      if (!validation.payload) {
        setErrors(validation.errors);
        return;
      }

      setSubmitting(true);
      try {
        const res = await updateEventApi(eventToEdit.id, validation.payload);
        onSaved(res.event, 'edit');
      } catch (err) {
        handleApiError(err);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const validation = buildCreateEventPayload(values);
    if (!validation.payload) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await createEventApi(validation.payload);
      onSaved(res.event, 'create');
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function handleApiError(err: unknown) {
    if (err instanceof ApiError) {
      setServerError(err.message);
      if (err.details?.length) {
        const mapped: EventFormErrors = {};
        for (const detail of err.details) {
          const mappedKey = SERVER_FIELD_MAP[detail.field];
          if (mappedKey) {
            mapped[mappedKey] = detail.message;
          }
        }
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
      }
      return;
    }

    setServerError('Unable to save event. Please try again.');
  }

  return (
    <Modal open title={isEdit ? 'Edit event' : 'Add event'} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Event code"
            value={values.code}
            onChange={(e) => updateField('code', e.target.value)}
            placeholder="CONC-101"
            error={errors.code}
          />
          <Select
            label="Category"
            value={values.category}
            onChange={(e) => updateField('category', e.target.value as EventCategory)}
            options={CATEGORY_OPTIONS}
          />
        </div>

        <Input
          label="Event name"
          value={values.name}
          onChange={(e) => updateField('name', e.target.value)}
          placeholder="Indie Rock Night"
          error={errors.name}
        />

        <Input
          label="Venue"
          value={values.venue}
          onChange={(e) => updateField('venue', e.target.value)}
          placeholder="JLN Stadium"
          error={errors.venue}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Starts at"
            type="datetime-local"
            value={values.startsAtLocal}
            onChange={(e) => updateField('startsAtLocal', e.target.value)}
            error={errors.startsAtLocal}
          />
          <Input
            label="Price (INR)"
            value={values.priceRupees}
            onChange={(e) => updateField('priceRupees', e.target.value)}
            placeholder="e.g. 499 or 19.99"
            error={errors.priceRupees}
          />
        </div>

        {isEdit && eventToEdit ? (
          <div className="rounded-xs border border-line bg-paper px-3.5 py-2.5 text-sm text-ink-2">
            <span className="font-medium text-ink">Seats:</span>{' '}
            <span className="font-mono tabular-nums">
              {eventToEdit.seatsAvailable} / {eventToEdit.totalSeats} seats available (read-only)
            </span>
          </div>
        ) : (
          <Input
            label="Total seats"
            type="number"
            min={1}
            step={1}
            value={values.totalSeats}
            onChange={(e) => updateField('totalSeats', e.target.value)}
            placeholder="100"
            error={errors.totalSeats}
          />
        )}

        <div className="flex items-start gap-3">
          <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xs border border-line bg-paper">
            <EventPoster
              code={values.code || 'PREVIEW'}
              category={values.category}
              name={values.name || 'Poster preview'}
              imageUrl={previewImageUrl}
              size="preview"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <Input
              label="Poster image URL"
              value={values.imageUrl ?? ''}
              onChange={(e) => updateField('imageUrl', e.target.value)}
              placeholder="https://... or leave empty"
              error={errors.imageUrl}
            />
            <p className="text-xs text-ink-3">https://... or leave empty</p>
          </div>
        </div>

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
            {isEdit ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
