"""Play-money game API for RubUP. No deposits, cash withdrawals, or redeemable value."""
import hashlib
import hmac
import json
import math
import os
import secrets
import sqlite3
import threading
import time
import uuid
from urllib.parse import parse_qsl

from flask import Blueprint, jsonify, request, g
from flask_socketio import SocketIO, emit, join_room

ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.getenv("DATABASE_PATH", os.path.join(ROOT, "rubup_demo.sqlite3"))
MIGRATION_PATH = os.path.join(ROOT, "migrations", "001_demo_economy.sql")
bp = Blueprint("game_api", __name__, url_prefix="/api")
socketio = SocketIO(cors_allowed_origins=[], async_mode="threading")
_active_crashes = {}
_active_mines = {}
_lock = threading.RLock()
HOUSE_EDGE = 0.03
STARTING_DEMO_BALANCE = 100_000  # 1,000.00 demo units (minor units)


def db():
    conn = sqlite3.connect(DB_PATH, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def initialize_database():
    os.makedirs(os.path.dirname(MIGRATION_PATH), exist_ok=True)
    with db() as conn:
        with open(MIGRATION_PATH, "r", encoding="utf-8") as migration:
            conn.executescript(migration.read())


def verify_init_data(raw):
    token = os.getenv("BOT_TOKEN", "")
    if not token or not raw:
        return None
    try:
        pairs = dict(parse_qsl(raw, keep_blank_values=True))
        received = pairs.pop("hash", "")
        if not received:
            return None
        check = "\n".join(f"{k}={v}" for k, v in sorted(pairs.items()))
        secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
        expected = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, received):
            return None
        auth_date = int(pairs.get("auth_date", "0"))
        if time.time() - auth_date > 86400 or auth_date > time.time() + 60:
            return None
        user = json.loads(pairs.get("user", "{}"))
        return user if isinstance(user, dict) and user.get("id") else None
    except (ValueError, TypeError, json.JSONDecodeError):
        return None


def ensure_user(user):
    uid = int(user["id"])
    with db() as conn:
        conn.execute(
            """INSERT OR IGNORE INTO users(telegram_id,first_name,username,photo_url)
               VALUES(?,?,?,?)""",
            (uid, user.get("first_name", ""), user.get("username", ""), user.get("photo_url", "")),
        )
        for currency in conn.execute("SELECT id FROM currencies").fetchall():
            conn.execute(
                "INSERT OR IGNORE INTO wallets(user_id,currency_id,balance_minor) VALUES(?,?,?)",
                (uid, int(currency["id"]), STARTING_DEMO_BALANCE),
            )
        row = conn.execute("SELECT currency_id FROM users WHERE telegram_id=?", (uid,)).fetchone()
        return uid, int(row["currency_id"])


def request_user():
    raw = request.headers.get("X-Telegram-Init-Data", "")
    user = verify_init_data(raw)
    if not user:
        return None
    return ensure_user(user)[0]


def authenticated(fn):
    from functools import wraps
    @wraps(fn)
    def wrapped(*args, **kwargs):
        uid = request_user()
        if uid is None:
            return jsonify(ok=False, error="unauthorized"), 401
        g.telegram_user_id = uid
        return fn(*args, **kwargs)
    return wrapped


def wallet_balance(uid, currency_id):
    with db() as conn:
        row = conn.execute(
            "SELECT balance_minor FROM wallets WHERE user_id=? AND currency_id=?",
            (uid, currency_id),
        ).fetchone()
        return int(row["balance_minor"]) if row else 0


def debit(uid, currency_id, amount, kind, reference):
    if amount <= 0:
        raise ValueError("invalid_amount")
    with db() as conn:
        cur = conn.execute(
            """UPDATE wallets SET balance_minor=balance_minor-?
               WHERE user_id=? AND currency_id=? AND balance_minor>=?""",
            (amount, uid, currency_id, amount),
        )
        if cur.rowcount != 1:
            raise ValueError("insufficient_demo_balance")
        conn.execute(
            "INSERT INTO transactions(user_id,currency_id,kind,amount_minor,reference) VALUES(?,?,?,?,?)",
            (uid, currency_id, kind, amount, reference),
        )


