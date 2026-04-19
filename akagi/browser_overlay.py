from __future__ import annotations

import json
import threading
import time
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from .libriichi_helper import meta_to_recommend
from .logger import logger
from .misc import MJAI_TILE_TO_UNICODE_NOSPACE

BROWSER_OVERLAY_HOST = "127.0.0.1"
BROWSER_OVERLAY_PORT = 17881

ACTION_NAME: dict[str, str] = {
    "dahai": "Dahai",
    "chi": "Chi",
    "pon": "Pon",
    "ankan": "Kan",
    "daiminkan": "Kan",
    "kakan": "Kan",
    "reach": "Reach",
    "hora": "Hora",
    "ryukyoku": "Ryukyoku",
    "none": "None",
    "nukidora": "Nukidora",
}


@dataclass
class BrowserOverlayPayload:
    status: str
    state: str
    port: int
    updated_at: float
    suggestion: dict[str, Any] | None
    recommendations: list[dict[str, Any]]

    def to_dict(self) -> dict[str, Any]:
        return {
            "status": self.status,
            "state": self.state,
            "port": self.port,
            "updated_at": self.updated_at,
            "suggestion": self.suggestion,
            "recommendations": self.recommendations,
        }


class BrowserOverlayState:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._payload = BrowserOverlayPayload(
            status="waiting",
            state="Waiting",
            port=BROWSER_OVERLAY_PORT,
            updated_at=time.time(),
            suggestion=None,
            recommendations=[],
        )

    def set(self, payload: BrowserOverlayPayload) -> None:
        with self._lock:
            self._payload = payload

    def get(self) -> dict[str, Any]:
        with self._lock:
            return self._payload.to_dict()


browser_overlay_state = BrowserOverlayState()


def _display_tile(tile: str | None) -> str:
    if tile is None:
        return "?"
    return MJAI_TILE_TO_UNICODE_NOSPACE.get(tile, tile)


def _build_best_action_payload(mjai_response: dict[str, Any], mjai_bot: Any) -> dict[str, Any]:
    action_type = mjai_response.get("type", "none")
    action = ACTION_NAME.get(action_type, "Unknown")
    tile = "?"
    consumed: list[str] = []

    if action_type in ("dahai", "nukidora"):
        tile = mjai_response.get("pai", "?")
    elif action_type in ("chi", "pon", "daiminkan", "kakan"):
        tile = mjai_response.get("pai", "?")
        consumed = list(mjai_response.get("consumed", []))
    elif action_type == "ankan":
        consumed = list(mjai_response.get("consumed", []))
        tile = consumed[0] if consumed else "?"
        consumed = consumed[1:] if len(consumed) > 1 else []
    elif action_type == "reach":
        tile = "?"
    elif action_type == "hora":
        if getattr(mjai_bot, "can_ron_agari", False):
            tile = getattr(mjai_bot, "last_kawa_tile", "?")
        elif getattr(mjai_bot, "can_tsumo_agari", False):
            tile = getattr(mjai_bot, "last_self_tsumo", "?")
    elif action_type == "ryukyoku":
        tile = "?"
    elif action_type == "none":
        tile = "?"
    else:
        tile = mjai_response.get("pai", "?")

    score: float | None = None
    if "meta" in mjai_response and "q_values" in mjai_response["meta"]:
        recommends = meta_to_recommend(mjai_response["meta"], getattr(mjai_bot, "is_3p", False))
        if recommends:
            score = float(recommends[0][1] * 100.0)

    return {
        "type": action_type,
        "action": action,
        "tile": tile,
        "tile_display": _display_tile(tile),
        "consumed": consumed,
        "score": score,
    }


def build_overlay_payload(mjai_response: dict[str, Any] | None, mjai_bot: Any) -> BrowserOverlayPayload:
    recommendations: list[dict[str, Any]] = []
    suggestion: dict[str, Any] | None = None

    if mjai_response:
        suggestion = _build_best_action_payload(mjai_response, mjai_bot)
        if "meta" in mjai_response and "q_values" in mjai_response["meta"]:
            recommends = meta_to_recommend(mjai_response["meta"], getattr(mjai_bot, "is_3p", False))
            for name, score in recommends[:3]:
                recommendations.append(
                    {
                        "name": name,
                        "display": _display_tile(name) if name in MJAI_TILE_TO_UNICODE_NOSPACE else ACTION_NAME.get(name, name),
                        "score": float(score * 100.0),
                    }
                )

    return BrowserOverlayPayload(
        status="ok" if suggestion else "waiting",
        state="Live" if suggestion else "Waiting",
        port=BROWSER_OVERLAY_PORT,
        updated_at=time.time(),
        suggestion=suggestion,
        recommendations=recommendations,
    )


class _OverlayRequestHandler(BaseHTTPRequestHandler):
    server_version = "AkagiOverlay/0.1"

    def _send_json(self, payload: dict[str, Any], status_code: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self) -> None:
        if self.path not in ("/", "/suggestion", "/health"):
            self._send_json({"error": "not found"}, status_code=404)
            return
        self._send_json(browser_overlay_state.get())

    def log_message(self, format: str, *args: Any) -> None:
        return


class _OverlayHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


class BrowserOverlayServer:
    def __init__(self, host: str = BROWSER_OVERLAY_HOST, port: int = BROWSER_OVERLAY_PORT) -> None:
        self.host = host
        self.port = port
        self._server: _OverlayHTTPServer | None = None
        self._thread: threading.Thread | None = None
        self.running = False

    def start(self) -> None:
        if self.running:
            return
        try:
            self._server = _OverlayHTTPServer((self.host, self.port), _OverlayRequestHandler)
        except OSError as exc:
            logger.error(f"Failed to start browser overlay server on {self.host}:{self.port}: {exc}")
            return

        self._thread = threading.Thread(target=self._server.serve_forever, daemon=True)
        self._thread.start()
        browser_overlay_state.set(
            BrowserOverlayPayload(
                status="waiting",
                state="Waiting",
                port=self.port,
                updated_at=time.time(),
                suggestion=None,
                recommendations=[],
            )
        )
        self.running = True
        logger.info(f"Browser overlay server started on {self.host}:{self.port}")

    def stop(self) -> None:
        if not self.running:
            return
        if self._server is not None:
            self._server.shutdown()
            self._server.server_close()
        if self._thread is not None:
            self._thread.join(timeout=5)
        self._server = None
        self._thread = None
        self.running = False
        logger.info("Browser overlay server stopped")
