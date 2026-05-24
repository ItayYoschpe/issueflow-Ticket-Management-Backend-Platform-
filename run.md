# IssueFlow – Run Instructions

## Prerequisites

- **Node.js** 18+ (tested with Node 22)
- **Docker Desktop** installed and running
- **npm** (comes with Node.js)

## 1. Install Dependencies

```bash
npm install
```

## 2. Start PostgreSQL

The project uses Docker Compose to run PostgreSQL.

```bash
docker compose up -d
```

This starts a PostgreSQL container on **port 5432**.

### Database credentials

| Setting  | Value      |
|----------|------------|
| Host     | localhost  |
| Port     | 5432       |
| User     | issueflow  |
| Password | issueflow  |
| Database | issueflow  |

## 3. Environment Variables (optional)

The application uses sensible defaults but all database settings and the JWT secret can be overridden via environment variables:

| Variable     | Default               | Description               |
|--------------|-----------------------|---------------------------|
| DB_HOST      | localhost             | PostgreSQL host            |
| DB_PORT      | 5432                  | PostgreSQL port            |
| DB_USER      | issueflow             | PostgreSQL user            |
| DB_PASSWORD  | issueflow             | PostgreSQL password        |
| DB_NAME      | issueflow             | PostgreSQL database name   |
| JWT_SECRET   | issueflow-jwt-secret  | Secret key for JWT signing |

## 4. Build the Project

```bash
npm run build
```

## 5. Run the Application

### Development mode (with hot reload)

```bash
npm run start:dev
```

### Production mode

```bash
npm run start:prod
```

The application starts on **http://localhost:3000**.

Verify it's running:

```bash
curl http://localhost:3000
# Response: IssueFlow is running!
```

## 6. Run Tests

### Unit tests

```bash
npm run test
```

### E2E tests

E2E tests require a running PostgreSQL container (step 2) and use a separate test database (`issueflow_test`).

Create the test database (first time only):

```bash
docker exec issueflow-typescript-db-1 psql -U issueflow -c "CREATE DATABASE issueflow_test;"
```

Then run:

```bash
npm run test:e2e
```

### Lint

```bash
npm run lint
```

## 7. Reset Database

To completely reset the database and start fresh:

```bash
docker compose down -v
docker compose up -d
```

The application uses TypeORM with `synchronize: true`, so tables are automatically created/updated on startup.

## 8. Docker / PostgreSQL Notes

- The `compose.yml` uses the official `postgres` image as provided in the assignment skeleton.
- Database schema is managed automatically by TypeORM's `synchronize` mode. In production, you would use migrations instead.
- File attachments are stored in the `./uploads/` directory on disk (excluded from git via `.gitignore`).
- The auto-escalation scheduler runs every minute via `@nestjs/schedule`.
- NestJS version: **11.x** (upgraded from the original 10.x skeleton).