def credit(uid, currency_id, amount, kind, reference):
    if amount <= 0:
        raise ValueError("invalid_amount")
    with db() as conn:
        conn.execute(
            """INSERT OR IGNORE INTO wallets(user_id,currency_id,balance_minor)
               VALUES(?,?,0)""", (uid, currency_id)
        )
        conn.execute(
            "UPDATE wallets SET balance_minor=balance_minor+? WHERE user_id=? AND currency_id=?",
            (amount, uid, currency_id),
        )
        conn.execute(
            "INSERT INTO transactions(user_id,currency_id,kind,amount_minor,reference) VALUES(?,?,?,?,?)",
            (uid, currency_id, kind, amount, reference),
        )


def create_session(uid, game, currency_id, bet, state):
    sid = uuid.uuid4().hex
    debit(uid, currency_id, bet, "demo_debit", sid)
    with db() as conn:
        conn.execute(
            """INSERT INTO game_sessions(id,user_id,game,currency_id,bet_minor,state,state_json)
               VALUES(?,?,?,?,?,'active',?)""",
            (sid, uid, game, currency_id, bet, json.dumps(state, separators=(",", ":"))),
        )
    return sid


def finish_session(sid, state, state_json):
    with db() as conn:
        conn.execute(
            """UPDATE game_sessions SET state=?,state_json=?,finished_at=CURRENT_TIMESTAMP
               WHERE id=? AND state='active'""",
            (state, json.dumps(state_json, separators=(",", ":")), sid),
        )


@bp.get("/currencies")
@authenticated
def currencies():
    with db() as conn:
        rows = conn.execute("SELECT id,code,name,symbol FROM currencies ORDER BY id").fetchall()
        return jsonify(ok=True, currencies=[dict(row) for row in rows], demo_only=True)


@bp.get("/wallet")
@authenticated
def wallet():
    uid = g.telegram_user_id
    with db() as conn:
        rows = conn.execute(
            """SELECT c.id,c.code,c.name,c.symbol,w.balance_minor
               FROM currencies c LEFT JOIN wallets w
               ON w.currency_id=c.id AND w.user_id=? ORDER BY c.id""", (uid,)
        ).fetchall()
        return jsonify(ok=True, wallets=[dict(row) for row in rows], demo_only=True)


@bp.post("/currency")
@authenticated
def set_currency():
    payload = request.get_json(silent=True) or {}
    currency_id = payload.get("currency_id")
    if not isinstance(currency_id, int):
        return jsonify(ok=False, error="invalid_currency"), 400
    with db() as conn:
        exists = conn.execute("SELECT 1 FROM currencies WHERE id=?", (currency_id,)).fetchone()
        if not exists:
            return jsonify(ok=False, error="unknown_currency"), 400
        conn.execute("UPDATE users SET currency_id=? WHERE telegram_id=?", (currency_id, g.telegram_user_id))
    return jsonify(ok=True, currency_id=currency_id)


@bp.post("/games/mines/start")
@authenticated
def mines_start():
    payload = request.get_json(silent=True) or {}
    try:
        bet = int(payload.get("bet_minor", 100))
        mine_count = int(payload.get("mine_count", 3))
        if not 1 <= mine_count <= 24 or not 1 <= bet <= 10_000_000:
            raise ValueError("invalid_bet_or_mines")
        uid = g.telegram_user_id
        with db() as conn:
            currency_id = int(conn.execute(
                "SELECT currency_id FROM users WHERE telegram_id=?", (uid,)
            ).fetchone()["currency_id"])
        sid = create_session(uid, "mines", currency_id, bet, {
            "mine_count": mine_count, "mines": secrets.SystemRandom().sample(range(25), mine_count),
            "opened": [], "multiplier": 1.0
        })
        with _lock:
            _active_mines[sid] = {"uid": uid, "currency_id": currency_id, "bet": bet}
        return jsonify(ok=True, session_id=sid, mine_count=mine_count,
                       balance_minor=wallet_balance(uid, currency_id), demo_only=True)
    except ValueError as exc:
        return jsonify(ok=False, error=str(exc)), 400


