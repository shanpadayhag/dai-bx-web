import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import PrivacyPage from '@/features/privacy/pages/privacy-page';

test('says who is responsible, how to reach them, and who else handles the data', () => {
  render(<PrivacyPage contactEmail="owner@daibx.test" />);

  expect(screen.getByRole('heading', { level: 1, name: 'Privacy' })).toBeInTheDocument();
  expect(screen.getByText(/data protection officer/)).toHaveTextContent('Shan Padayhag');
  for (const contactLink of screen.getAllByRole('link', { name: 'owner@daibx.test' })) {
    expect(contactLink).toHaveAttribute('href', 'mailto:owner@daibx.test');
  }
  for (const companyName of ['Supabase', 'Amazon Web Services', 'Vercel', 'Cloudflare', 'GitHub']) {
    expect(screen.getByText(companyName)).toBeInTheDocument();
  }
});

test('sends people to Accounts for the password, and to the regulator for a complaint', () => {
  render(<PrivacyPage contactEmail="owner@daibx.test" />);

  expect(screen.getByRole('link', { name: 'Accounts’ privacy page' })).toHaveAttribute(
    'href',
    'https://sp-account.vercel.app/privacy',
  );
  expect(screen.getByRole('link', { name: 'privacy.gov.ph' })).toBeInTheDocument();
  expect(screen.getByText(/Backups are gone within 15 days/)).toBeInTheDocument();
  expect(screen.getByText(/only when you ask/)).toBeInTheDocument();
});
