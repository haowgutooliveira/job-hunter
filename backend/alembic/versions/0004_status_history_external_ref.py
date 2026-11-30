"""status_history.external_ref (ID da thread do Gmail, nunca conteúdo)

Revision ID: 0004
Revises: 0003
Create Date: 2026-11-30 09:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = '0004'
down_revision: Union[str, Sequence[str], None] = '0003'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('status_history') as batch:
        batch.add_column(sa.Column('external_ref', sa.String(length=200), nullable=True))
        batch.create_index('ix_status_history_external_ref', ['external_ref'])


def downgrade() -> None:
    with op.batch_alter_table('status_history') as batch:
        batch.drop_index('ix_status_history_external_ref')
        batch.drop_column('external_ref')
