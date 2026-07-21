# IssueFlow — Frontend

A React + TypeScript single-page app for the IssueFlow API. See the [root README](../README.md) for the full project overview.

## Stack

- **Vite** — build tool and dev server
- **React 18** + **TypeScript**
- **React Router** — client-side routing, with protected/admin route guards
- **TanStack Query** — server state (caching, invalidation, loading/error states)
- **React Hook Form** + **Zod** — form state and validation
- **Tailwind CSS** — styling
- **Axios** — HTTP client with a JWT-attaching interceptor

## Project Structure

```
src/
├── api/            # thin, typed wrappers around backend endpoints (one file per resource)
├── hooks/          # React Query hooks built on top of api/ (caching, mutations, invalidation)
├── context/        # AuthContext (session) and ToastContext (notifications)
├── components/
│   ├── ui/         # generic, reusable primitives (Button, Modal, Input, Badge, ...)
│   ├── layout/      # app shell (sidebar navigation, header)
│   ├── projects/   # project-specific composite components
│   └── tickets/    # ticket-specific composite components (dependencies, attachments, comments)
├── pages/          # route-level components, one per screen
└── types/          # shared TypeScript types mirroring backend DTOs/response shapes
```

This separation keeps data-fetching (`api/`, `hooks/`) independent from presentation (`components/`, `pages/`), so business logic isn't tangled with JSX.

## Getting Started

```bash
npm install
cp .env.example .env   # point VITE_API_URL at your running backend
npm run dev
```

The app runs at `http://localhost:5173` and expects the backend at `http://localhost:3000` by default (configurable via `VITE_API_URL`).

## Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the Vite dev server with HMR |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## Notes on API Integration

- The `apiClient` (`src/lib/api-client.ts`) attaches the JWT from `localStorage` to every request and redirects to `/login` on `401` responses.
- Every backend resource has a matching `api/*.ts` module and `hooks/use*.ts` module — new features should follow this pattern rather than calling `apiClient` directly from components.