@bp.post("/games/mines/pick")
@authenticated
def mines_pick():
    payload = request.get_json(silent=True) or {}
    sid, cell = payload.get("session_id"), payload.get("cell")
    if not isinstance(sid, str) or not isinstance(cell, int) or not 0 <= cell < 25:
        return jsonify(ok=False, error="invalid_move"), 400
    uid = g.telegram_user_id
    with _lock, db() as conn:
        row = conn.execute(
            "SELECT * FROM game_sessions WHERE id=? AND user_id=? AND game='mines' AND state='active'",
            (sid, uid),
        ).fetchone()
        if not row:
            return jsonify(ok=False, error="session_not_active"), 409
        state = json.loads(row["state_json"])
        if cell in state["opened"]:
            return jsonify(ok=False, error="cell_already_open"), 409
        state["opened"].append(cell)
        if cell in state["mines"]:
            conn.execute(
                "UPDATE game_sessions SET state='lost',state_json=?,finished_at=CURRENT_TIMESTAMP WHERE id=? AND state='active'",
                (json.dumps(state, separators=(",", ":")), sid),
            )
            _active_mines.pop(sid, None)
            return jsonify(ok=True, result="mine", opened=state["opened"],
                           mines=state["mines"], balance_minor=wallet_balance(uid, row["currency_id"]))
        safe_count = len(state["opened"])
        mine_count = state["mine_count"]
        multiplier = 1.0
        for index in range(safe_count):
            multiplier *= (25 - mine_count - index) / (25 - index)
        state["multiplier"] = round((1.0 - HOUSE_EDGE) / multiplier, 4)
        conn.execute("UPDATE game_sessions SET state_json=? WHERE id=?",
                     (json.dumps(state, separators=(",", ":")), sid))
        return jsonify(ok=True, result="safe", opened=state["opened"],
                       multiplier=state["multiplier"], demo_only=True)


@bp.post("/games/mines/cashout")
@authenticated
def mines_cashout():
    payload = request.get_json(silent=True) or {}
    sid = payload.get("session_id")
    uid = g.telegram_user_id
    with _lock, db() as conn:
        row = conn.execute(
            "SELECT * FROM game_sessions WHERE id=? AND user_id=? AND game='mines' AND state='active'",
            (sid, uid),
        ).fetchone()
        if not row:
            return jsonify(ok=False, error="session_not_active"), 409
        state = json.loads(row["state_json"])
        if not state["opened"]:
            return jsonify(ok=False, error="open_at_least_one_cell"), 400
        payout = int(row["bet_minor"] * state["multiplier"])
        conn.execute(
            "UPDATE game_sessions SET state='cashed_out',state_json=?,finished_at=CURRENT_TIMESTAMP WHERE id=? AND state='active'",
            (json.dumps(state, separators=(",", ":")), sid),
        )
        conn.execute(
            "UPDATE wallets SET balance_minor=balance_minor+? WHERE user_id=? AND currency_id=?",
            (payout, uid, row["currency_id"]),
        )
        conn.execute(
            "INSERT INTO transactions(user_id,currency_id,kind,amount_minor,reference) VALUES(?,?,?,?,?)",
            (uid, row["currency_id"], "demo_win", payout, sid),
        )
        _active_mines.pop(sid, None)
        return jsonify(ok=True, payout_minor=payout,
                       balance_minor=wallet_balance(uid, row["currency_id"]), demo_only=True)


