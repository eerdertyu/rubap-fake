PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS currencies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  symbol TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 1 CHECK (is_demo = 1),
  rate_to_base NUMERIC NOT NULL DEFAULT 1 CHECK (rate_to_base > 0)
);

INSERT OR IGNORE INTO currencies(code,name,symbol,rate_to_base) VALUES
 ('RUB','Рубли','₽',1),
 ('GRAM','GramCoin','GRAM',1),
 ('USDT','Tether demo','USDT',1),
 ('STARS','Telegram Stars','⭐',1);

CREATE TABLE IF NOT EXISTS users (
  telegram_id INTEGER PRIMARY KEY,
  first_name TEXT NOT NULL DEFAULT '',
  username TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  currency_id INTEGER NOT NULL REFERENCES currencies(id) DEFAULT 1,
  has_used_nft_case INTEGER NOT NULL DEFAULT 0 CHECK (has_used_nft_case IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wallets (
  user_id INTEGER NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
  currency_id INTEGER NOT NULL REFERENCES currencies(id),
  balance_minor INTEGER NOT NULL DEFAULT 0 CHECK (balance_minor >= 0),
  PRIMARY KEY(user_id,currency_id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(telegram_id),
  currency_id INTEGER NOT NULL REFERENCES currencies(id),
  kind TEXT NOT NULL CHECK (kind IN ('demo_credit','demo_debit','demo_win','demo_refund','case_open','item_sale')),
  amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
  reference TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(telegram_id),
  item_code TEXT NOT NULL,
  item_name TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  value_minor INTEGER NOT NULL DEFAULT 0 CHECK (value_minor >= 0),
  currency_id INTEGER NOT NULL REFERENCES currencies(id),
  status TEXT NOT NULL DEFAULT 'owned' CHECK (status IN ('owned','sold','used')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS game_sessions (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(telegram_id),
  game TEXT NOT NULL CHECK (game IN ('crash','mines','plinko','slots','aviator','mansion','blackjack')),
  currency_id INTEGER NOT NULL REFERENCES currencies(id),
  bet_minor INTEGER NOT NULL CHECK (bet_minor > 0),
  state TEXT NOT NULL CHECK (state IN ('active','won','lost','cashed_out')),
  state_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON game_sessions(user_id,created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id,created_at);
CREATE INDEX IF NOT EXISTS idx_inventory_user ON inventory(user_id,status);

CREATE TABLE IF NOT EXISTS withdraw_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(telegram_id),
  status TEXT NOT NULL DEFAULT 'disabled_demo' CHECK (status IN ('disabled_demo')),
  submitted_comments INTEGER NOT NULL DEFAULT 0 CHECK (submitted_comments >= 0),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
