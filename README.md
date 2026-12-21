# EnvFlow

**Compare environment configurations, monitor workflow executions, and investigate failures—without exposing secret values.**

Live demo / video: **[Add demo link]**

## Table of Contents

- [Description](#description)
- [Features](#features)
- [Technologies Used](#technologies-used)
- [Architecture](#architecture)
- [Setup and Installation](#setup-and-installation)
- [Running the Application](#running-the-application)
- [Screenshots](#screenshots)
- [Testing](#testing)
- [AI Development Experience](#ai-development-experience)
- [Known Limitations](#known-limitations)
- [Author](#author)

## Description

Production failures can be caused by small differences between environments, such as a missing or extra configuration key. When a workflow fails, it can also be difficult to determine whether an environment difference is relevant.

EnvFlow is a project-scoped environment and workflow reliability application. It helps teams compare configuration structure, record workflow executions, investigate possible correlations, and track requirements and test coverage. Correlations are investigation leads—not proof of causation. Project data is isolated by authenticated ownership.

## Features

### Authentication and authorization

- User registration and login with signed, short-lived JWT access tokens.
- Protected API routes and project ownership checks.
- Viewer roles are read-only; public registration creates member accounts.

### Environment configuration management

- Create project environments and upload `.env` configuration files.
- Compare configuration keys across environment snapshots and view missing, extra, matching, different, or un-compared entries.
- Sensitive values are discarded; only explicitly approved, non-sensitive values may be retained for comparison.
- Uploaded files are processed in memory, limited to 1 MB, and never executed or written to disk.

### Workflow monitoring

- Create and version workflow definitions.
- Record workflow executions and step events, including successful and failed outcomes.
- Inspect execution timelines and identify overdue running executions.
- Generate alerts for stuck executions.

### Risk correlation and investigations

- Surface configuration differences alongside workflow failures as possible risk correlations.
- Treat correlations as leads for human review, not confirmed causes.
- Create investigations, associate executions, record findings, update status, and add resolution details.

### Requirement Reality Checker (RRC)

- Create requirements, map them to reusable project features and test cases, and record test execution history.
- Calculate implementation, test, verified coverage, and test pass-rate metrics.
- Flag unmapped requirements, missing or untested cases, pending verification, and failed test results.
- Record explicit manual or test-review verification evidence; invalidate it when relevant requirement, mapping, test-definition, or result data changes.
- Export a CSV report or print a coverage report.
- RRC analysis is based on user-entered information. It does not inspect source code or execute test suites.

## Technologies Used

| Layer | Technology |
| --- | --- |
| Database | MongoDB, Mongoose |
| Backend | Node.js, Express.js |
| Frontend | React, Vite, Tailwind CSS, React Router |
| HTTP client | Axios |
| Authentication | bcryptjs password hashing, signed JWT bearer tokens |
| Validation | Zod |
| Testing | Jest, Supertest, React Testing Library |
| Development tools | npm, ESLint, browser-based manual checks |

## Architecture

EnvFlow is a three-tier application. The backend uses a routes → middleware → controllers → services → models structure.

```text
React + Tailwind + Axios
          │
          │ JSON REST API
          ▼
Express routes → authentication / authorization / validation
          │
          ▼
Controllers → services → Mongoose models
          │
          ▼
       MongoDB
```

### Repository layout

```text
EnvFlow/
├── backend/
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── validators/
│   └── tests/
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       └── services/        # Shared Axios client and API modules
├── docs/                    # Charter, context, and requirements
└── README.md
```

## Setup and Installation

### Prerequisites

- Node.js 22.14 or newer and npm.
- MongoDB running locally or a MongoDB Atlas connection URI.
- Git.

### 1. Clone the repository

```sh
git clone https://github.com/shreyanewaskar/EnvFlow---Environment-and-Workflow-Reliability-Platform.git
cd EnvFlow---Environment-and-Workflow-Reliability-Platform
```

### 2. Install dependencies

```sh
cd backend && npm ci
cd ../frontend && npm ci
```

### 3. Configure environment variables

Copy the example files (`backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env.local`) and set local values. In PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

Set these variables in the backend `.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/envflow
JWT_SECRET=
```

Set the frontend API URL in `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:5000/api
```

In development, the API can generate a process-only JWT secret when `JWT_SECRET` is empty; sessions will expire when the backend restarts. Set a private secret of at least 32 characters for stable local sessions. Never commit `.env` files or put backend secrets in `VITE_*` variables. The example templates contain no credentials.

### Production configuration

Configure variables in the hosting platforms, not in source files:

- **Vercel frontend:** `VITE_API_URL=https://<your-render-service>.onrender.com/api`
- **Render backend:** `CLIENT_URL=https://<your-actual-vercel-domain>.vercel.app`, `NODE_ENV=production`, `MONGODB_URI=<private MongoDB URI>`, and `JWT_SECRET=<private random secret of at least 32 characters>`.
- Render supplies `PORT`. `CLIENT_URL` accepts multiple exact frontend origins separated by commas. Set it to the real Vercel domain; do not use `*`.

Vite embeds `VITE_API_URL` into the frontend build, so redeploy the frontend after changing it. Enable Atlas network access for the backend host. Use HTTPS for deployed sites.

## Running the Application

Run the API and frontend in separate terminals from the repository root:

```sh
cd backend
npm run dev
```

```sh
cd frontend
npm run dev
```

Open the Vite URL printed in the frontend terminal (normally `http://localhost:5173`). The API health check is at `http://localhost:5000/api/health`.

The frontend uses the shared Axios client configured with `VITE_API_URL`. The API allows configured `CLIENT_URL` origins; development mode also permits localhost origins on alternate ports so Vite's fallback port works. Production uses only the configured origin allowlist. CORS is registered before API routes and enables credentials.

## Screenshots

Screenshots and a hosted demo have not yet been added. Add project-owned images under `docs/screenshots/` and link them here when available. Suggested views: login, dashboard, environment comparison, workflow executions, investigations, and the Requirement Reality Checker.

Live demo / video: **[Add demo link]**

## Testing

Run the backend tests:

```sh
cd backend
npm test
```

Run the frontend tests, lint, and production build:

```sh
cd frontend
npm test
npm run lint
npm run build
```

The test suites cover API authentication and validation, configuration parsing and safe comparisons, workflow monitoring and correlation logic, RRC models/services/analysis/reporting, and frontend pages. The backend suite uses Jest and Supertest; frontend UI tests use Jest and React Testing Library. A live MongoDB-backed end-to-end deployment test is not part of these automated suites.

## AI Development Experience

An AI coding assistant in VS Code was used to support codebase exploration, design discussions, implementation, debugging, and test creation. Changes were checked against the existing project structure and validated with the automated test suites, lint, and production build. AI output was treated as a draft to review and verify, not as a substitute for understanding or testing the application.

## Known Limitations

- Configuration/workflow correlations are heuristic investigation leads; they do not prove a configuration difference caused a failure.
- EnvFlow records workflow and test information but does not execute application workflows or test suites itself.
- RRC coverage and verification rely on records entered by project users; the application does not verify source-code behavior.
- Authentication rate limiting uses in-memory counters, suitable for a single-instance demo but not a horizontally scaled production deployment without a shared store.
- Account recovery and email verification are not implemented.
- Hosted demo and screenshot links are pending.

## Author

**Shreya Newaskar**

## Security

Passwords are hashed with bcryptjs. Access tokens are signed using HS256 and expire after eight hours; logout revokes sessions for the account. Authenticated users can access only their own project resources, and viewer-role accounts cannot write. Configuration upload values are not logged or persisted raw; sensitive values are discarded and only explicitly allowlisted safe values may be retained. Keep MongoDB credentials and `JWT_SECRET` private, rotate any credentials that have been exposed, and configure secrets only in backend hosting environment settings.
