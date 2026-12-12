import { EventItem } from '../../types/event';

export interface EventFormModalProps {
  open: boolean;
  eventToEdit: EventItem | null;
  onClose: () => void;
  onSaved: (event: EventItem, mode: 'create' | 'edit') => void;
}

export function EventFormModal(_props: EventFormModalProps) {
  return null;
}
