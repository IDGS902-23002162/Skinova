"""Add monitoring notifications table."""
from alembic import op
import sqlalchemy as sa


revision = 'b7e1c2d3f4a5'
down_revision = 'c0735af61d84'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'notificaciones_monitoreo',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column(
            'type',
            sa.Enum('seguridad', 'rendimiento', 'logica', name='tipo_notificacion_monitoreo'),
            nullable=False,
        ),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('timestamp', sa.DateTime(), nullable=False),
        sa.Column('was_send', sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.create_index('ix_notificaciones_monitoreo_type', 'notificaciones_monitoreo', ['type'])
    op.create_index('ix_notificaciones_monitoreo_timestamp', 'notificaciones_monitoreo', ['timestamp'])
    op.create_index('ix_notificaciones_monitoreo_was_send', 'notificaciones_monitoreo', ['was_send'])


def downgrade():
    op.drop_index('ix_notificaciones_monitoreo_was_send', table_name='notificaciones_monitoreo')
    op.drop_index('ix_notificaciones_monitoreo_timestamp', table_name='notificaciones_monitoreo')
    op.drop_index('ix_notificaciones_monitoreo_type', table_name='notificaciones_monitoreo')
    op.drop_table('notificaciones_monitoreo')
