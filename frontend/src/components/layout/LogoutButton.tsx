/*
From Uiverse.io by kennyotsu-monochromia - https://uiverse.io/kennyotsu-monochromia/spicy-quail-62
MIT License, Copyright (c) vinodjangid07, vinodjangid07 (Vinod Jangid), kennyotsu-monochromia (kennyotsu monochromia)
*/

interface LogoutButtonProps {
  onClick: () => void;
  alwaysExpanded?: boolean;
}

/**
 * Icon-to-label Logout button adapted from Uiverse (kennyotsu-monochromia) into
 * CrowdLine Box Office tokens: 40px square collapsed (transparent, 1px ink border)
 * expanding on hover/focus to 116px ink fill without shifting adjacent navbar items.
 */
export function LogoutButton({ onClick, alwaysExpanded = false }: LogoutButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={alwaysExpanded ? 'logout-btn logout-btn--expanded' : 'logout-btn'}
    >
      <span className="logout-btn-sign" aria-hidden="true">
        <svg viewBox="0 0 512 512" focusable="false">
          <path d="M377.9 105.9L500.7 228.7c7.2 7.2 11.3 17.1 11.3 27.3s-4.1 20.1-11.3 27.3L377.9 406.1c-6.4 6.4-15 9.9-24 9.9c-18.7 0-33.9-15.2-33.9-33.9l0-62.1-128 0c-17.7 0-32-14.3-32-32l0-64c0-17.7 14.3-32 32-32l128 0 0-62.1c0-18.7 15.2-33.9 33.9-33.9c9 0 17.6 3.6 24 9.9zM160 96L96 96c-17.7 0-32 14.3-32 32l0 256c0 17.7 14.3 32 32 32l64 0c17.7 0 32 14.3 32 32s-14.3 32-32 32l-64 0c-53 0-96-43-96-96L0 128C0 75 43 32 96 32l64 0c17.7 0 32 14.3 32 32s-14.3 32-32 32z" />
        </svg>
      </span>
      <span className="logout-btn-text">Logout</span>
    </button>
  );
}
