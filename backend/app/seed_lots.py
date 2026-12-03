"""Milk, meat and egg lots for Shree Krishna Dairy, from treatment to lab release.

Run against any initialised database (local Postgres or Neon):

    python -m app.seed_lots

Safe to run repeatedly: rows are matched by id and only missing ones are added.
Also called at the end of ``python -m app.seed``.

What it adds
------------
Animals on the farmer's roster, each with a signed prescription and a completed
course (withdrawal long over):

    MP-121      Sirohi goat (meat)          Oxytetracycline LA   -> awaiting lab
    MP-122      Black Bengal goat (meat)    Ivermectin           -> released lot
    FLK-SKD-01  White Leghorn layers (eggs) Enrofloxacin         -> awaiting lab
    FLK-SKD-02  BV-300 layers (eggs)        Amoxicillin          -> released lot
    MP-110      Gir cow (milk, existing)                         -> awaiting lab
    MP-105      Sahiwal cow (milk, existing)                     -> released lot

Lab samples awaiting receipt (one per product) can be taken through
Receive -> three tests -> Submit -> Release. Released lots already carry a
passing three-test record and report, so the farmer safety check for MP-105,
MP-122 and FLK-SKD-02 shows "Within limit" straight away.
"""
from __future__ import annotations

import hashlib
from datetime import datetime

from sqlalchemy import text

from app.database import SessionLocal, engine
from app.models import (
    Animal,
    AwareClass,
    CareStatus,
    DispatchStatus,
    FarmerDispatch,
    LabReport,
    LabSample,
    LabStage,
    LabTest,
    LabTestState,
    Prescription,
    PrescriptionStatus,
    ProductType,
    Species,
    Treatment,
    TreatmentPhase,
)

FARM_ID = "farm-shree-krishna-dairy"
FARM_NAME = "Shree Krishna Dairy"
VET_ID = "vet-1"
VET_NAME = "Dr. Bankey"

ANIMALS = [
    dict(id="MP-121", species=Species.GOAT, isFlock=False, breed="Sirohi", sex="Male",
         dateOfBirth=datetime(2025, 3, 14), productionType="Meat",
         registeredOn=datetime(2025, 4, 2)),
    dict(id="MP-122", species=Species.GOAT, isFlock=False, breed="Black Bengal", sex="Male",
         dateOfBirth=datetime(2025, 1, 20), productionType="Meat",
         registeredOn=datetime(2025, 2, 11)),
    dict(id="FLK-SKD-01", species=Species.POULTRY, isFlock=True, breed="White Leghorn",
         sex="Female", dateOfBirth=datetime(2026, 3, 1), productionType="Layer",
         registeredOn=datetime(2026, 3, 4)),
    dict(id="FLK-SKD-02", species=Species.POULTRY, isFlock=True, breed="BV-300",
         sex="Female", dateOfBirth=datetime(2026, 2, 8), productionType="Layer",
         registeredOn=datetime(2026, 2, 12)),
]

# (rx id, treatment id, animal, diagnosis, drug, aware, route, dose, frequency,
#  duration, administered on)
COURSES = [
    ("Rx-214", "trt-21", "MP-121", "Foot rot", "Oxytetracycline LA", AwareClass.ACCESS,
     "Intramuscular", "20 mg/kg", "Single dose", "1 day", datetime(2026, 10, 9, 8, 30)),
    ("Rx-215", "trt-22", "MP-122", "Gastrointestinal nematodes", "Ivermectin", AwareClass.ACCESS,
     "Subcutaneous", "0.2 mg/kg", "Single dose", "1 day", datetime(2026, 9, 18, 9, 15)),
    ("Rx-216", "trt-23", "FLK-SKD-01", "Colibacillosis", "Enrofloxacin", AwareClass.WATCH,
     "Drinking water", "10 mg/kg", "Once daily", "5 days", datetime(2026, 10, 27, 7, 0)),
    ("Rx-217", "trt-24", "FLK-SKD-02", "Infectious coryza", "Amoxicillin", AwareClass.ACCESS,
     "Drinking water", "15 mg/kg", "Twice daily", "5 days", datetime(2026, 10, 6, 7, 30)),
]