@bp.post("/games/crash/start")
@authenticated
def crash_start():
    payload = request.get_json(silent=True) or {}
    try:
        bet = int(payload.get("bet_minor", 100))
        if not 1 <= bet <= 10_000_000:
            raise ValueError("invalid_bet")
        uid = g.telegram_user_id
        with db() as conn:
            currency_id = int(conn.execute(
                "SELECT currency_id FROM users WHERE telegram_id=?", (uid,)
            ).fetchone()["currency_id"])
        # Geometric crash distribution with a 3% house edge; result remains server-side.
        roll = secrets.randbelow(10_000) + 1
        crash_at = max(1.0, math.floor((0.97 * 10_000 / roll) * 100) / 100)
        sid = create_session(uid, "crash", currency_id, bet, {"started_at": time.time()})
        with _lock:
            _active_crashes[sid] = {
                "uid": uid, "currency_id": currency_id, "bet": bet,
                "crash_at": crash_at, "started": time.monotonic(), "stopped": False
            }
        socketio.start_background_task(crash_ticker, sid)
        return jsonify(ok=True, session_id=sid,
                       balance_minor=wallet_balance(uid, currency_id), demo_only=True)
    except ValueError as exc:
        return jsonify(ok=False, error=str(exc)), 400


def crash_ticker(sid):
    while True:
        socketio.sleep(0.1)
        with _lock:
            game = _active_crashes.get(sid)
            if not game or game["stopped"]:
                return
            elapsed = time.monotonic() - game["started"]
            multiplier = round(math.exp(elapsed * 0.12), 2)
            if multiplier >= game["crash_at"]:
                game["stopped"] = True
                finish_session(sid, "lost", {"crash_at": game["crash_at"]})
                socketio.emit("crash:ended", {"session_id": sid, "multiplier": game["crash_at"]},
                              room=f"user:{game['uid']}")
                _active_crashes.pop(sid, None)
                return
            socketio.emit("crash:tick", {"session_id": sid, "multiplier": multiplier},
                          room=f"user:{game['uid']}")


@bp.post("/games/crash/cashout")
@authenticated
def crash_cashout():
    payload = request.get_json(silent=True) or {}
    sid = payload.get("session_id")
    uid = g.telegram_user_id
    with _lock:
        game = _active_crashes.get(sid)
        if not game or game["uid"] != uid or game["stopped"]:
            return jsonify(ok=False, error="round_not_active"), 409
        elapsed = time.monotonic() - game["started"]
        multiplier = round(math.exp(elapsed * 0.12), 2)
        if multiplier >= game["crash_at"]:
            game["stopped"] = True
            finish_session(sid, "lost", {"crash_at": game["crash_at"]})
            _active_crashes.pop(sid, None)
            return jsonify(ok=False, error="too_late"), 409
        game["stopped"] = True
        payout = int(game["bet"] * multiplier)
        finish_session(sid, "cashed_out", {"cashout_at": multiplier})
        _active_crashes.pop(sid, None)
        credit(uid, game["currency_id"], payout, "demo_win", sid)
        socketio.emit("crash:cashed_out", {"session_id": sid, "multiplier": multiplier,
                                           "payout_minor": payout}, room=f"user:{uid}")
        return jsonify(ok=True, multiplier=multiplier, payout_minor=payout,
                       balance_minor=wallet_balance(uid, game["currency_id"]), demo_only=True)


