# EnvFlow

Environment & Workflow Reliability Intelligence Platform.

## Prerequisites

- Node.js 22.14+ and npm
- MongoDB running locally, or a MongoDB connection URI supplied through the backend environment

## Setup

1. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` for your local MongoDB instance.
2. Optionally copy `frontend/.env.example` to `frontend/.env.local` to override the API base URL.
3. Install dependencies in each application folder:

   ```powershell
   Set-Location backend
   npm install
   Set-Location ../frontend
   npm install
   ```

4. Start the API in one terminal:

   ```powershell
   Set-Location backend
   npm run dev
   ```

5. Start the Vite development server in another terminal:

   ```powershell
   Set-Location frontend
   npm run dev
   ```

The API health endpoint is `http://localhost:5000/api/health`.

## Backend API

JSON endpoints return `{ "data": ... }`. Paginated list endpoints return `{ "data": [...], "pagination": { "page": 1, "limit": 20, "total": 0, "pages": 0 } }`. Errors use `{ "error": { "code": "...", "message": "..." } }`. List endpoints accept `page` (default 1) and `limit` (default 20, maximum 100).

### Endpoint groups

| Area | Routes |
| --- | --- |
| Health | `GET /api/health` |
| Projects | `POST/GET /api/projects`; `GET/PUT/DELETE /api/projects/:projectId` |
| Environments | `POST/GET /api/projects/:projectId/environments`; `DELETE /api/environments/:environmentId` |
| Configuration | `POST/GET /api/environments/:environmentId/config-snapshots`; `POST/GET /api/projects/:projectId/config-comparisons` |
| Workflows | `POST/GET /api/projects/:projectId/workflows`; `GET/PUT/DELETE /api/workflows/:workflowId` |
| Executions | `POST /api/workflows/:workflowId/executions`; `POST /api/executions/:executionId/events`; `GET /api/executions/:executionId`; `GET /api/projects/:projectId/executions` |
| Dashboard | `GET /api/projects/:projectId/dashboard` |
| Alerts | `GET /api/projects/:projectId/alerts`; `PATCH /api/alerts/:alertId/resolve` |

Project creation requires an existing `ownerId` User ObjectId. User registration/authentication endpoints are not part of this phase, so provision users separately for development.

### Example requests

Create a project:

```http
POST /api/projects
Content-Type: application/json

{
   "name": "Checkout Service",
   "description": "Reliability tracking for checkout",
   "ownerId": "665000000000000000000001"
}
```

Example success response:

```json
{
   "data": {
      "_id": "665000000000000000000010",
      "name": "Checkout Service",
      "description": "Reliability tracking for checkout",
      "ownerId": "665000000000000000000001",
      "createdAt": "2026-12-20T10:05:00.000Z",
      "updatedAt": "2026-12-20T10:05:00.000Z"
   }
}
```

Upload a sanitized configuration file using multipart form data, with the file field named `file`:

```sh
curl -X POST http://localhost:5000/api/environments/665000000000000000000020/config-snapshots \
   -F "file=@.env.staging"
```

The API parses the file in memory, stores key metadata and allowlisted non-sensitive values only, and returns configuration key names/flags without values. Uploads are limited to one `.env` file and 1 MB. Uploaded files are never executed or written to disk.

Create a workflow execution and submit a step event:

```http
POST /api/workflows/665000000000000000000050/executions
```

```http
POST /api/executions/665000000000000000000060/events
Content-Type: application/json

{
   "stepId": "validate-order",
   "status": "succeeded",
   "message": "Order validation completed"
}
```

Workflow edits create a new immutable version; executions reference the exact version used. Dashboard reads detect overdue running executions and raise stuck alerts. Investigations and correlations remain leads for review, not confirmed causes.

### Security and current scope

- Password hashes are excluded from normal queries and JSON serialization.
- Configuration upload buffers are memory-only; raw file contents are never stored or logged. Only values for an explicit server-side allowlist can be retained, and API responses never include those values.
- The API currently has no authentication/authorization layer. Do not expose it to untrusted networks until project ownership checks and user authentication are added.
- MongoDB connection failures are reported without printing connection strings or driver details; the API does not start listening unless the database connection succeeds.

## Project layout

- `frontend/` contains the Vite React application and client-side UI modules.
- `backend/` contains the Express API, MongoDB configuration, and backend tests.
- `docs/` contains project requirements and planning documents.

Real `.env` files are ignored by Git. Only `.env.example` templates should be committed. Never place real configuration secrets in source files or logs.
