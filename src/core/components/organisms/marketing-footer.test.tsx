import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import MarketingFooter from '@/core/components/organisms/marketing-footer';

test('the footer leads to the privacy, terms and security pages', () => {
  render(<MarketingFooter />);

  expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
  expect(screen.getByRole('link', { name: 'Security' })).toHaveAttribute('href', '/security');
  expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute(
    'href',
    'https://sp-account.vercel.app/terms',
  );
});
