"""Stands in for Gemini, so that both versions of the report can be compared exactly.

    uv run python evals/stand_in.py record   # asks the real Gemini what is not written down yet
    uv run python evals/stand_in.py replay   # gives only what is written down, and asks nobody
    uv run python evals/stand_in.py fresh    # asks the real Gemini every time, and writes nothing down

The three best models have few free requests a day, so they always answer "used up"
here, unless --best is given. Both versions then go on to the lighter models.

With --delay every saved reply takes the same time, so that two versions can be timed
fairly. The real service is quick at one moment and slow at the next.
"""

import argparse
import hashlib
import json
import os
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).parent
RECORDED = HERE / "recorded.json"
GOOGLE = "https://generativelanguage.googleapis.com"
BEST = {"gemini-3.6-flash", "gemini-3.7-flash", "gemini-3.8-flash"}


def key_of(body: dict) -> str:
    """The same question has the same key, however its JSON was written.

    The model is left out: when one of two models was too busy, the other's reply is used.
    """
    question = {name: value for name, value in body.items() if name != "model"}
    text = json.dumps(question, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(text.encode()).hexdigest()[:24]


def text_of(reply: dict) -> str:
    steps = [step for step in reply.get("steps", []) if step.get("type") == "model_output"]
    return "".join(part.get("text", "") for step in steps for part in step.get("content", []))


class StandIn:
    def __init__(self, mode: str = "replay", best: bool = False, delay: float = 0) -> None:
        self.mode, self.best, self.delay = mode, best, delay
        self.replies: dict[str, dict[str, str]] = {}
        if RECORDED.exists() and mode != "fresh":
            self.replies = json.loads(RECORDED.read_text("utf8"))
        self.asked: list[dict] = []
        self.unknown: list[dict] = []
        self.lock = threading.Lock()

    def answer(self, body: dict) -> tuple[int, dict]:
        if body["model"] in BEST and not self.best:
            return 429, {"error": "Limit of requests per day"}
        key = key_of(body)
        with self.lock:
            self.asked.append({"key": key, "model": body["model"]})
        with self.lock:
            known = self.replies.get(key, {})
        if body["model"] not in known and self.mode != "replay":
            status, reply = self.ask_google(key, body)
            if status == 200 or not known:
                return status, reply
        if not known:
            with self.lock:
                self.unknown.append(body)
            return 404, {"error": "This question was never recorded."}
        # Always the same model first, so that every run is the same.
        time.sleep(self.delay + (0.05 if body["model"].startswith("gemini-3.1") else 0))
        text = known.get(body["model"]) or next(iter(known.values()))
        return 200, {"steps": [{"type": "model_output", "content": [{"type": "text", "text": text}]}]}

    def ask_google(self, key: str, body: dict) -> tuple[int, dict]:
        request = urllib.request.Request(
            f"{GOOGLE}/v1beta/interactions",
            json.dumps(body).encode(),
            {"x-goog-api-key": os.environ["GEMINI_API_KEY"].strip(), "content-type": "application/json"},
        )
        started = time.perf_counter()
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                reply = json.load(response)
        except urllib.error.HTTPError as error:
            print(f"{body['model']} {error.code}", flush=True)
            return error.code, {"error": error.read().decode(errors="replace")[:500]}
        except Exception as error:
            print(f"{body['model']} {type(error).__name__}", flush=True)
            return 504, {"error": "no answer"}
        if self.mode == "record":
            with self.lock:
                self.replies.setdefault(key, {})[body["model"]] = text_of(reply)
                RECORDED.write_text(json.dumps(self.replies, indent=0, ensure_ascii=False), "utf8", newline="\n")
        print(f"{body['model']} 200 {time.perf_counter() - started:.1f}s", flush=True)
        return 200, reply


def serve(stand_in: StandIn, port: int = 0) -> ThreadingHTTPServer:
    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def reply(self, status: int, content: dict) -> None:
            data = json.dumps(content).encode()
            try:
                self.send_response(status)
                self.send_header("content-type", "application/json")
                self.send_header("content-length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
            except OSError:
                pass  # The app stopped waiting, because another model was quicker.

        def do_HEAD(self) -> None:
            self.send_response(200)
            self.send_header("content-length", "0")
            self.end_headers()

        def do_GET(self) -> None:
            self.reply(200, {"asked": stand_in.asked, "unknown": stand_in.unknown})

        def do_POST(self) -> None:
            body = json.loads(self.rfile.read(int(self.headers["content-length"])))
            self.reply(*stand_in.answer(body))

        def log_message(self, *_: object) -> None:
            pass

    class Server(ThreadingHTTPServer):
        # Many questions arrive at the same moment, and none may be turned away.
        request_queue_size = 256

        def handle_error(self, *_: object) -> None:
            pass  # The app hangs up when another model was quicker.

    server = Server(("127.0.0.1", port), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["record", "replay", "fresh"])
    parser.add_argument("--port", type=int, default=3299)
    parser.add_argument("--best", action="store_true", help="also ask the three best models")
    parser.add_argument("--delay", type=float, default=0, help="seconds before each saved reply")
    options = parser.parse_args()
    serve(StandIn(options.mode, options.best, options.delay), options.port)
    print(f"{options.mode} on port {options.port}", flush=True)
    threading.Event().wait()
