import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthShowcase } from './AuthShowcase';

describe('AuthShowcase', () => {
  it('is aria-hidden with zero interactive elements or focus stops', () => {
    const { container } = render(<AuthShowcase />);
    const root = container.firstElementChild;

    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root?.textContent).toContain('Sample seats. Pick yours after you sign in.');
    expect(
      container.querySelectorAll('button, a, input, select, textarea, [tabindex]'),
    ).toHaveLength(0);
  });
});
