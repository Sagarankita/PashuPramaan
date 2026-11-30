"""Explicit identities for the opt-in prototype demo, never a role fallback."""
from app.models import User, UserRole

DEMO_ACCOUNTS = {
    "farmer": ("farmer1", UserRole.FARMER, "Farmer Demo"),
    "vet": ("vet_vet-1", UserRole.VET, "Veterinarian Demo"),
    "lab": ("demo_lab", UserRole.LAB_TECHNICIAN, "Laboratory Demo"),
    "admin": ("demo_admin", UserRole.ADMIN, "Regulator Demo"),
}


def seed_demo_staff(db):
    """Add missing lab/admin identities without updating any existing account."""
    for role in ("lab", "admin"):
        username, user_role, name = DEMO_ACCOUNTS[role]
        if db.query(User).filter_by(username=username).first() is None:
            db.add(User(username=username, passwordHash="demo_only_no_password_login", fullName=name, role=user_role))
    db.commit()
