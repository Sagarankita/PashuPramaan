"""Passport persistence checks using an isolated SQLite dispatch table."""
import os
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

with patch.dict(os.environ, {"DATABASE_URL": "sqlite://"}):
    from app.api import farmer
    from app.models import FarmerDispatch, Farm, DispatchStatus, ProductType
    from app.supabase_passports import PassportWriteError, update_latest_unverified

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session


class DispatchPassportTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://")
        FarmerDispatch.__table__.create(self.engine)
        self.db = Session(self.engine)
        self.dispatch_id = "DSP-TEST01"
        self.db.add(FarmerDispatch(
            id=self.dispatch_id, farmId="farm-test", animalId="MP-105",
            product=ProductType.MILK, dateLabel="Today", status=DispatchStatus.CLEARED,
        ))
        self.db.commit()
        self.environment = patch.dict(os.environ, {"VERIFY_PUBLIC_BASE_URL": "https://verify.example.test/"})
        self.environment.start()

    def tearDown(self):
        self.environment.stop()
        self.db.close()
        self.engine.dispose()

    def issue(self, publisher):
        original_query = self.db.query
        farm_query = MagicMock()
        farm_query.filter_by.return_value.first.return_value = SimpleNamespace(id="farm-test", name="Test Farm")
        def query(model):
            return farm_query if model is Farm else original_query(model)
        safety = {"eligible": True, "lab_assay": {"available": True},
                  "withdrawal": {"status": "cleared"}, "mrl": {"status": "within_limit"},
                  "prescription": {"signed": True}}
        with patch.object(self.db, "query", side_effect=query), \
             patch.object(farmer, "check_safety", return_value=safety), \
             patch.object(farmer, "_latest_reported_sample", return_value=object()), \
             patch.object(farmer, "_record_cleared_dispatch", return_value={"dispatch_id": self.dispatch_id, "sample_id": "SMP-TEST", "product_type": ProductType.MILK}), \
             patch("app.supabase_passports.assemble_row", return_value={}), \
             patch("app.supabase_passports.upsert_passport", side_effect=publisher):
            return farmer.issue_passport(farmer.PassportIssueReq(product="Milk", animal_ids=["MP-105"]), self.db, SimpleNamespace(id="test-user"))

    def test_reopening_in_a_new_session_returns_the_exact_published_passport(self):
        issued = self.issue(lambda row: None)
        self.db.close()
        self.db = Session(self.engine)
        detail = farmer.get_dispatch_detail(self.dispatch_id, self.db)
        self.assertEqual(detail["passport_id"], issued["passport_id"])
        self.assertEqual(detail["qr_data"], issued["qr_verify_url"])
        self.assertTrue(detail["qr_data"].startswith("https://verify.example.test/verify/PP-2026-"))

    def test_legacy_dispatch_has_no_fabricated_passport(self):
        detail = farmer.get_dispatch_detail(self.dispatch_id, self.db)
        self.assertIsNone(detail["passport_id"])
        self.assertIsNone(detail["qr_data"])

    def test_failed_publication_does_not_save_a_nonexistent_passport(self):
        with self.assertRaises(HTTPException) as error:
            self.issue(PassportWriteError("test failure"))
        self.assertEqual(error.exception.status_code, 502)
        self.db.expire_all()
        self.assertIsNone(self.db.get(FarmerDispatch, self.dispatch_id).passportId)

    def test_lab_update_targets_the_dispatch_passport_when_same_animal_has_other_lots(self):
        client = MagicMock()
        table = client.table.return_value
        query = table.select.return_value
        query.eq.return_value = query
        query.ilike.return_value = query
        query.order.return_value = query
        query.limit.return_value = query
        query.execute.return_value.data = [{"id": "PP-EXACT", "health_ledger": [], "vet_signatures": {}}]
        with patch("app.supabase_passports._client", return_value=client):
            update_latest_unverified("MP-105", "Milk", is_verified=True, lab_results={}, safety={}, extra_timeline=[], passport_id="PP-EXACT")
        query.eq.assert_any_call("id", "PP-EXACT")
        table.update.return_value.eq.assert_called_once_with("id", "PP-EXACT")


if __name__ == "__main__":
    unittest.main()
