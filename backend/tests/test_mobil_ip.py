import unittest
from types import SimpleNamespace
from flask import Flask

from app.modules.mobil.routes import _resolve_client_ip


class TestResolveClientIp(unittest.TestCase):
    def setUp(self):
        self.app = Flask(__name__)

    def test_prefers_public_proxy_header_over_clerk(self):
        with self.app.test_request_context(
            "/",
            headers={"X-Forwarded-For": "187.190.42.10, 172.18.0.1"},
            environ_base={"REMOTE_ADDR": "127.0.0.1"},
        ):
            self.assertEqual(_resolve_client_ip(clerk=object(), user_id="u1"), "187.190.42.10")

    def test_falls_back_to_latest_clerk_session_ip_when_loopback(self):
        sessions = [
            SimpleNamespace(last_active_at=100, latest_activity=SimpleNamespace(ip_address="8.8.4.4")),
            SimpleNamespace(last_active_at=200, latest_activity=SimpleNamespace(ip_address="201.140.10.5")),
        ]
        clerk = SimpleNamespace(sessions=SimpleNamespace(list=lambda user_id, limit=5: sessions))
        with self.app.test_request_context("/", environ_base={"REMOTE_ADDR": "127.0.0.1"}):
            self.assertEqual(_resolve_client_ip(clerk=clerk, user_id="u1"), "201.140.10.5")

    def test_falls_back_to_http_ip_if_clerk_has_none(self):
        clerk = SimpleNamespace(sessions=SimpleNamespace(list=lambda user_id, limit=5: []))
        with self.app.test_request_context("/", environ_base={"REMOTE_ADDR": "127.0.0.1"}):
            self.assertEqual(_resolve_client_ip(clerk=clerk, user_id="u1"), "127.0.0.1")


if __name__ == "__main__":
    unittest.main()

