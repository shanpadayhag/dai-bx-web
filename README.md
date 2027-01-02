# dai-bx-web — DaiBX 3

[![Mozilla Observatory: A+ on 2026-12-30](https://img.shields.io/badge/Mozilla_Observatory-A%2B_%C2%B7_2026--12--30-2ea44f?style=for-the-badge)](https://developer.mozilla.org/en-US/observatory/analyze?host=dai-bx.vercel.app)
[![SSL Labs: A on 2026-12-30](https://img.shields.io/badge/SSL_Labs-A_%C2%B7_2026--12--30-2ea44f?style=for-the-badge)](https://www.ssllabs.com/ssltest/analyze.html?d=dai-bx.vercel.app)

The web frontend for DaiBX: one open-source workspace for nested tasks, a board and a calendar. Starting a task opens a calendar event and finishing it sets the end, with check-ins for when you step away.

Live at [dai-bx.vercel.app](https://dai-bx.vercel.app). Tasks, the board, the calendar, time tracking, card schedules, card triggers, the card archive, group schedules, automatic scheduling, the Today screen, the activity feed, notifications and search run on the [Axum API](https://github.com/shanpadayhag/dai-bx-api). Every feature reads from `data_sources/backend/`. DaiBX 2 is retired; its code stays on the `v2` branch.

## Releases

- Every push runs CI: format, lint, typecheck, tests and build.
- Pushing a `v3.*` tag deploys prod to `dai-bx.vercel.app` once CI passes on the tagged commit.
- Each milestone is a minor version on its own release branch, merged into `master` when it ships.

## Security

- Found a vulnerability? [`SECURITY.md`](SECURITY.md) says how to report it privately.
- `npm run build` ends by locking each page to the exact inline scripts it was built with, so an injected script doesn't run. The production deploy stops if any page lost its policy.
- How DaiBX measures up to ISO/IEC 27001:2022, SOC 2 and OWASP ASVS is in the API repository's [compliance pages](https://github.com/shanpadayhag/dai-bx-api/blob/master/docs/compliance/isms.md). It's a self-assessment, not a certificate.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Released under the [MIT licence](LICENSE).

## Stack

- Next.js 16 (App Router) and React 19, strict TypeScript
- Tailwind CSS 4, tokens in `src/core/styles/globals.css`
- Changelog entries as MDX in `content/changelog/`
- Vitest, Testing Library

## Layout

- `src/app/` holds routes only, in three groups: `(marketing)`, `(auth)` and `(app)`.
- `src/features/<feature>/` holds each feature's pages, components, entities and data sources. `items` is the details panel that Tasks and Board share.
- `src/core/` holds what no single feature owns: config, the design system components, and styles.

## Backend

Next.js is frontend only: there are no server actions, and the one route handler, `/.well-known/security.txt`, is written once at build time. The browser calls the Axum API at `/backend/...` on this app's own origin, and `src/proxy.ts` forwards it to `API_ORIGIN` with the `/backend` prefix removed, adding the `ORIGIN_SECRET` the API requires. The proxy runs for `/backend` only, never for pages. The page and the API share one origin, so the API's HttpOnly cookies are first-party.

People sign in with [Accounts](https://github.com/shanpadayhag/accounts), the sign-in shared with Study Aid and Savings Tracker. `/sign-in` is one link to `/backend/auth/sign-in/start`, which the API answers with a redirect to Accounts; Accounts sends the browser back to `/backend/auth/callback`, where the API starts the session. The app never shows a password or code field. Settings links to Accounts for the name, email, password, authenticator, devices and deletion.

Set `API_ORIGIN` and `ORIGIN_SECRET` before `dev` (see `.env.example`). Locally `API_ORIGIN` is the API's `cargo lambda watch` on `http://localhost:9000`, and `ORIGIN_SECRET` matches the API's `.env`. `CONTACT_EMAIL` is needed at build time: it's the address on `/privacy`, `/security` and in `security.txt`, kept out of the public code. On Vercel, Production points at the production Lambda's Function URL and uses that Lambda's secret.

## Changelog

Add a release by adding `content/changelog/<yyyy-mm-dd>-<slug>.mdx` that exports `metadata` with `title`, `version`, `date` and `summary`.

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run test:run
```
