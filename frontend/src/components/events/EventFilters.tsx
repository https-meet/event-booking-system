import { EventFilterDraft } from '../../utils/filterParams';

export function EventFilters({
  draft: _draft,
  onChange: _onChange,
  onReset: _onReset,
}: {
  draft: EventFilterDraft;
  onChange: (next: EventFilterDraft) => void;
  onReset: () => void;
}) {
  return <div>Filters Stub</div>;
}
