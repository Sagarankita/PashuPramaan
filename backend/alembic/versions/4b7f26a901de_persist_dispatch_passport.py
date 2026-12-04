"""Persist the public passport issued for a farmer dispatch."""
from alembic import op
import sqlalchemy as sa

revision = "4b7f26a901de"
down_revision = "893a29eb66a3"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("farmer_dispatches", sa.Column("passportId", sa.String(), nullable=True))


def downgrade():
    op.drop_column("farmer_dispatches", "passportId")
