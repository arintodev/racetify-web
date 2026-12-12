# Admin Jobs — Type Filter + Bulk Retry (as built)

- **Date:** 2026-12-12
- **Scope:** `apps/app` admin jobs console only. No API, contract, or schema changes.
- **Surface:** `app/admin/jobs/page.tsx`

## 1. Job type filter

- A **Job type** dropdown sits next to the status filter and feeds the list's `type` query
  parameter, which `GET /v1/admin/jobs` already supported.
- Options are built from the existing `GET /v1/admin/jobs/stats` response (`AdminJobTypeStatsDto`)
  so the dropdown lists the types the platform actually has, sorted alphabetically, with an
  **All job types** entry. The stats query is already loaded for the "Jobs by type" card.
- The type is part of the React Query key. Changing it resets the cursor pager and clears any
  selected rows, like the status filter does.

## 2. Bulk retry of failed jobs

- The job table gained a leading checkbox column. Only `failed` rows get a checkbox; the header
  checkbox selects or clears every failed job on the current page and shows an indeterminate state
  when only some are selected.
- With one or more rows selected, the filter toolbar shows "N selected", **Retry selected**, and
  **Clear**. Bulk retry calls the existing `POST /v1/admin/jobs/{jobId}/retry` once per job in
  parallel (`Promise.allSettled`) and reports:
  - all succeeded → success toast ("Job re-queued" / "N jobs re-queued");
  - some failed → warning toast with both counts, keeping the failed rows selected;
  - all failed → error toast.
- Successful retries are removed from the selection and the `["admin", "jobs"]` queries are
  invalidated so the table and stats refresh. The single-row Retry action also removes that job
  from the selection.
- Selection is cleared when the status or type filter changes and when paging forward or back, so
  a bulk action never targets rows that are no longer on screen.

## 3. Files

Modified:

- `apps/app/app/admin/jobs/page.tsx`

## 4. Verification

- `pnpm --filter app typecheck` — passes.
- `pnpm --filter app lint` — passes.
- Prettier check on the changed file — passes.
- Not performed: live round-trip against a running API. Manual check should filter by type, select
  a mix of failed and non-failed rows (only failed ones selectable), retry several jobs, and confirm
  successes leave the selection while `409 job_not_retryable` failures stay selected.

## 5. Follow-ups / deferred

- Bulk retry is a client-side loop; there is no batch endpoint. Up to 25 jobs (one page) are
  retried per click.
- Selection is page-scoped and cleared on navigation.
- The page gates on `system:jobs:view` only; the API enforces `system:jobs:retry` on each call, so
  a view-only admin sees the retry actions and gets an error toast.
