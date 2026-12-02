import os
import tempfile
import time
import unittest
from pathlib import Path
from flask import Flask

from app.modules.mobil.routes import mobil_bp


class TestMobilLatestLogApi(unittest.TestCase):
    def setUp(self):
        self.app = Flask(__name__)
        self.app.config['TESTING'] = True
        self.app.register_blueprint(mobil_bp)
        self.client = self.app.test_client()
        self.temp_dir = tempfile.TemporaryDirectory()
        # Simula backend root = temp_dir/backend, con root_path = temp_dir/backend/app
        self.backend_root = Path(self.temp_dir.name) / 'backend'
        self.app_root = self.backend_root / 'app'
        self.logs_dir = self.backend_root / 'logs'
        self.app_root.mkdir(parents=True, exist_ok=True)
        self.logs_dir.mkdir(parents=True, exist_ok=True)
        self.app.root_path = str(self.app_root)
        self.headers = {'X-Test-User-Id': 'admin_test_user'}

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_requires_auth_without_header(self):
        resp = self.client.get('/api/mobil/logs/latest')
        self.assertEqual(resp.status_code, 401)

    def test_empty_when_no_log_files_exist(self):
        resp = self.client.get('/api/mobil/logs/latest', headers=self.headers)
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertTrue(data['success'])
        self.assertFalse(data['exists'])
        self.assertIsNone(data['file'])
        self.assertEqual(data['lines'], [])

    def test_reads_most_recently_modified_log_file_and_parses_lines(self):
        older = self.logs_dir / 'older.log'
        older.write_text('2026-12-01 10:00:00 | INFO | antiguo\n', encoding='utf-8')
        old_time = time.time() - 100
        os.utime(older, (old_time, old_time))

        latest = self.logs_dir / 'skinova_sla.log'
        latest.write_text(
            '2026-12-01 22:00:01 | INFO | MODULO=Nucleo_API | RESULTADO=PASS\n'
            '2026-12-01 22:00:02 | ERROR | MODULO=Auth | HTTP=500 | RESULTADO=FAIL\n',
            encoding='utf-8',
        )

        resp = self.client.get('/api/mobil/logs/latest', headers=self.headers)
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()

        self.assertTrue(data['exists'])
        self.assertEqual(data['file']['name'], 'skinova_sla.log')
        self.assertEqual(data['file']['relative_path'], 'logs/skinova_sla.log')
        self.assertEqual(data['file']['total_lines'], 2)
        self.assertEqual(len(data['available_files']), 2)
        self.assertEqual(data['lines'][0]['level'], 'INFO')
        self.assertEqual(data['lines'][1]['level'], 'ERROR')
        self.assertEqual(data['lines'][1]['timestamp'], '2026-12-01 22:00:02')

    def test_tail_and_specific_file_and_blocks_traversal(self):
        secret = self.backend_root / '.env'
        secret.write_text('SECRET_KEY=topsecret\n', encoding='utf-8')

        log_file = self.logs_dir / 'app.log'
        log_file.write_text('linea 1\nlinea 2\nlinea 3\n', encoding='utf-8')

        resp_tail = self.client.get('/api/mobil/logs/latest?tail=2', headers=self.headers)
        self.assertEqual(resp_tail.status_code, 200)
        tail_data = resp_tail.get_json()
        self.assertTrue(tail_data['file']['truncated'])
        self.assertEqual(tail_data['file']['total_lines'], 3)
        self.assertEqual(tail_data['file']['returned_lines'], 2)
        self.assertEqual(tail_data['lines'][0]['line_number'], 2)
        self.assertEqual(tail_data['lines'][1]['raw'], 'linea 3')

        resp_trav = self.client.get('/api/mobil/logs/latest?file=../.env', headers=self.headers)
        self.assertEqual(resp_trav.status_code, 404)


if __name__ == '__main__':
    unittest.main()
