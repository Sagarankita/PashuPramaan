# One-click demo access

The login page offers Farmer, Veterinarian, Laboratory and Regulator demos below the existing sign-in form and above the account-help links. Each calls `POST /api/auth/demo` with its role and opens the corresponding workspace only after a valid session response. Entering a demo reloads the document to discard any previous session's in-memory cache and pending requests. These are shared sample-data accounts; demo entry does not reset data or make workflows read only.

The new backend endpoint is disabled unless `DEMO_LOGIN_ENABLED=true`. It uses exact role/account mappings and never falls back to another user. This uses the prototype's existing session mechanism and does not add production authentication.

## Local setup

Use a local demo PostgreSQL database already initialized with the existing Alembic migrations and canonical seed. Set `DATABASE_URL` to its connection string, then from `backend` run:

```sh
source .venv/bin/activate
python -m app.seed_demo
DEMO_LOGIN_ENABLED=true uvicorn app.main:app --reload --port 8000
```

`app.seed_demo` adds only missing `demo_lab` and `demo_admin` users. It preserves existing users. The existing farmer (`farmer1`) and vet (`vet_vet-1`) accounts must already be present. Full `python -m app.seed` also includes the new staff seed for fresh installations.

In a separate terminal at the repository root, run `npm run dev` and open `/login`. With the default frontend configuration it connects to `http://localhost:8000`.

## Existing Neon database and Vercel deployment

1. Add the two missing staff accounts to the demo database once. Use `app.seed_demo` with the direct Neon connection as `DATABASE_URL`. The previously initialized Neon database has farmer/vet accounts, but it does not get the new lab/admin accounts merely by deploying code. No schema migration is needed.
2. In the backend Vercel project, set `DEMO_LOGIN_ENABLED=true` for Production. Keep the existing pooled `DATABASE_URL`.
3. Deploy the backend changes and check `/docs` contains `POST /api/auth/demo`. Verify requests for `farmer`, `vet`, `lab` and `admin` each return HTTP 200 and the requested role. Missing/misconfigured accounts return 503; disabled demo access returns 403.
4. Deploy the frontend changes. Keep its `NEXT_PUBLIC_API_URL` pointing to the deployed backend.
5. Test all four buttons from a phone and a private browser window. Returning to `/login` allows another role to be selected.

If both projects deploy automatically from the same branch, publish backend/account changes before publishing the login-page changes. Publishing both simultaneously can briefly show buttons before the backend is ready. The buttons show an error instead of entering the wrong workspace if that happens.

Do not commit `backend/.env.neon`, put its connection string in frontend variables, or seed/update a real clinical database for this demonstration. The repo changes do not enable demo access or modify hosted Neon automatically.

## Validation

From the repo root:

```sh
npm test
npx tsc --noEmit
npm run build
```

From `backend`:

```sh
.venv/bin/python -m unittest test_demo_login -v
```

The backend tests use an isolated in-memory SQLite user table. They do not contact Neon or mutate clinical data.

## Hosted dispatch and QR demonstration

The hosted applications are separate Vercel projects:

- Main workspace: `https://pashu-pramaan.vercel.app`
- FastAPI backend: `https://pashupramaan-api.vercel.app`
- Public QR verifier: `https://pashu-pramaan-verifier.vercel.app` (root directory `pashu-verifier`).

Deploying code and entering a demo account do not populate the hosted database. After the base migrations and canonical seed have been applied to a dedicated demo database, run `python -m app.seed_lots` from `backend` with that database's `DATABASE_URL`. It adds missing records by ID: 11 released lots, three awaiting lab receipt, one blocked lot, and four animals/flocks. `app.seed_demo` only adds staff accounts. The lot seed was applied to the hosted Neon demo database on 2026-12-04; the live API then returned 15 farmer dispatches and 23 lab samples, before additional passport checks created demonstration dispatches.

The backend needs `SUPABASE_URL` and the secret `SUPABASE_SERVICE_ROLE_KEY` for the passport Supabase project, plus `VERIFY_PUBLIC_BASE_URL=https://pashu-pramaan-verifier.vercel.app`. The verifier needs that same project's `NEXT_PUBLIC_SUPABASE_URL` and public `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Store these in their respective Vercel projects and redeploy after changes. Never put the service role key in the verifier. A Supabase database URL or a laptop's private network address is not a public verifier website URL.

For a released-lot check, enter Farmer Demo, start a Milk dispatch for MP-105, and generate a passport. The QR must open `/verify/<passport_id>` on the public verifier and display the matching record. For the lab workflow, the seeded awaiting lots are `MLK-2026-00187` (MP-110), `MEAT-2026-00112` (MP-121), and `EGG-2026-00301` (FLK-SKD-01). Old QR images retain the address encoded when they were generated; generate a new passport after correcting the public base URL.

Saved dispatch QRs require Alembic revision `4b7f26a901de`: run `alembic upgrade head` against the demo database before deploying the backend that uses `FarmerDispatch.passportId`. Generation records the actual ID only after Supabase publication succeeds. Dispatch details return that ID and a URL built from `VERIFY_PUBLIC_BASE_URL`; the modal renders a scannable QR and an Open public passport link, including for passports awaiting lab release. Lab verification uses the saved ID to update the correct passport when an animal has multiple lots. Legacy rows without a verified mapping show an explicit no-passport message. Do not infer passport IDs from dispatch IDs or associate old rows by animal alone.

Regression checks: from `backend`, run `.venv/bin/python -m unittest test_dispatch_passport test_demo_login -v`; from the repo root run `npm test`, `npx tsc --noEmit`, and `npm run build`. The passport persistence tests use an isolated SQLite dispatch table and a mocked Supabase publisher.