# Lots the lab has already released with a passing record.
RELEASED = [
    dict(dispatchId="MLK-2026-00179", sampleId="LAB-MLK-01031", product=ProductType.MILK,
         productSub="Raw milk", productLabel="Raw Milk", animalId="MP-105", quantity="240 L",
         scheduledFor="26 Nov 2026", receivedOn=datetime(2026, 11, 26, 10, 40),
         verifiedOn=datetime(2026, 11, 27, 16, 5), condition="Acceptable",
         temperature="4.1°C", container="Sealed",
         tests=[("Product Quality", ["Fat", "SNF", "Acidity", "Adulteration"], "4.6 %"),
                ("Microbiological Safety", ["Standard Plate Count", "Coliform screening", "Pathogen screen"], "38000 cfu/ml"),
                ("Antimicrobial Residue", ["Beta-lactam", "Targeted residue analysis"], "0.012 ppm")],
         mrlDrug="Beta-lactams (as amoxicillin)", mrlMeasured=0.012,
         withdrawalDrug="None in last 60 days", administered="—", completed="—"),
    dict(dispatchId="MEAT-2026-00108", sampleId="LAB-MT-00527", product=ProductType.MEAT,
         productSub="Chevon", productLabel="Goat Meat (Chevon)", animalId="MP-122",
         quantity="1 carcass (14 kg)", scheduledFor="24 Nov 2026",
         receivedOn=datetime(2026, 11, 24, 9, 55), verifiedOn=datetime(2026, 11, 25, 17, 20),
         condition="Acceptable", temperature="2.8°C", container="Sealed",
         tests=[("Product Quality", ["pH", "Colour", "Odour", "Texture"], "5.8 pH"),
                ("Microbiological Safety", ["Aerobic plate count", "E. coli", "Salmonella"], "210000 cfu/g"),
                ("Antimicrobial Residue", ["Macrocyclic lactones", "Targeted residue analysis"], "0.004 ppm")],
         mrlDrug="Ivermectin", mrlMeasured=0.004,
         withdrawalDrug="Ivermectin", administered="18 Sep 2026", completed="22 Oct 2026"),
    dict(dispatchId="EGG-2026-00294", sampleId="LAB-EGG-01196", product=ProductType.EGGS,
         productSub="Table eggs", productLabel="Table Eggs", animalId="FLK-SKD-02",
         quantity="30 dozen", scheduledFor="28 Nov 2026",
         receivedOn=datetime(2026, 11, 28, 11, 10), verifiedOn=datetime(2026, 11, 29, 15, 45),
         condition="Acceptable", temperature="9.5°C", container="Intact trays",
         tests=[("Product Quality", ["Haugh unit", "Shell integrity", "Yolk colour"], "78 HU"),
                ("Microbiological Safety", ["Total plate count", "Salmonella"], "4200 cfu/g"),
                ("Antimicrobial Residue", ["Beta-lactam", "Targeted residue analysis"], "0.003 ppm")],
         mrlDrug="Amoxicillin", mrlMeasured=0.003,
         withdrawalDrug="Amoxicillin", administered="06 Oct 2026", completed="16 Oct 2026"),
]


def _milk_lot(n, sample_no, animal_id, litres, day, fat, spc, residue, drug="Beta-lactams (as amoxicillin)"):
    return dict(
        dispatchId=f"MLK-2026-{n:05d}", sampleId=f"LAB-MLK-{sample_no:05d}", product=ProductType.MILK,
        productSub="Raw milk", productLabel="Raw Milk", animalId=animal_id, quantity=f"{litres} L",
        scheduledFor=f"{day:02d} Nov 2026", receivedOn=datetime(2026, 11, day, 10, 15),
        verifiedOn=datetime(2026, 11, day + 1, 15, 30), condition="Acceptable",
        temperature="4.0°C", container="Sealed",
        tests=[("Product Quality", ["Fat", "SNF", "Acidity", "Adulteration"], f"{fat} %"),
               ("Microbiological Safety", ["Standard Plate Count", "Coliform screening", "Pathogen screen"], f"{spc} cfu/ml"),
               ("Antimicrobial Residue", ["Beta-lactam", "Targeted residue analysis"], f"{residue} ppm")],
        mrlDrug=drug, mrlMeasured=residue,
        withdrawalDrug="None in last 60 days", administered="—", completed="—",
    )


