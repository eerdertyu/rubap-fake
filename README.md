# rubap-fake

Минимальный Telegram-бот: на команду `/start` отвечает:

> Привет! Это Боб. Это просто руба, рубап! 👋

## Запуск

1. Установи Python 3.10+.
2. Установи зависимости: `pip install -r requirements.txt`.
3. Создай бота через [@BotFather](https://t.me/BotFather) и получи токен.
4. Передай токен через переменную окружения `TELEGRAM_BOT_TOKEN`.

Linux/macOS:

```bash
export TELEGRAM_BOT_TOKEN="твой-токен"
python bot.py
```

Windows PowerShell:

```powershell
$env:TELEGRAM_BOT_TOKEN="твой-токен"
python bot.py
```
