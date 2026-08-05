# BankRepo Frontend

Angular single-page application for a digital banking platform (BankRepo), covering three separate portals in a single app: **customer** online banking, **employee** back-office operations, and **admin** management.

## Tech Stack

| Area | Technology |
|---|---|
| Framework | Angular 21 (standalone components, zoneless change detection) |
| State management | Angular Signals (`signal`, `computed`, `effect`) — no NgRx/Akita |
| Authentication | Keycloak (OIDC / Authorization Code + PKCE) via `keycloak-js` |
| HTTP | Angular `HttpClient` with a functional auth interceptor |
| Routing | Angular Router, fully lazy-loaded, role-based guards |
| Styling | SCSS with a shared design-token / mixin system |
| i18n | `@ngx-translate/core` (it / en / es) |
| PDF export | `jspdf` + `jspdf-autotable` (transaction history/statements) |
| Testing | Vitest |

## Prerequisites

- Node.js and npm
- A running instance of the BankRepo backend API
- A running Keycloak instance with the realm/client configured (see [Configuration](#configuration))

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm start
```

Navigate to `http://localhost:4200/`. The app reloads automatically on source changes.

## Configuration

Runtime configuration (backend API URL and Keycloak connection settings) lives in `src/environments/environment.ts`:

```ts
export const environment = {
  apiUrl: 'http://localhost:8080/api',
  keycloak: {
    url: 'http://localhost:9090',
    realm: 'gestionale-banca',
    clientId: 'banca-spa',
  },
};
```

Update these values to point at your local or deployed backend/Keycloak instances.

## Available Scripts

| Command | Description |
|---|---|
| `npm start` | Runs `ng serve`, dev server at `http://localhost:4200/` |
| `npm run build` | Production build, output in `dist/` |
| `npm run watch` | Development build in watch mode |
| `npm test` | Runs unit tests with Vitest |

## Project Structure

```
src/app/
├── core/         # Singleton services, auth, guards, interceptors, domain services
├── features/      # Feature modules, lazy-loaded by route
│   ├── auth/       # Login, registration
│   ├── customer/   # Customer online banking (dashboard, accounts, transfers, ...)
│   ├── employee/  # Employee back-office portal
│   └── admin/     # Admin management portal
└── shared/         # Reusable components and utilities used across features

src/styles/         # Shared SCSS partials (design tokens, breakpoints, button mixins, ...)
```

Routes are protected by role-based guards (`authGuard`, `employeeGuard`, `adminGuard`) that mirror the backend's `@PreAuthorize` role checks (`CUSTOMER` / `EMPLOYEE` / `ADMIN`).

## Architecture

For a deeper look at the application's architecture, design patterns, routing/authorization model, styling system, and state management approach, see [`ARCHITECTURE.pdf`](./ARCHITECTURE.pdf).

## Running Unit Tests

```bash
npm test
```

Tests run with [Vitest](https://vitest.dev/) in a jsdom environment.
