import os
import tempfile
import unittest

_TEST_DB_DIR = tempfile.TemporaryDirectory()
os.environ["DATABASE_PATH"] = os.path.join(_TEST_DB_DIR.name, "rubup-test.sqlite3")
os.environ.setdefault("BOT_TOKEN", "123456:test-token")

import bot  # noqa: E402


class StartupSmokeTests(unittest.TestCase):
    def setUp(self):
        self.client = bot.server.test_client()

    def test_homepage_serves_mini_app(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"RubUP", response.data)
        self.assertIn(b"/static/games.js", response.data)
        self.assertIn(b"/static/games.css", response.data)

    def test_health_checks_database_migration(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        payload = response.get_json()
        self.assertTrue(payload["ok"])
        self.assertEqual(payload["database"], "ready")
        self.assertGreaterEqual(payload["currencies"], 4)

    def test_migration_creates_required_tables(self):
        from game_backend import db
        with db() as conn:
            tables = {
                row["name"] for row in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                )
            }
        self.assertTrue({
            "currencies", "users", "wallets", "transactions",
            "inventory", "game_sessions", "withdraw_requests"
        }.issubset(tables))


if __name__ == "__main__":
    unittest.main()
