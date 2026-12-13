import { RotateCcw, Search } from 'lucide-react';
import { FilterValidationError } from '../../hooks/useEvents';
import { EventCategory } from '../../types/event';
import { EventFilterDraft, EventFilterErrors } from '../../utils/filterParams';
import { Button } from '../ui/Button';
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
  onReset,
}: {
  draft: EventFilterDraft;
  errors?: EventFilterErrors;
  serverError?: FilterValidationError | null;
  onChange: (next: EventFilterDraft) => void;
  onReset: () => void;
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
      className="rounded-xs border border-ink bg-surface p-5 text-ink"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2 font-display text-xl font-bold tracking-wide text-ink uppercase">
          <Search className="h-4 w-4 text-ink-2" aria-hidden="true" />
          <span>Find an event</span>
        </div>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset filters
        </Button>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xs border border-line border-l-4 border-l-danger bg-paper px-3.5 py-2.5 text-sm text-danger"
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

      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-7">
            <Input
              label="Event name"
              placeholder="Search by event name..."
              value={draft.name}
              onChange={(e) => updateField('name', e.target.value)}
              error={mergedErrors.name}
            />
          </div>
          <div className="md:col-span-5">
            <Select
              label="Category"
              options={CATEGORY_OPTIONS}
              value={draft.category}
              onChange={(e) => updateField('category', e.target.value as '' | EventCategory)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            label="Venue"
            placeholder="City or stadium..."
            value={draft.venue}
            onChange={(e) => updateField('venue', e.target.value)}
            error={mergedErrors.venue}
          />
          <Input
            label="Min price (₹)"
            type="text"
            inputMode="decimal"
            placeholder="0"
            value={draft.minPriceRupees}
            onChange={(e) => updateField('minPriceRupees', e.target.value)}
            error={mergedErrors.minPriceRupees}
          />
          <Input
            label="Max price (₹)"
            type="text"
            inputMode="decimal"
            placeholder="Any"
            value={draft.maxPriceRupees}
            onChange={(e) => updateField('maxPriceRupees', e.target.value)}
            error={mergedErrors.maxPriceRupees}
          />
          <Input
            label="Date from"
            type="date"
            value={draft.dateFrom}
            onChange={(e) => updateField('dateFrom', e.target.value)}
            error={mergedErrors.dateFrom}
          />
          <Input
            label="Date to"
            type="date"
            value={draft.dateTo}
            onChange={(e) => updateField('dateTo', e.target.value)}
            error={mergedErrors.dateTo}
          />
        </div>
      </div>
    </section>
  );
}
