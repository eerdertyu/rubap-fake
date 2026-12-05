import os
import logging

from telegram import Update
from telegram.ext import Application, CommandHandler, ContextTypes

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    level=logging.INFO,
)

WELCOME_MESSAGE = "Привет! Это Боб. Это просто руба, рубап! 👋"


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if update.effective_message:
        logging.info("Received /start from user_id=%s", update.effective_user.id if update.effective_user else "unknown")
        await update.effective_message.reply_text(WELCOME_MESSAGE)


def main() -> None:
    token = os.getenv("BOT_TOKEN")
    if not token:
        raise RuntimeError("Не задана переменная окружения BOT_TOKEN в Railway Variables")

    app = Application.builder().token(token).build()
    app.add_handler(CommandHandler("start", start))

    logging.info("Telegram bot is starting and polling for updates")
    app.run_polling()


if __name__ == "__main__":
    main()
