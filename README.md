# MyAuditor

A modular React and TypeScript frontend for the XpenseManager API. The browser
communicates with the backend; Supabase credentials and database access remain
on the server.

## Features

- Sign-in and registration using the API's `{ token, user }` login response.
- Overview of monthly budgets, income, expenses, recent transactions, and goals.
- Transaction create, list, detail, edit, and delete, with receipt upload and viewing.
- Budget and category management.
- Savings goals and contributions.
- Recurring rules and M-Pesa drafts; confirming a draft creates a transaction
  using its selected category and M-Pesa details.
- Insights, report requests, profile and API settings, notification controls, and
  service health checks.

Some alert, insights, and report operations depend on the corresponding backend
capabilities being available.

## Requirements

- Node.js and npm
- Access to an XpenseManager API instance

## Run locally

From this directory:

```sh
npm ci
npm run dev
```

The app connects to its configured XpenseManager API. The API target is fixed in
the application and cannot be changed from the sign-in page or Settings.

## Verify

```sh
npm run lint
npm run build
npm run preview
```

The production files are written to `dist/`.

## Install as a PWA

The production build includes an installable web app manifest and service worker.
Serve it over HTTPS, or use `npm run preview` on localhost, then choose
**Install MyAuditor** from the browser menu. The service worker caches the
app shell and static assets only; financial API responses are not cached, so
sign-in and account data still require a network connection.

## Deploy as a Render Static Site

Connect this repository to Render and use:

- **Root Directory:** leave blank (this frontend directory is the repository root)
- **Build Command:** `npm ci && npm run build`
- **Publish Directory:** `dist`

After deployment, add the generated frontend origin to the backend's CORS
allowlist. CORS is configured on the backend, not by this frontend.

## API and security notes

- API paths are under `/api/v1`; requests use the backend's bearer-token
  authentication.
- Delete endpoints return string messages; other operations return their
  corresponding item or list.
- The access token is stored in the browser session. Do not put passwords,
  Supabase keys, or other secrets in frontend code or committed environment files.
