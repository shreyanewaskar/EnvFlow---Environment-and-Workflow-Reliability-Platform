# EnvFlow

Environment & Workflow Reliability Intelligence Platform.

## Prerequisites

- Node.js 22.14+ and npm
- MongoDB running locally, or a MongoDB connection URI supplied through the backend environment

## Setup

1. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`. Local `NODE_ENV=development` can generate a random process-only JWT key automatically; for stable local sessions, set `JWT_SECRET` to a random secret of at least 32 characters. A `JWT_SECRET` is mandatory outside development. Keep `.env` local and private.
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
| Authentication | `POST /api/auth/register`; `POST /api/auth/login`; `GET /api/auth/me`; `POST /api/auth/logout` |
| Projects | `POST/GET /api/projects`; `GET/PUT/DELETE /api/projects/:projectId` |
| Environments | `POST/GET /api/projects/:projectId/environments`; `DELETE /api/environments/:environmentId` |
| Configuration | `POST/GET /api/environments/:environmentId/config-snapshots`; `POST/GET /api/projects/:projectId/config-comparisons` |
| Workflows | `POST/GET /api/projects/:projectId/workflows`; `GET/PUT/DELETE /api/workflows/:workflowId` |
| Executions | `POST /api/workflows/:workflowId/executions`; `POST /api/executions/:executionId/events`; `GET /api/executions/:executionId`; `GET /api/projects/:projectId/executions` |
| Dashboard | `GET /api/projects/:projectId/dashboard` |
| Alerts | `GET /api/projects/:projectId/alerts`; `PATCH /api/alerts/:alertId/resolve` |
| Requirement Reality Checker | `GET/POST /api/projects/:projectId/requirements`; `GET/PUT/DELETE /api/requirements/:requirementId`; `GET /api/projects/:projectId/requirements/analysis`; `GET /api/projects/:projectId/requirements/report`; `GET /api/projects/:projectId/requirements/report.csv` |
| RRC features | `GET/POST /api/projects/:projectId/features`; `GET/PUT/DELETE /api/features/:featureId`; `GET/PUT /api/requirements/:requirementId/features` |
| RRC test cases | `GET/POST /api/projects/:projectId/test-cases`; `GET/PUT/DELETE /api/test-cases/:testCaseId`; `GET/PUT /api/requirements/:requirementId/test-cases`; `POST/GET /api/test-cases/:testCaseId/executions`; `POST /api/requirements/:requirementId/verify` |

Register or sign in through the web app. The API returns a signed access token; the browser sends it as a Bearer token. Project ownership is assigned from the authenticated account and is never accepted from the request body. Authenticated users can access only their own projects and related resources.

Authentication request shapes are `{ "name": "Alex Morgan", "email": "alex@example.com", "password": "at-least-10-characters" }` for registration and `{ "email": "alex@example.com", "password": "at-least-10-characters" }` for login. Successful responses include `{ "data": { "user": { "id": "...", "name": "...", "email": "...", "role": "member" }, "accessToken": "..." } }`. The web app stores the token for the current browser tab and the API accepts it using `Authorization: Bearer <accessToken>`.

### Example requests

Create a project (send the Bearer token returned by registration or login):

```http
POST /api/projects
Content-Type: application/json

