# Synthetic demo fixtures

These files contain fictional `.invalid` endpoints and clearly marked demo credentials. They are for local testing only; never deploy them. The application must retain only key metadata and explicitly allowlisted safe values. Sensitive values in the `.env` fixtures are present only to exercise redaction.

## Configuration comparison

Create a local EnvFlow project and Development, Staging, and Production environments, then upload the matching `.env` files through the Environment Analyzer. Compare Development with Production. The fixture is designed to produce seven findings: four allowlisted safe-value mismatches, the missing `INVENTORY_SYNC_ENABLED` key, and presence-only differences for `DB_PASSWORD` and `PAYMENT_WEBHOOK_SECRET`. `NODE_ENV`, `PORT`, and `INVENTORY_SERVICE_URL` are deliberately not value-comparable. No credential value should appear in an API response, persisted record, log, or screenshot.

## Workflow demo

Create the workflow from `place-order.workflow.json` (its one-minute timeout is 60 seconds). Create a separate execution for each case in `execution-scenarios.json`, then submit that case's events in order. The API accepts both canonical `stepId`/`status`/`timestamp`/`message` fields and the demo aliases `stepKey`/`eventType`/`occurredAt`/`safeMessage`. To demonstrate a stuck execution, allow at least 60 seconds after the last event and trigger the app's normal execution refresh/check. A failed Shipping step has no matching shipping configuration key in this fixture and should therefore produce no configuration correlation.

## Manual validation

The edge-case payloads and expected outcomes are listed in `execution-scenarios.json`: unknown step returns HTTP 400; replaying the same event ID is idempotent; empty and duplicate-key configuration uploads are rejected; and `.exe` uploads are rejected. Use synthetic values only. These fixtures do not automatically create or overwrite database records.
