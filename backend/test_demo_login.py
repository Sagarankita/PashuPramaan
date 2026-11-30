"""Isolated demo-login checks. No local or hosted PostgreSQL is contacted.

Run from backend: .venv/bin/python -m unittest test_demo_login -v
"""
import os
import unittest
from unittest.mock import patch

# Model imports construct the default engine but tests always use their own SQLite DB.
with patch.dict(os.environ, {"DATABASE_URL": "sqlite://"}):
    from app.api.auth import router
    from app.api.deps import get_db
    from app.demo_accounts import DEMO_ACCOUNTS, seed_demo_staff
    from app.models import User, UserRole

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool


class DemoLoginTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        User.__table__.create(self.engine)
        self.db = Session(self.engine)
        for username, role, name in DEMO_ACCOUNTS.values():
            self.db.add(User(username=username, role=role, fullName=name, passwordHash="test_only"))
        self.db.commit()
        app = FastAPI()
        app.include_router(router, prefix="/api/auth")
        app.dependency_overrides[get_db] = lambda: self.db
        self.client = TestClient(app)
        self.flag = patch.dict(os.environ, {"DEMO_LOGIN_ENABLED": "true"})
        self.flag.start()

    def tearDown(self):
        self.flag.stop()
        self.client.close()
        self.db.close()
        self.engine.dispose()

    def test_each_role_receives_its_own_account(self):
        for role, (username, expected_role, _) in DEMO_ACCOUNTS.items():
            with self.subTest(role=role):
                response = self.client.post("/api/auth/demo", json={"role": role})
                self.assertEqual(response.status_code, 200)
                user = self.db.query(User).filter_by(username=username).one()
                self.assertEqual(response.json(), {"token": f"{user.id}:{expected_role.value}", "role": role})

    def test_disabled_by_default(self):
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(self.client.post("/api/auth/demo", json={"role": "farmer"}).status_code, 403)

    def test_false_flag_disables_demo(self):
        with patch.dict(os.environ, {"DEMO_LOGIN_ENABLED": "false"}):
            self.assertEqual(self.client.post("/api/auth/demo", json={"role": "farmer"}).status_code, 403)

    def test_unknown_role_rejected(self):
        self.assertEqual(self.client.post("/api/auth/demo", json={"role": "owner"}).status_code, 422)

    def test_missing_account_does_not_fall_back(self):
        self.db.query(User).filter_by(username="demo_lab").delete()
        self.db.commit()
        self.assertEqual(self.client.post("/api/auth/demo", json={"role": "lab"}).status_code, 503)

    def test_wrong_account_role_does_not_fall_back(self):
        user = self.db.query(User).filter_by(username="demo_admin").one()
        user.role = UserRole.FARMER
        self.db.commit()
        self.assertEqual(self.client.post("/api/auth/demo", json={"role": "admin"}).status_code, 503)

    def test_staff_seed_is_additive_and_repeatable(self):
        self.db.query(User).filter_by(username="demo_lab").delete()
        self.db.commit()
        seed_demo_staff(self.db)
        seed_demo_staff(self.db)
        self.assertEqual(self.db.query(User).count(), 4)
        admin = self.db.query(User).filter_by(username="demo_admin").one()
        self.assertEqual(admin.passwordHash, "test_only")
        self.assertEqual(self.db.query(User).filter_by(username="demo_lab").one().role, UserRole.LAB_TECHNICIAN)

    def test_existing_login_still_works_with_demo_disabled(self):
        with patch.dict(os.environ, {"DEMO_LOGIN_ENABLED": "false"}):
            response = self.client.post("/api/auth/login", json={"username": "farmer1", "password": "demo", "role": "farmer"})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["token"].endswith(":FARMER"))


if __name__ == "__main__":
    unittest.main()
