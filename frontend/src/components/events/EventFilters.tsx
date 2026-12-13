import { FilterValidationError } from '../../hooks/useEvents';
import { EventCategory } from '../../types/event';
import { EventFilterDraft, EventFilterErrors } from '../../utils/filterParams';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

const CATEGORY_OPTIONS = [
  { value: '', label: 'All categories' },
  { value: 'CONCERT', label: 'Concert' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
];

const SERVER_FILTER_FIELD_MAP: Record<string, keyof EventFilterDraft> = {
  name: 'name',
  venue: 'venue',
  dateFrom: 'dateFrom',
  dateTo: 'dateTo',
  minPrice: 'minPriceRupees',
  maxPrice: 'maxPriceRupees',
};

export function EventFilters({
  draft,
  errors = {},
  serverError = null,
  onChange,
}: {
  draft: EventFilterDraft;
  errors?: EventFilterErrors;
  serverError?: FilterValidationError | null;
  onChange: (next: EventFilterDraft) => void;
}) {
  function updateField<K extends keyof EventFilterDraft>(key: K, value: EventFilterDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  const mergedErrors: EventFilterErrors = { ...errors };
  const unmappedDetails = (serverError?.details ?? []).filter((detail) => {
    const target = SERVER_FILTER_FIELD_MAP[detail.field];
    if (target) {
      if (!mergedErrors[target]) {
        mergedErrors[target] = detail.message;
      }
      return false;
    }
    return true;
  });

  return (
    <section
      aria-label="Event search and filters"
      className="rounded-xs border border-ink bg-surface p-4 text-ink"
    >
      {serverError && (
        <div
          role="alert"
          className="mb-3 rounded-xs border border-line border-l-4 border-l-danger bg-paper px-3.5 py-2.5 text-sm text-danger"
        >
          <p className="font-semibold">{serverError.message}</p>
          {unmappedDetails.length > 0 && (
            <ul className="mt-1 list-inside list-disc text-xs text-danger">
              {unmappedDetails.map((detail, index) => (
                <li key={`${detail.field}-${index}`}>
                  {detail.field}: {detail.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <div className="sm:col-span-2 lg:col-span-5">
          <Input
            label="Event name"
            placeholder="Search by event name..."
            value={draft.name}
            onChange={(e) => updateField('name', e.target.value)}
            error={mergedErrors.name}
            className="h-11"
          />
        </div>
        <div className="lg:col-span-4">
          <Input
            label="Venue"
            placeholder="City or stadium..."
            value={draft.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            error={mergedErrors.venue}
            className="h-11"
          />
        </div>
        <div className="lg:col-span-3">
          <Select
            label="Category"
            options={CATEGORY_OPTIONS}
            value={draft.category}
            onChange={(e) => updateField('category', e.target.value as '' | EventCategory)}
            className="h-11"
          />
        </div>
        <div className="lg:col-span-3">
          <Input
            label="Min price (₹)"
            type="text"
            inputMode="decimal"
            placeholder="0"
            value={draft.minPriceRupees}
            onChange={(e) => updateField('minPriceRupees', e.target.value)}
            error={mergedErrors.minPriceRupees}
            className="h-11"
          />
        </div>
        <div className="lg:col-span-3">
          <Input
            label="Max price (₹)"
            type="text"
            inputMode="decimal"
            placeholder="Any"
            value={draft.maxPriceRupees}
            onChange={(e) => updateField('maxPriceRupees', e.target.value)}
            error={mergedErrors.maxPriceRupees}
            className="h-11"
          />
        </div>
        <div className="lg:col-span-3">
          <Input
            label="Date from"
            type="date"
            value={draft.dateFrom}
            onChange={(e) => updateField('dateFrom', e.target.value)}
            error={mergedErrors.dateFrom}
            className="h-11 px-3"
          />
        </div>
        <div className="lg:col-span-3">
          <Input
            label="Date to"
            type="date"
            value={draft.dateTo}
            onChange={(e) => updateField('dateTo', e.target.value)}
            error={mergedErrors.dateTo}
            className="h-11 px-3"
          />
        </div>
      </div>
    </section>
  );
}
