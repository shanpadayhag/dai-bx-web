import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import SignInPage from '@/features/auth/pages/sign-in-page';
import startBackendServer from '@/test-support/backend-server';

const routerReplace = vi.hoisted(() => vi.fn());
const stableRouter = vi.hoisted(() => ({ push: vi.fn(), replace: routerReplace }));
vi.mock('next/navigation', () => ({ useRouter: () => stableRouter }));

const backendServer = startBackendServer();

beforeEach(() => {
  backendServer.use(
    http.get('/backend/auth/session', () =>
      HttpResponse.json({ error: 'unauthorized' }, { status: 401 }),
    ),
    http.post('/backend/auth/refresh', () =>
      HttpResponse.json({ error: 'unauthorized' }, { status: 401 }),
    ),
  );
});
afterEach(() => {
  routerReplace.mockReset();
});

const renderSignInAt = (signInUrl: string) => {
  window.history.pushState({}, '', signInUrl);
  render(<SignInPage />);
};

test('continues to Accounts, keeping where the visitor was going', async () => {
  renderSignInAt('/sign-in?next=%2Ftasks');

  await vi.waitFor(() =>
    expect(screen.getByRole('link', { name: 'Continue with Accounts' })).toHaveAttribute(
      'href',
      '/backend/auth/sign-in/start?next=%2Ftasks',
    ),
  );
});

test('sends a visitor with no destination to Today after signing in', async () => {
  renderSignInAt('/sign-in');

  await vi.waitFor(() =>
    expect(screen.getByRole('link', { name: 'Continue with Accounts' })).toHaveAttribute(
      'href',
      '/backend/auth/sign-in/start?next=%2Ftoday',
    ),
  );
});

test('never forwards a destination on another site', async () => {
  renderSignInAt('/sign-in?next=https%3A%2F%2Fevil.example');

  await vi.waitFor(() =>
    expect(screen.getByRole('link', { name: 'Continue with Accounts' })).toHaveAttribute(
      'href',
      '/backend/auth/sign-in/start?next=%2Ftoday',
    ),
  );
});

test('shows one generic message when the sign-in came back refused', async () => {
  renderSignInAt('/sign-in?error=sign_in_failed');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'We couldn’t sign you in. Please try again.',
  );
});

test('collects no password or code', () => {
  renderSignInAt('/sign-in');

  expect(document.querySelector('input')).toBeNull();
});

test('the form is the main part of the page', () => {
  renderSignInAt('/sign-in');
  expect(screen.getByRole('main')).toContainElement(
    screen.getByRole('link', { name: 'Continue with Accounts' }),
  );
});
