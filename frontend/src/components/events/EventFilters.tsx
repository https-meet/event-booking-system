import { RotateCcw, Search } from 'lucide-react';
import { EventCategory } from '../../types/event';
import { EventFilterDraft } from '../../utils/filterParams';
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

export function EventFilters({
  draft,
  onChange,
  onReset,
}: {
  draft: EventFilterDraft;
  onChange: (next: EventFilterDraft) => void;
  onReset: () => void;
}) {
  function updateField<K extends keyof EventFilterDraft>(key: K, value: EventFilterDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Event name"
          placeholder="Search by event name..."
          value={draft.name}
          onChange={(e) => updateField('name', e.target.value)}
        />
        <Input
          label="Venue"
          placeholder="City or stadium..."
          value={draft.venue}
          onChange={(e) => updateField('venue', e.target.value)}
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
            type="number"
            min={0}
            placeholder="0"
            value={draft.minPriceRupees}
            onChange={(e) => updateField('minPriceRupees', e.target.value)}
          />
          <Input
            label="Max price (₹)"
            type="number"
            min={0}
            placeholder="Any"
            value={draft.maxPriceRupees}
            onChange={(e) => updateField('maxPriceRupees', e.target.value)}
          />
        </div>
        <Input
          label="Date from"
          type="date"
          value={draft.dateFrom}
          onChange={(e) => updateField('dateFrom', e.target.value)}
        />
        <Input
          label="Date to"
          type="date"
          value={draft.dateTo}
          onChange={(e) => updateField('dateTo', e.target.value)}
        />
      </div>
    </section>
  );
}