{
   "name": "Checkout Service",
   "description": "Reliability tracking for checkout"
}
```

Example success response:

```json
{
   "data": {
      "_id": "665000000000000000000010",
      "name": "Checkout Service",
      "description": "Reliability tracking for checkout",
      "ownerId": "<authenticated-user-id>",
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

## Requirement Reality Checker

The Requirement Reality Checker (RRC) is a rule-based project traceability module available from the application navigation at **Requirement Reality Checker** (`/requirements`). It helps users track whether project requirements are associated with application features and test cases, record test outcomes, document verification evidence, and review project coverage. It uses user-entered records only; EnvFlow does not inspect source code or automatically execute tests.

### Data architecture

- `Requirement` belongs to a `Project`, has a project-unique `requirementCode`, implementation status, priority, feature ID links, test-case ID links, and optional current verification evidence.
- `Feature` belongs to a `Project` and describes a module or capability. Multiple requirements may link to the same feature.
- `TestCase` belongs to a `Project`, has a project-unique `testCaseCode`, steps, expected result, latest execution status, and last execution time.
- `TestExecution` stores each recorded `PASSED`, `FAILED`, or `NOT_RUN` result, timestamp, note, and recording user. This history supports audit and pass-rate reporting.
- Every linked feature, test case, and verification execution is checked against the requirement's project. The existing project owner and viewer role rules apply. RRC records are removed with their project.

The Requirement document is the authoritative owner of feature and test-case mappings. Removing a feature clears its links. A test case with execution history cannot be deleted, preserving its audit records. Changing a requirement mapping, linked test definition, or linked test execution invalidates affected verification evidence and moves `VERIFIED` requirements back to `IMPLEMENTED`.

### Coverage calculation and classification

For all project requirements, the analysis API returns each metric's numerator, denominator, and percentage. An empty denominator returns `0%`.

- **Implementation coverage:** requirements with `IMPLEMENTED` or `VERIFIED` status / total requirements.
- **Test coverage:** requirements with at least one linked test case / total requirements.
- **Verified coverage:** requirements marked `VERIFIED` with valid current evidence / total requirements.
- **Test pass rate:** passed execution records / all executed `PASSED` and `FAILED` records. `NOT_RUN` is excluded.

Findings are independent, so one requirement may be both unmapped and missing test coverage. **Covered** requires valid verification evidence, at least one feature and test mapping, and no linked test case whose latest result is `FAILED`. **Uncovered** means `NOT_STARTED` with neither a feature nor a test. Other requirements are **partially covered**. Failed test results remain visible even if a requirement has other coverage. A test case link alone never establishes verification.

Verification is an explicit user-recorded action. Manual evidence requires a note and recording account. Test-review evidence also requires at least one passing execution from a test case linked to that requirement. The module does not claim that either method proves source-code behavior.

### Usage

1. Sign in, open **Requirement Reality Checker**, and select an existing project.
2. Add requirements with project-unique IDs and set priority and implementation status.
3. Add application features and test cases, then map them to requirements.
4. Record test outcomes from the test-case view. Use execution history to review recorded results.
5. Mark an implemented requirement verified only after recording manual or test-review evidence.
6. Review dashboard metrics and coverage findings; use Reports to download CSV or print the report.

### RRC API details

- Requirements: `POST/GET /api/projects/:projectId/requirements`; `GET/PUT/DELETE /api/requirements/:requirementId`.
- Features: `POST/GET /api/projects/:projectId/features`; `GET/PUT/DELETE /api/features/:featureId`; replace/list requirement mappings at `PUT/GET /api/requirements/:requirementId/features`.
- Test cases: `POST/GET /api/projects/:projectId/test-cases`; `GET/PUT/DELETE /api/test-cases/:testCaseId`; replace/list mappings at `PUT/GET /api/requirements/:requirementId/test-cases`.
- Test runs: `POST/GET /api/test-cases/:testCaseId/executions` records and lists execution history.
- Verification: `POST /api/requirements/:requirementId/verify` records evidence and sets the requirement to `VERIFIED` after validating the evidence references.
- Analysis and reports: `GET /api/projects/:projectId/requirements/analysis`, `GET /api/projects/:projectId/requirements/report`, and `GET /api/projects/:projectId/requirements/report.csv`.

All endpoints require the existing Bearer authentication and project ownership. Write endpoints reject viewer-role accounts. CSV export quotes fields, doubles embedded quotes, and prefixes spreadsheet-formula-leading values to reduce formula injection risk.

### Security and current scope

- Passwords are hashed with bcrypt before storage; password hashes and session version values are excluded from responses. Registration enforces a 10-character minimum; sign-in and registration are rate-limited.
- The API uses short-lived, signed HS256 bearer tokens. Set a private `JWT_SECRET` with at least 32 characters. Signing out revokes existing tokens for that account. The frontend stores the access token in browser session storage; use HTTPS in deployed environments and protect the client against script injection.
- When `NODE_ENV=development` and no valid `JWT_SECRET` is set, the backend generates a cryptographically random key in memory. All sessions expire when the backend restarts; set a local secret if you need stable sessions. No fallback key is allowed in other environments.
- All application APIs require authentication. Resource access is restricted to the owning account; viewer-role accounts are read-only. Public registration creates member accounts only. Health checks remain public.
- Configuration upload buffers are memory-only; raw file contents are never stored or logged. Only values for an explicit server-side allowlist can be retained, and API responses never include those values.
- Authentication rate limiting uses in-memory counters and is suitable for the single-instance local demo; use a shared store and additional account recovery/verification controls before production deployment.
- MongoDB connection failures are reported without printing connection strings or driver details; the API does not start listening unless the database connection succeeds.

## Project layout

- `frontend/` contains the Vite React application and client-side UI modules.
- `backend/` contains the Express API, MongoDB configuration, and backend tests.
- `docs/` contains project requirements and planning documents.

Real `.env` files are ignored by Git. Only `.env.example` templates should be committed. Never place real configuration secrets in source files or logs.
