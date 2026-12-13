import { useId, useState } from 'react';
import { EventCategory } from '../../types/event';
import { posterArt, PosterArtSpec } from '../../utils/posterArt';

export interface EventPosterProps {
  code: string;
  category: EventCategory;
  name: string;
  imageUrl: string | null;
  muted?: boolean;
  size?: 'card' | 'thumb' | 'preview';
}

function renderPattern(spec: PosterArtSpec) {
  const { pattern, spacing } = spec;

  if (pattern === 'stripes') {
    const offsets = Array.from({ length: 16 }, (_, index) => -40 + index * spacing);
    return (
      <g
        transform={`rotate(${spec.rotationDeg} 210 100)`}
        stroke="var(--color-paper)"
        strokeWidth="2"
        strokeOpacity="0.24"
      >
        {offsets.map((x) => (
          <line key={x} x1={x} y1="-40" x2={x} y2="240" />
        ))}
      </g>
    );
  }

  if (pattern === 'grid') {
    const cols = Array.from({ length: 16 }, (_, index) => -20 + index * spacing);
    const rows = Array.from({ length: 10 }, (_, index) => -20 + index * spacing);
    return (
      <g
        transform={`rotate(${spec.rotationDeg} 210 100)`}
        stroke="var(--color-paper)"
        strokeWidth="1.5"
        strokeOpacity="0.24"
      >
        {cols.map((x) => (
          <line key={`v-${x}`} x1={x} y1="-40" x2={x} y2="240" />
        ))}
        {rows.map((y) => (
          <line key={`h-${y}`} x1="-40" y1={y} x2="360" y2={y} />
        ))}
      </g>
    );
  }

  if (pattern === 'blocks') {
    const step = spacing * 1.3;
    return (
      <g
        transform={`rotate(${spec.rotationDeg} 225 105)`}
        fill="var(--color-ink)"
        fillOpacity="0.22"
      >
        <rect x="140" y="34" width={step * 1.9} height={step * 1.9} />
        <rect x="210" y="96" width={step * 1.7} height={step * 1.7} />
        <rect
          x="130"
          y="132"
          width={step * 1.4}
          height={step}
          fill="var(--color-paper)"
          fillOpacity="0.22"
        />
      </g>
    );
  }

  return (
    <g
      transform={`rotate(${spec.rotationDeg} 225 105)`}
      fill="none"
      stroke="var(--color-paper)"
      strokeWidth="2"
      strokeOpacity="0.26"
    >
      {[1, 2, 3, 4].map((ring) => (
        <circle key={ring} cx="225" cy="105" r={ring * spacing * 0.75} />
      ))}
    </g>
  );
}

/**
 * Displays an event's optional poster image (lazy-loaded with no-referrer) and falls back
 * seamlessly to a deterministic flat-SVG 16:10 composition whose top-left 25%x35% stays empty
 * for the date badge.
 */
export function EventPoster({
  code,
  category,
  name,
  imageUrl,
  muted = false,
  size = 'card',
}: EventPosterProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const clipId = useId();
  const spec = posterArt(code, category);
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl;
  const isThumb = size === 'thumb';

  return (
    <div className="relative h-full w-full overflow-hidden bg-paper">
      {showImage ? (
        <img
          src={imageUrl ?? ''}
          alt={`${name} poster`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(imageUrl)}
          className={`absolute inset-0 block h-full w-full object-cover object-center ${muted ? 'grayscale' : ''}`}
        />
      ) : (
        <svg
          data-testid="poster-fallback"
          aria-hidden="true"
          viewBox="0 0 320 200"
          preserveAspectRatio="xMidYMid slice"
          className={`absolute inset-0 block h-full w-full ${muted ? 'grayscale' : ''}`}
        >
          <defs>
            {/* Keep top-left 25% x 35% (80x70, padded to 92x80) empty for the date badge */}
            <clipPath id={clipId}>
              <rect x="92" y="0" width="228" height="200" />
              <rect x="0" y="80" width="92" height="120" />
            </clipPath>
          </defs>
          <rect width="320" height="200" fill={spec.accentVar} />
          <g clipPath={`url(#${clipId})`}>
            {renderPattern(spec)}
            {!isThumb && (
              <>
                <rect x="20" y="150" width="44" height="5" fill="var(--color-ticket)" />
                <rect
                  x="20"
                  y="164"
                  width="96"
                  height="10"
                  fill="var(--color-paper)"
                  fillOpacity="0.9"
                />
              </>
            )}
          </g>
        </svg>
      )}

      {muted && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-paper/75" />
      )}
    </div>
  );
}
