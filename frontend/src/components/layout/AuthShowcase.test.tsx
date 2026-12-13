import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BRAND_NAME } from '../../config/brand';
import { AuthShowcase } from './AuthShowcase';

describe('AuthShowcase', () => {
  it('is aria-hidden with zero interactive elements or focus stops', () => {
    const { container } = render(<AuthShowcase />);
    const root = container.firstElementChild;

    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(
      container.querySelectorAll('button, a, input, select, textarea, [tabindex]'),
    ).toHaveLength(0);
  });

  it('renders an ADMIT ONE ticket with BRAND_NAME and barcode', () => {
    const { container } = render(<AuthShowcase />);
    const root = container.firstElementChild;

    expect(root?.textContent).toContain('ADMIT ONE');
    expect(root?.textContent).toContain(BRAND_NAME);
    expect(container.querySelector('[data-testid="auth-ticket-barcode"]')).toBeInTheDocument();
  });
});
