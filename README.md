# IssueFlow

A full-stack project & issue tracking platform, built with **NestJS**, **PostgreSQL**, and **React**.

IssueFlow lets teams organize work into projects, track issues ("tickets") through a status lifecycle, assign work automatically, comment with @mentions, attach files, and keep a complete audit trail — the core of tools like Jira or Linear, implemented end-to-end as a portfolio-quality reference project.

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Design Decisions](#design-decisions)

## Features

**Core**
- JWT authentication with server-side logout (token blacklist) and role-based access control (`ADMIN` / `DEVELOPER`)
- Projects and tickets with full CRUD, soft delete, and admin-only restore
- Ticket status lifecycle (`TODO → IN_PROGRESS → IN_REVIEW → DONE`) with forward-only transitions and optimistic-locking to prevent lost updates
- Automatic assignment to the least-loaded developer, and automatic priority escalation for overdue tickets (cron)

**Collaboration**
- Threaded comments with `@username` mentions, parsed and queryable per user
- Ticket-to-ticket blocking dependencies with cycle detection
- File attachments with type/size validation and download
- CSV bulk import/export for tickets
- Append-only audit log of every state-changing action

**Engineering**
- Centralized environment configuration with schema validation (fails fast on misconfiguration)
- Consistent, typed API responses (no `any` leaking through service boundaries)
- Global error handling, request validation, and OpenAPI/Swagger documentation
- Rate limiting on authentication, security headers via Helmet, and CORS configuration
- Health check endpoint for container orchestration
- Versioned database schema via TypeORM migrations (no `synchronize: true` in production)
- Dockerized backend, database, and frontend via a single `docker compose up`

## Architecture

```mermaid
flowchart TB
    subgraph Client
        WEB[React SPA]
    end

    subgraph API["NestJS API"]
        GUARD[JwtAuthGuard / RolesGuard]
        MODULES["Feature Modules\n(Users, Auth, Projects, Tickets,\nComments, Dependencies, Attachments,\nAudit Logs, Scheduler, Health)"]
        GUARD --> MODULES
    end

    subgraph Storage
        PG[(PostgreSQL)]
        DISK[uploads/ volume]
    end

    WEB -- REST / JWT --> GUARD
    MODULES --> PG
    MODULES --> DISK
```

Each backend feature module follows the same layered pattern:

```
feature/
├── feature.module.ts        # wires dependencies together
├── feature.controller.ts    # HTTP routing, status codes, Swagger docs
├── feature.service.ts       # business rules, orchestration
├── feature.entity.ts        # TypeORM table mapping
└── dto/                     # request validation (class-validator)
```

Controllers stay thin and only translate HTTP ⇄ service calls; all business logic (status transitions, auto-assignment, dependency cycle checks, etc.) lives in services, which makes it straightforward to unit test in isolation from the HTTP layer.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend framework | NestJS 11 (TypeScript) |
| Database / ORM | PostgreSQL, TypeORM (migrations) |
| Auth | JWT (Passport), bcrypt |
| Validation | class-validator, class-transformer, Joi (env config) |
| API docs | OpenAPI via `@nestjs/swagger` |
| Frontend | React 18, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS |
| Infra | Docker, Docker Compose |
| Testing | Jest, Supertest |

## Project Structure

```
issueflow-typescript/
├── src/                  # NestJS backend
│   ├── auth/             # login, JWT strategy, token blacklist
│   ├── users/            # user accounts & roles
│   ├── projects/         # project CRUD + soft delete
│   ├── tickets/          # ticket lifecycle, workload, CSV import/export
│   ├── comments/         # comments + @mentions
│   ├── dependencies/     # ticket blocker relationships
│   ├── attachments/      # file uploads
│   ├── audit-logs/       # append-only activity log
│   ├── scheduler/        # cron jobs (escalation, token cleanup)
│   ├── health/           # readiness/liveness endpoint
│   ├── config/           # typed configuration + env validation
│   ├── common/           # guards, decorators, filters, shared DTOs
│   └── database/         # TypeORM data source + migrations
├── test/                 # e2e tests
├── frontend/             # React + TypeScript SPA
├── compose.yml           # Postgres + API + web, for local orchestration
└── Dockerfile            # multi-stage backend build
```

## Getting Started

### Option 1 — Docker Compose (recommended)

Runs PostgreSQL, the API, and the frontend together, with migrations applied automatically on boot.

```bash
docker compose up -d --build
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:3000`, with interactive docs at `http://localhost:3000/api/docs` and a health check at `http://localhost:3000/health`

Log in with a user created via `POST /users` (see [API Reference](#api-reference)) — there are no seeded accounts.

### Option 2 — Local development

**Prerequisites:** Node.js 20+, Docker (for PostgreSQL only), npm.

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL only
docker compose up -d db

# 3. Copy and adjust environment variables (defaults work out of the box)
cp .env.example .env

# 4. Run database migrations
npm run migration:run

# 5. Start the API in watch mode
npm run start:dev
```

### Environment Variables

All variables have sensible defaults for local development — see [`.env.example`](.env.example) for the full list (database connection, JWT secret/expiry, CORS origin, upload limits). Configuration is validated on startup with a Joi schema, so the app fails fast with a clear error if something is misconfigured.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

See [`frontend/README.md`](frontend/README.md) for details.

## API Reference

Full, always-up-to-date API documentation is generated with Swagger and served at `/api/docs` when the app is running. The summary below is a quick reference.

| Resource | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Users | `GET /users`, `GET /users/:id`, `POST /users`, `PATCH /users/:id`, `DELETE /users/:id` (ADMIN) |
| Projects | `GET /projects`, `GET /projects/:id`, `POST /projects`, `PATCH /projects/:id`, `DELETE /projects/:id`, `GET /projects/deleted` (ADMIN), `POST /projects/:id/restore` (ADMIN) |
| Tickets | `GET /tickets` (paginated & filterable), `GET /tickets/:id`, `POST /tickets`, `PATCH /tickets/:id`, `DELETE /tickets/:id`, `GET /tickets/deleted` (ADMIN), `POST /tickets/:id/restore` (ADMIN) |
| CSV | `GET /tickets/export`, `POST /tickets/import` |
| Comments | `GET /tickets/:id/comments`, `POST /tickets/:id/comments`, `PATCH .../comments/:id`, `DELETE .../comments/:id` |
| Mentions | `GET /users/:id/mentions` (paginated) |
| Dependencies | `GET /tickets/:id/dependencies`, `POST /tickets/:id/dependencies`, `DELETE /tickets/:id/dependencies/:blockerId` |
| Attachments | `POST /tickets/:id/attachments`, `GET .../attachments/:id/download`, `DELETE .../attachments/:id` |
| Workload | `GET /projects/:id/workload` |
| Audit Log | `GET /audit-logs` (filterable) |
| Health | `GET /health` |

Every endpoint except `POST /auth/login` and `POST /users` (registration) requires a `Bearer` JWT. Admin-only endpoints return `403` for non-admin users.

## Testing

```bash
# unit tests
npm run test

# unit test coverage
npm run test:cov

# end-to-end tests (requires a running Postgres instance)
npm run test:e2e
```

## Design Decisions

A few notable decisions and their trade-offs:

- **Optimistic locking over pessimistic locking** — tickets and comments carry a `@VersionColumn`. Concurrent edits fail fast with `409 Conflict` instead of holding database locks, which scales better for a read-heavy API.
- **JWT blacklist for logout** — JWTs are stateless by nature, so a `blacklisted_tokens` table (cleaned up hourly by a cron job) is used to support real server-side logout instead of relying on short-lived tokens alone.
- **Soft delete over hard delete** — tickets and projects are never physically removed via the API; they're hidden from normal queries and can be restored by an admin, preserving referential integrity and an audit trail.
- **Cycle detection on dependencies** — adding a ticket dependency runs a DFS check to reject graphs that would create a circular block, even though this wasn't strictly required — it prevents an unrecoverable data state.
- **Migrations over `synchronize: true`** — schema changes are explicit and versioned, matching how the schema would be managed in a real production deployment.

## License

MIT
