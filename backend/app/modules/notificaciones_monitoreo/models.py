import uuid
from datetime import datetime, timezone
from app.extensions import db

NOTIFICACION_MONITOREO_TIPOS = ("seguridad", "rendimiento", "logica")


class NotificationMonitoreo(db.Model):
    __tablename__ = "notificaciones_monitoreo"

    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    type = db.Column(
        db.Enum(*NOTIFICACION_MONITOREO_TIPOS, name="tipo_notificacion_monitoreo"),
        nullable=False,
        index=True,
    )
    description = db.Column(db.Text, nullable=False)
    timestamp = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        index=True,
    )
    was_send = db.Column(db.Boolean, nullable=False, default=False, index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "type": self.type,
            "description": self.description,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "was_send": self.was_send,
        }
