"""Run once per demo database: python -m app.seed_demo.

Adds only missing lab/admin demo users. Farmer/vet data comes from app.seed.
"""
from app.database import SessionLocal
from app.demo_accounts import seed_demo_staff


def main():
    with SessionLocal() as db:
        seed_demo_staff(db)
    print("Demo staff accounts are ready. Existing accounts were left unchanged.")


if __name__ == "__main__":
    main()
