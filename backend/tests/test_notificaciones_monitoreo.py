import os
import unittest
from unittest.mock import patch

from flask import g

from app import create_app
from app.extensions import db
from app.modules.notificaciones_monitoreo.models import NotificationMonitoreo


class TestNotificacionesMonitoreo(unittest.TestCase):
    def setUp(self):
        self.app = create_app('testing')
        self.app_context = self.app.app_context()
        self.app_context.push()
        db.create_all()
        self.client = self.app.test_client()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        self.app_context.pop()

    def test_denied_request_creates_unseen_security_notification(self):
        @self.app.route('/api/test/security-event')
        def security_event():
            return {'error': 'forbidden'}, 403

        response = self.client.get('/api/test/security-event')

        self.assertEqual(response.status_code, 403)
        notification = NotificationMonitoreo.query.one()
        self.assertEqual(notification.type, 'seguridad')
        self.assertFalse(notification.was_send)

    def test_slow_ai_request_creates_unseen_performance_notification(self):
        @self.app.route('/api/products/test-analyze-slow')
        def slow_ai_request():
            g._req_start -= 5.1
            return {'success': True}

        response = self.client.get('/api/products/test-analyze-slow')

        self.assertEqual(response.status_code, 200)
        notification = NotificationMonitoreo.query.one()
        self.assertEqual(notification.type, 'rendimiento')
        self.assertFalse(notification.was_send)

    def test_ai_exception_creates_unseen_logic_notification(self):
        with patch.dict(os.environ, {'TESTING': 'True'}), patch(
            'app.modules.busqueda_ia.routes.get_current_user_data',
            return_value={'id': 'monitoring-test-user'},
        ), patch(
            'app.modules.busqueda_ia.routes.process_product_chat',
            side_effect=RuntimeError('provider unavailable'),
        ):
            response = self.client.post(
                '/api/products/chat',
                headers={'X-Test-User-Id': 'monitoring-test-user'},
                json={'message': 'Test'},
            )

        self.assertEqual(response.status_code, 500)
        notification = NotificationMonitoreo.query.one()
        self.assertEqual(notification.type, 'logica')
        self.assertFalse(notification.was_send)
        self.assertNotIn('provider unavailable', notification.description)

    def test_notification_is_marked_sent_only_after_client_acknowledges(self):
        notification = NotificationMonitoreo(
            type='seguridad',
            description='Prueba de entrega',
            was_send=False,
        )
        db.session.add(notification)
        db.session.commit()

        headers = {'X-Test-User-Id': 'monitoring-test-user'}
        with patch.dict(os.environ, {'TESTING': 'True'}):
            response = self.client.get(
                '/api/notificaciones-monitoreo/latest',
                headers=headers,
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['data']['id'], notification.id)
        self.assertFalse(notification.was_send)

        with patch.dict(os.environ, {'TESTING': 'True'}):
            response = self.client.post(
                f'/api/notificaciones-monitoreo/latest/{notification.id}/sent',
                headers=headers,
            )

        self.assertEqual(response.status_code, 200)
        db.session.refresh(notification)
        self.assertTrue(notification.was_send)


if __name__ == '__main__':
    unittest.main()
