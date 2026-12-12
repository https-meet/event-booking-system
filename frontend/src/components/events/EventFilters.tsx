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
      className="rounded-2xl border border-white/15 bg-white p-5 text-slate-900 shadow-xl"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Search className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <span>Find your next event</span>
        </div>
        <Button variant="ghost" onClick={onReset} className="px-2.5 py-1 text-xs">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset filters
        </Button>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
        >
          <p className="font-semibold">{serverError.message}</p>
          {unmappedDetails.length > 0 && (
            <ul className="mt-1 list-inside list-disc text-xs text-rose-700">
              {unmappedDetails.map((detail, index) => (
                <li key={`${detail.field}-${index}`}>
                  {detail.field}: {detail.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Event name"
          placeholder="Search by event name..."
          value={draft.name}
          onChange={(e) => updateField('name', e.target.value)}
          error={mergedErrors.name}
        />
        <Input
          label="Venue"
          placeholder="City or stadium..."
          value={draft.venue}
          onChange={(e) => updateField('venue', e.target.value)}
          error={mergedErrors.venue}
        />
        <Select
          label="Category"
          options={CATEGORY_OPTIONS}
          value={draft.category}
          onChange={(e) => updateField('category', e.target.value as '' | EventCategory)}
        />
        <div className="grid grid-cols-2 gap-2">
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
        </div>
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
    </section>
  );
}
