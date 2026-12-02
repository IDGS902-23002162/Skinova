from flask import Blueprint, jsonify
from app.auth import require_auth
from app.extensions import db
from app.modules.notificaciones_monitoreo.models import NotificationMonitoreo

notificaciones_monitoreo_bp = Blueprint(
    "notificaciones_monitoreo",
    __name__,
    url_prefix="/api/notificaciones-monitoreo",
)


@notificaciones_monitoreo_bp.route("/latest", methods=["GET"])
@require_auth
def get_latest_unsent_notification():
    """
    Devuelve el registro de monitoreo más reciente que aún no ha sido enviado.
    """
    notification = (
        NotificationMonitoreo.query
        .filter_by(was_send=False)
        .order_by(NotificationMonitoreo.timestamp.desc())
        .first()
    )

    if not notification:
        return jsonify({
            "success": True,
            "data": None,
            "message": "No hay notificaciones pendientes de envío",
        }), 200

    return jsonify({
        "success": True,
        "data": notification.to_dict(),
    }), 200


@notificaciones_monitoreo_bp.route("/latest/<notification_id>/sent", methods=["POST"])
@require_auth
def mark_notification_as_sent(notification_id):
    """Marca una notificación como enviada después de mostrarla en el cliente."""
    notification = NotificationMonitoreo.query.filter_by(id=notification_id).first()
    if not notification:
        return jsonify({
            "success": False,
            "message": "Notificación no encontrada",
        }), 404

    if not notification.was_send:
        notification.was_send = True
        db.session.commit()

    return jsonify({
        "success": True,
        "id": notification.id,
        "was_send": notification.was_send,
    }), 200
