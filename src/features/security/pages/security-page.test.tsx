import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import SecurityPage from '@/features/security/pages/security-page';

test('says how to report a problem and what DaiBX never asks for', () => {
  render(<SecurityPage contactEmail="owner@daibx.test" />);

  expect(screen.getByRole('link', { name: 'the private form on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/shanpadayhag/dai-bx-web/security/advisories/new',
  );
  expect(screen.getByRole('link', { name: 'owner@daibx.test' })).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'We never ask for your password or codes' }),
  ).toBeInTheDocument();
  expect(screen.getByText('dai-bx.vercel.app')).toBeInTheDocument();
  expect(screen.getByText('sp-account.vercel.app')).toBeInTheDocument();
});
