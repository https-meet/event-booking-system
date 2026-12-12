import { EventItem } from '../../types/event';

export interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onAdded: (event: EventItem) => void;
}

export function AddSeatsModal(_props: AddSeatsModalProps) {
  return null;
}