# Rest of the milking herd, each with a released lot from the last fortnight.
RELEASED += [
    _milk_lot(171, 1019, "MP-106", 310, 19, 7.1, 41000, 0.009),
    _milk_lot(172, 1020, "MP-107", 295, 19, 6.8, 36000, 0.011),
    _milk_lot(174, 1023, "MP-109", 280, 21, 7.4, 47000, 0.015),
    _milk_lot(175, 1025, "MP-112", 300, 22, 6.9, 29000, 0.008),
    _milk_lot(176, 1026, "MP-118", 230, 23, 4.3, 44000, 0.014),
    _milk_lot(177, 1028, "MP-108", 40, 24, 4.9, 33000, 0.006),
    _milk_lot(178, 1029, "MP-111", 35, 25, 5.2, 31000, 0.010),
    _milk_lot(180, 1033, "MP-104", 270, 27, 7.0, 39000, 0.021, drug="Oxytetracycline"),
]

# One lot held back: residue above the limit.
EXCEEDED = [
    _milk_lot(173, 1022, "MP-088", 260, 20, 6.6, 51000, 0.18, drug="Oxytetracycline"),
]


# Lots waiting at the lab, one per product.
AWAITING = [
    dict(dispatchId="MLK-2026-00187", sampleId="LAB-MLK-01046", product=ProductType.MILK,
         productSub="Raw milk", productLabel="Raw Milk", animalId="MP-110", quantity="260 L",
         scheduledFor="03 Dec 2026", priority="Standard"),
    dict(dispatchId="MEAT-2026-00112", sampleId="LAB-MT-00533", product=ProductType.MEAT,
         productSub="Chevon", productLabel="Goat Meat (Chevon)", animalId="MP-121",
         quantity="1 carcass (16 kg)", scheduledFor="03 Dec 2026", priority="MEDIUM"),
    dict(dispatchId="EGG-2026-00301", sampleId="LAB-EGG-01207", product=ProductType.EGGS,
         productSub="Table eggs", productLabel="Table Eggs", animalId="FLK-SKD-01",
         quantity="30 dozen", scheduledFor="03 Dec 2026", priority="MEDIUM"),
]

RESIDUE_LIMIT = 0.10


def ensure_lab_pending_enum() -> None:
    """Older databases were created before LAB_PENDING joined dispatch_status_enum."""
    if engine.dialect.name != "postgresql":
        return
    with engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
        conn.execute(text("ALTER TYPE dispatch_status_enum ADD VALUE IF NOT EXISTS 'LAB_PENDING'"))


def _add_animals(db) -> None:
    for spec in ANIMALS:
        if db.get(Animal, spec["id"]) is None:
            db.add(Animal(farmId=FARM_ID, careStatus=CareStatus.HEALTHY,
                          onFarmerRoster=True, followUpDue=False, **spec))
    for animal_id in ("MP-105", "MP-110"):
        animal = db.get(Animal, animal_id)
        if animal is not None and animal.careStatus is None:
            animal.careStatus = CareStatus.HEALTHY
    db.flush()


def _add_courses(db) -> None:
    for rx_id, trt_id, animal_id, diagnosis, drug, aware, route, dose, freq, duration, given in COURSES:
        if db.get(Prescription, rx_id) is None:
            db.add(Prescription(
                id=rx_id, farmId=FARM_ID, animalId=animal_id, vetId=VET_ID,
                diagnosis=diagnosis, status=PrescriptionStatus.SIGNED, aware=aware, cia=False,
                drug=drug, route=route, dose=dose, frequency=freq, duration=duration,
                reason=diagnosis, dateLabel=given.strftime("%d %b"),
                stewardshipGuidance=[], signedBy=VET_NAME, signedAt=given,
                signatureRef=f"Signed · {hashlib.sha1(rx_id.encode()).hexdigest()[:8].upper()}",
            ))
            db.flush()
        if db.get(Treatment, trt_id) is None:
            db.add(Treatment(
                id=trt_id, animalId=animal_id, farmId=FARM_ID, prescriptionId=rx_id,
                drug=drug, route=route, dosage=dose,
                administeredLabel=given.strftime("%d %b %Y · %I:%M %p"), administeredOn=given,
                phase=TreatmentPhase.COMPLETED, signed=True, emergency=False, reason=diagnosis,
            ))
    db.flush()


