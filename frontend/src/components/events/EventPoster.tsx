import { EventCategory } from '../../types/event';

export interface EventPosterProps {
  code: string;
  category: EventCategory;
  name: string;
  imageUrl: string | null;
  muted?: boolean;
  size?: 'card' | 'thumb' | 'preview';
}

/**
 * Renders an event poster image with automatic deterministic SVG fallback.
 * Stub implementation to drive strict TDD.
 */
export function EventPoster({ name }: EventPosterProps) {
  return <div data-testid="event-poster-stub">{name}</div>;
}
