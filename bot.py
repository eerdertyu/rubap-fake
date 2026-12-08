import os
import logging
import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl
from threading import Thread

from flask import Flask, jsonify, request, send_from_directory
from game_backend import register_game_backend
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler, ContextTypes

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO,
)
log = logging.getLogger(__name__)

WEB_DIR = os.path.join(os.path.dirname(__file__), "web")
DEFAULT_WEBAPP_URL = "https://rubap-fake-production.up.railway.app"
server = Flask(
    __name__,
    static_folder=os.path.join(WEB_DIR, "static"),
    static_url_path="/static",
)

# Initialize API routes and Socket.IO before starting the Railway web process.
socketio = register_game_backend(server)


@server.get("/")
def index():
    return send_from_directory(WEB_DIR, "index.html")


def verify_telegram_init_data(init_data: str):
    token = os.getenv("BOT_TOKEN", "")
    if not token or not init_data:
        return None
    try:
        pairs = dict(parse_qsl(init_data, keep_blank_values=True))
        received_hash = pairs.pop("hash", "")
        if not received_hash:
            return None
        data_check_string = "\n".join(f"{key}={value}" for key, value in sorted(pairs.items()))
        secret_key = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
        calculated = hmac.new(secret_key, data_check_string.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(calculated, received_hash):
            return None
        auth_date = int(pairs.get("auth_date", "0"))
        if time.time() - auth_date > 86400 or auth_date > time.time() + 60:
            return None
        user = json.loads(pairs.get("user", "{}"))
        return user if isinstance(user, dict) and user.get("id") else None
    except (ValueError, TypeError, json.JSONDecodeError):
        return None


@server.post("/api/auth")
def auth():
    payload = request.get_json(silent=True) or {}
    user = verify_telegram_init_data(str(payload.get("init_data", "")))
    if not user:
        return jsonify({"ok": False, "error": "invalid_telegram_init_data"}), 401
    return jsonify({"ok": True, "user": {
        "id": user.get("id"),
        "first_name": user.get("first_name", ""),
        "last_name": user.get("last_name", ""),
        "username": user.get("username", ""),
        "photo_url": user.get("photo_url", ""),
    }})


@server.get("/api/health")
def health():
    try:
        from game_backend import db
        with db() as conn:
            currencies = conn.execute("SELECT COUNT(*) FROM currencies").fetchone()[0]
            if currencies < 4:
                raise RuntimeError("currency migration incomplete")
        return jsonify({
            "ok": True,
            "app": "RubUpCs Mini App",
            "database": "ready",
            "currencies": currencies,
            "economy": "demo_only",
        }), 200
    except Exception:
        log.exception("Mini App health check failed")
        return jsonify({"ok": False, "error": "service_not_ready"}), 503


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    url = os.getenv("WEBAPP_URL", DEFAULT_WEBAPP_URL).strip().rstrip("/")
    if not url.startswith("https://"):
        log.error("WEBAPP_URL must start with https://")
        await update.effective_message.reply_text(
            "Ссылка мини-приложения настроена неверно. Проверь WEBAPP_URL в Railway Variables."
        )
        return

    keyboard = InlineKeyboardMarkup(
        [[InlineKeyboardButton("🚀 Открыть RubUP", web_app=WebAppInfo(url=url))]]
    )
    await update.effective_message.reply_text(
        "Добро пожаловать в RubUP! Открывай мини-приложение 👇",
        reply_markup=keyboard,
    )


def run_web():
    port = int(os.getenv("PORT", "8080"))
    log.info("Starting Mini App web server on port %s", port)
    socketio.run(server, host="0.0.0.0", port=port, use_reloader=False, allow_unsafe_werkzeug=True)


def run_bot():
    token = os.getenv("BOT_TOKEN", "").strip()
    if not token:
        log.error("BOT_TOKEN is missing; Telegram bot polling is disabled, Mini App will still run")
        return

    app = Application.builder().token(token).build()
    app.add_handler(CommandHandler("start", start))
    log.info("RubUpCs Telegram bot polling started")
    try:
        # No signal handlers in this worker thread; the HTTP server owns the main thread.
        app.run_polling(stop_signals=None)
    except Exception:
        log.exception("Telegram bot polling stopped; Mini App HTTP server remains available")


def main():
    token = os.getenv("BOT_TOKEN", "").strip()
    if token:
        Thread(target=run_bot, name="telegram-bot", daemon=True).start()
    else:
        log.error("BOT_TOKEN is missing; starting Mini App without Telegram bot polling")

    log.info("RubUpCs Mini App web server starting")
    run_web()


if __name__ == "__main__":
    main()
