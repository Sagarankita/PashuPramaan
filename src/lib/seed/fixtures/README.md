# FastAPI adapter test fixtures

`fastapi-responses.json` contains read-only responses captured from the local
FastAPI service against its seeded demo database. Keys are endpoint paths.
These fixtures are test inputs only; production adapters never import them.

The seed adapter tests mock `fetch` and the login token. They do not contact a
running API or rely on a developer's database, clock or browser session.

The integrated backend differs from the former in-memory projections:

- `/farmer/animals` separates `species` from production `type` and returns
  explicit care statuses. Overview counts must use those records, not the
  larger illustrative herd totals in the frontend seed store.
- `/vet/prescriptions` includes uppercase `status`; `/vet/dashboard` contains
  `attention_items`, not an embedded prescriptions collection.
- `/farmer/dispatch` excludes short legacy seed IDs; the detail endpoint can
  still return them. Missing MRL measurements remain `null`.
- `/lab/reports` returns `{ summary, items }`, even when there are no reports.

Refresh snapshots only from a disposable seeded demo database. Do not replace
missing laboratory measurements or manufacture verification outcomes to make
tests pass.
