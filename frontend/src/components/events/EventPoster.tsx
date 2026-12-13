import { useState } from 'react';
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
    const offsets = Array.from({ length: 16 }, (_, index) => -80 + index * spacing);
    return (
      <g
        transform={`rotate(${spec.rotationDeg} 100 125)`}
        stroke="var(--color-paper)"
        strokeWidth="2"
        strokeOpacity="0.22"
      >
        {offsets.map((x) => (
          <line key={x} x1={x} y1="-40" x2={x} y2="290" />
        ))}
      </g>
    );
  }

  if (pattern === 'grid') {
    const lines = Array.from({ length: 14 }, (_, index) => -40 + index * spacing);
    return (
      <g
        transform={`rotate(${spec.rotationDeg} 100 125)`}
        stroke="var(--color-paper)"
        strokeWidth="1.5"
        strokeOpacity="0.24"
      >
        {lines.map((pos) => (
          <g key={pos}>
            <line x1={pos} y1="-40" x2={pos} y2="290" />
            <line x1="-40" y1={pos} x2="240" y2={pos} />
          </g>
        ))}
      </g>
    );
  }

  if (pattern === 'blocks') {
    const step = spacing * 1.4;
    return (
      <g
        transform={`rotate(${spec.rotationDeg} 100 125)`}
        fill="var(--color-ink)"
        fillOpacity="0.22"
      >
        <rect x="20" y="30" width={step * 2} height={step * 2} />
        <rect x={110 - step * 0.5} y="120" width={step * 1.8} height={step * 1.8} />
        <rect
          x="36"
          y="165"
          width={step * 1.4}
          height={step}
          fill="var(--color-paper)"
          fillOpacity="0.2"
        />
      </g>
    );
  }

  return (
    <g
      transform={`rotate(${spec.rotationDeg} 100 125)`}
      fill="none"
      stroke="var(--color-paper)"
      strokeWidth="2"
      strokeOpacity="0.25"
    >
      {[1, 2, 3, 4].map((ring) => (
        <circle key={ring} cx="130" cy="110" r={ring * spacing * 0.9} />
      ))}
    </g>
  );
}

/**
 * Displays an event's optional poster image (lazy-loaded with no-referrer) and falls back
 * seamlessly to a deterministic flat-SVG geometric composition when missing or broken.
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
          className={`h-full w-full object-cover ${muted ? 'grayscale' : ''}`}
        />
      ) : (
        <svg
          data-testid="poster-fallback"
          aria-hidden="true"
          viewBox="0 0 200 250"
          preserveAspectRatio="xMidYMid slice"
          className={`h-full w-full ${muted ? 'grayscale' : ''}`}
        >
          <rect width="200" height="250" fill={spec.accentVar} />
          {renderPattern(spec)}
          {!isThumb && (
            <>
              <rect
                x="14"
                y="14"
                width="172"
                height="222"
                fill="none"
                stroke="var(--color-paper)"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <rect x="22" y="182" width="52" height="6" fill="var(--color-ticket)" />
              <rect
                x="22"
                y="198"
                width="110"
                height="12"
                fill="var(--color-paper)"
                fillOpacity="0.9"
              />
              <rect
                x="22"
                y="216"
                width="68"
                height="6"
                fill="var(--color-paper)"
                fillOpacity="0.55"
              />
            </>
          )}
        </svg>
      )}

      {muted && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-paper/75" />
      )}
    </div>
  );
}
