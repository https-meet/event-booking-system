/*
From Uiverse.io by eleventhday - https://uiverse.io/eleventhday/tidy-fox-94
MIT License, Copyright (c) eleventhday
*/
import { ButtonHTMLAttributes } from 'react';

export interface BookActionButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  label: string;
}

/**
 * Animated purchase CTA adapted from Uiverse (eleventhday/tidy-fox-94) into EventPass
 * tokens: accent orange fill (#E0600F / #D9580A hover), ink text, and light-card
 * ink border with surface cutout key lines that animate strictly on hover and focus.
 */
export function BookActionButton({
  label,
  type = 'button',
  className = '',
  ...props
}: BookActionButtonProps) {
  return (
    <button type={type} className={`book-cta ${className}`} {...props}>
      <span aria-hidden="true" className="book-cta-top-key" />
      <span className="book-cta-label">{label}</span>
      <span aria-hidden="true" className="book-cta-bottom-key-1" />
      <span aria-hidden="true" className="book-cta-bottom-key-2" />
    </button>
  );
}