def _sample(spec: dict, stage: LabStage) -> LabSample:
    return LabSample(
        dispatchId=spec["dispatchId"], sampleId=spec["sampleId"], product=spec["product"],
        productSub=spec["productSub"], productLabel=spec["productLabel"], farmId=FARM_ID,
        animalId=spec["animalId"], sourceName=FARM_NAME, quantity=spec["quantity"],
        scheduledFor=spec["scheduledFor"], priority=spec.get("priority", "Standard"), stage=stage,
    )


def _add_awaiting(db) -> None:
    for spec in AWAITING:
        if db.get(LabSample, spec["dispatchId"]) is None:
            db.add(_sample(spec, LabStage.AWAITING_RECEIPT))
            db.flush()
        if db.get(FarmerDispatch, spec["dispatchId"]) is None:
            db.add(FarmerDispatch(
                id=spec["dispatchId"], farmId=FARM_ID, animalId=spec["animalId"],
                product=spec["product"], dateLabel=spec["scheduledFor"],
                status=DispatchStatus.LAB_PENDING, labDispatchId=spec["dispatchId"],
                prescriptionSigned=True,
            ))
    db.flush()


def _add_released(db) -> None:
    for spec in RELEASED + EXCEEDED:
        ok = spec["mrlMeasured"] <= RESIDUE_LIMIT
        sample = db.get(LabSample, spec["dispatchId"])
        if sample is None:
            sample = _sample(spec, LabStage.VERIFIED if ok else LabStage.ON_HOLD)
            sample.receivedOn = spec["receivedOn"]
            sample.condition = spec["condition"]
            sample.temperature = spec["temperature"]
            sample.container = spec["container"]
            sample.createdAt = spec["receivedOn"]
            db.add(sample)
            db.flush()
        if not db.query(LabTest).filter_by(dispatchId=spec["dispatchId"]).count():
            for name, checks, result in spec["tests"]:
                passed = ok or "residue" not in name.lower()
                db.add(LabTest(dispatchId=spec["dispatchId"], name=name, checks=checks,
                               state=LabTestState.DONE, result=result, ok=passed))
        if db.query(LabReport).filter_by(dispatchId=spec["dispatchId"]).first() is None:
            measured = spec["mrlMeasured"]
            db.add(LabReport(
                dispatchId=spec["dispatchId"], refNo=f"REP-{spec['dispatchId']}",
                verifiedBy="Dr. Priya Sharma", verifiedOn=spec["verifiedOn"],
                status="CLEARED" if ok else "ON HOLD", statusColor="green" if ok else "red",
                mrlDrug=spec["mrlDrug"], mrlMeasured=measured, mrlLimit=RESIDUE_LIMIT,
                mrlUnit="ppm", mrlRatio=measured / RESIDUE_LIMIT,
                mrlVerdict="WITHIN_LIMITS" if ok else "EXCEEDED", mrlVerdictOk=ok,
                withdrawalDrug=spec["withdrawalDrug"],
                withdrawalAdministered=spec["administered"],
                withdrawalCompleted=spec["completed"],
                withdrawalStatus="Completed" if ok else "Violation",
                outcome="Eligible for Release" if ok else "Hold Recommended", outcomeOk=ok,
                createdAt=spec["verifiedOn"],
            ))
        if db.get(FarmerDispatch, spec["dispatchId"]) is None:
            db.add(FarmerDispatch(
                id=spec["dispatchId"], farmId=FARM_ID, animalId=spec["animalId"],
                product=spec["product"], dateLabel=spec["verifiedOn"].strftime("%d %b %Y"),
                status=DispatchStatus.CLEARED if ok else DispatchStatus.BLOCKED,
                labDispatchId=spec["dispatchId"],
                mrlMeasuredPpm=f"{spec['mrlMeasured']:g}", mrlPermittedPpm=f"{RESIDUE_LIMIT:.2f}",
                prescriptionSigned=True, createdAt=spec["verifiedOn"],
            ))
    db.flush()


def seed_lots(db) -> None:
    _add_animals(db)
    _add_courses(db)
    _add_released(db)
    _add_awaiting(db)
    db.commit()


def main() -> None:
    ensure_lab_pending_enum()
    with SessionLocal() as db:
        seed_lots(db)
    print(f"Shree Krishna Dairy lots are ready: {len(AWAITING)} awaiting lab receipt, "
          f"{len(RELEASED)} released, {len(EXCEEDED)} on hold.")


if __name__ == "__main__":
    main()
