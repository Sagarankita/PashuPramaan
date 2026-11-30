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
