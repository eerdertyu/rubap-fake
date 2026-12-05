import os
import logging
from threading import Thread
from flask import Flask, jsonify, send_from_directory
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler, ContextTypes

logging.basicConfig(format="%(asctime)s - %(name)s - %(levelname)s - %(message)s", level=logging.INFO)
log = logging.getLogger(__name__)
WEB_DIR = os.path.join(os.path.dirname(__file__), "web")
server = Flask(__name__, static_folder=os.path.join(WEB_DIR, "static"), static_url_path="/static")

@server.get("/")
def index():
    return send_from_directory(WEB_DIR, "index.html")

@server.get("/api/health")
def health():
    return jsonify({"ok": True, "app": "RubUP Mini App"})

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    url = os.getenv("WEBAPP_URL", "").strip()
    if url.startswith("https://"):
        keyboard = InlineKeyboardMarkup([[InlineKeyboardButton("🚀 Открыть RubUP", web_app=WebAppInfo(url=url))]])
        await update.effective_message.reply_text("Добро пожаловать в RubUP! Открывай мини-приложение 👇", reply_markup=keyboard)
    else:
        await update.effective_message.reply_text("Привет! Это Боб. Это просто руба, рубап! 👋\n\nМини-приложение уже готовится. Добавь WEBAPP_URL в Railway Variables после получения домена.")

def run_web():
    port = int(os.getenv("PORT", "8080"))
    server.run(host="0.0.0.0", port=port, threaded=True, use_reloader=False)

def main():
    token = os.getenv("BOT_TOKEN")
    if not token:
        raise RuntimeError("Не задана переменная окружения BOT_TOKEN в Railway Variables")
    Thread(target=run_web, daemon=True).start()
    app = Application.builder().token(token).build()
    app.add_handler(CommandHandler("start", start))
    log.info("RubUP bot and Mini App web server starting")
    app.run_polling()

if __name__ == "__main__":
    main()