@bp.post("/games/arcade/round")
@authenticated
def arcade_round():
    """Server-authoritative play-money rounds for the arcade games."""
    payload = request.get_json(silent=True) or {}
    game = payload.get("game")
    if game not in {"plinko", "slots", "aviator", "mansion", "blackjack"}:
        return jsonify(ok=False, error="unknown_game"), 400
    try:
        bet = int(payload.get("bet_minor", 100))
        if not 1 <= bet <= 10_000_000:
            raise ValueError("invalid_bet")
        uid = g.telegram_user_id
        with db() as conn:
            currency_id = int(conn.execute(
                "SELECT currency_id FROM users WHERE telegram_id=?", (uid,)
            ).fetchone()["currency_id"])
        sid = create_session(uid, game, currency_id, bet, {"round": True})
        result = {"game": game}
        multiplier = 0.0
        if game == "plinko":
            outcomes = [(0.2, 20), (0.5, 15), (0.8, 15), (1.0, 20),
                        (1.2, 12), (1.5, 8), (2.0, 6), (3.0, 3), (5.0, 1)]
            pick = secrets.randbelow(sum(w for _, w in outcomes))
            for value, weight in outcomes:
                if pick < weight:
                    multiplier = value
                    break
                pick -= weight
            result.update(multiplier=multiplier, slot=int(multiplier * 10))
        elif game == "slots":
            symbols = ["🎩", "💎", "🐸", "🍀", "🍄", "🧸"]
            weights = [24, 18, 18, 16, 14, 10]
            rng = secrets.SystemRandom()
            grid = [[rng.choices(symbols, weights=weights, k=1)[0] for _ in range(6)]
                    for _ in range(5)]
            wins = []
            for row_index, row in enumerate(grid):
                for start in range(4):
                    count = 1
                    while start + count < 6 and row[start + count] == row[start]:
                        count += 1
                    if count >= 3:
                        wins.append({"row": row_index, "start": start, "count": count,
                                     "symbol": row[start]})
            multiplier = min(12.0, sum((w["count"] - 2) * 0.55 for w in wins))
            result.update(grid=grid, wins=wins, multiplier=round(multiplier, 2))
        elif game == "aviator":
            roll = secrets.randbelow(10_000) + 1
            flight_limit = max(1.0, min(12.0, math.floor((0.97 * 10_000 / roll) * 100) / 100))
            try:
                target = float(payload.get("target", 2.0))
            except (TypeError, ValueError):
                target = 2.0
            target = max(1.01, min(10.0, target))
            multiplier = target if flight_limit >= target else 0.0
            result.update(target=target, flight_limit=flight_limit, multiplier=multiplier)
        elif game == "mansion":
            monster = secrets.randbelow(100) < 30
            multiplier = 0.0 if monster else 1.35
            result.update(monster=monster, room="Комната " + str(secrets.randbelow(9) + 1),
                          multiplier=multiplier)
        elif game == "blackjack":
            deck = [rank for rank in range(2, 11) for _ in range(4)] + [10] * 16 + [11] * 4
            secrets.SystemRandom().shuffle(deck)
            player, dealer = [deck.pop(), deck.pop()], [deck.pop(), deck.pop()]
            def hand_value(cards):
                value, aces = sum(cards), cards.count(11)
                while value > 21 and aces:
                    value -= 10
                    aces -= 1
                return value
            while hand_value(player) < 17 and deck:
                player.append(deck.pop())
            while hand_value(dealer) < 17 and deck:
                dealer.append(deck.pop())
            pv, dv = hand_value(player), hand_value(dealer)
            pbj = len(player) == 2 and pv == 21
            dbj = len(dealer) == 2 and dv == 21
            if pv > 21:
                multiplier = 0.0
            elif pbj and not dbj:
                multiplier = 2.5
            elif dv > 21 or pv > dv:
                multiplier = 2.0
            elif pv == dv:
                multiplier = 1.0
            result.update(player=player, dealer=dealer, player_total=pv,
                          dealer_total=dv, multiplier=multiplier)
        payout = int(bet * multiplier)
        if payout > 0:
            credit(uid, currency_id, payout, "demo_win", sid)
        finish_session(sid, "won" if payout > bet else ("cashed_out" if payout == bet else "lost"),
                       result)
        result.update(ok=True, session_id=sid, payout_minor=payout,
                      balance_minor=wallet_balance(uid, currency_id), demo_only=True)
        return jsonify(result)
    except ValueError as exc:
        return jsonify(ok=False, error=str(exc)), 400


def register_game_backend(app):
    initialize_database()
    app.register_blueprint(bp)
    socketio.init_app(app, cors_allowed_origins=[])

    @socketio.on("connect")
    def on_connect(auth):
        auth = auth or {}
        user = verify_init_data(str(auth.get("init_data", "")))
        if not user:
            return False
        uid, _ = ensure_user(user)
        join_room(f"user:{uid}")
        emit("socket:ready", {"ok": True, "demo_only": True})

    return socketio
