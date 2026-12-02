"""
Módulo de Notificaciones de Monitoreo para Skinova.
Registra eventos del sistema clasificados por tipo (seguridad, rendimiento o lógica)
para su envío posterior a los servicios de monitoreo.
"""

from app.modules.notificaciones_monitoreo.models import NotificationMonitoreo
from app.modules.notificaciones_monitoreo.routes import notificaciones_monitoreo_bp

__all__ = [
    'NotificationMonitoreo',
    'notificaciones_monitoreo_bp',
]
