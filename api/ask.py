"""Gemini endpoint used on Vercel and by the local server."""

import json
import os
import time
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from threading import Lock

import requests

ROOT = Path(__file__).resolve().parents[1] / "public"
KEY_FILE = Path.home() / ".config/launchpad/gemini.key"
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
report = json.loads((ROOT / "report.json").read_text())
instructions = (
    """You are Launchpad, a JSSATE Bengaluru placement assistant. Answer only placement, career and interview questions in plain text, under 120 words. Give specific steps for preparation, labelled as general advice. For college facts use ONLY this 2023 batch company report. Never infer eligibility, future drives, placement rate or individual students. No current schedules or cutoffs are available. Refer to placements@jssateb.ac.in. Each row is company, eight branch counts in branches order, total offers, CTC in lakh INR. Branch counts disagree with total offers in some rows; use the published column appropriate to the question. Do not sum branch totals for overall offers. Multiple rows can belong to the same recruiter. Cite JSSATEB 2023 for historical figures.\n"""
    + json.dumps(report)
)
lock = Lock()
calls = []
cache = {}


def ask(question):
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key and not os.getenv("VERCEL") and KEY_FILE.exists():
        key = KEY_FILE.read_text().strip()
    if not key:
        return 503, "Gemini is not configured. Local reports still work."
    with lock:
        now = time.monotonic()
        for item, (stamp, _) in list(cache.items()):
            if now - stamp > 86400:
                del cache[item]
        if question in cache:
            return 200, cache[question][1]
        calls[:] = [t for t in calls if now - t < 86400]
        if len(calls) >= 10 or (calls and now - calls[-1] < 15):
            return (
                429,
                "Demo quota guard: allow 15 seconds between questions, up to 10 per day per server session.",
            )
        calls.append(now)
    body = {
        "systemInstruction": {"parts": [{"text": instructions}]},
        "contents": [{"parts": [{"text": question}]}],
        "generationConfig": {"temperature": 0.2, "maxOutputTokens": 512},
    }
    try:
        response = requests.post(
            URL,
            headers={"x-goog-api-key": key},
            json=body,
            timeout=25,
            allow_redirects=False,
        )
        if response.status_code != 200:
            return (
                503,
                f"Gemini returned HTTP {response.status_code}. Local reports still work.",
            )
        result = response.json()["candidates"][0]["content"]["parts"]
        text = "".join(
            p.get("text", "") for p in result if not p.get("thought")
        ).strip()
        if not text:
            raise ValueError()
    except (requests.RequestException, ValueError, KeyError, IndexError, TypeError):
        return 503, "Gemini could not answer. Try the local placement report."
    with lock:
        cache[question] = (now, text)
    return 200, text


class handler(BaseHTTPRequestHandler):
    def reply(self, code, body, mime):
        self.send_response(code)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if self.headers.get_content_type() != "application/json":
            return self.reply(400, b"Expected JSON.", "text/plain")
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 5000:
                raise ValueError()
            q = json.loads(self.rfile.read(size))["question"]
            if not isinstance(q, str) or not 0 < len(q.strip()) <= 400:
                raise ValueError()
        except (ValueError, KeyError, TypeError):
            return self.reply(
                400, b"Please send a question of 1 to 400 characters.", "text/plain"
            )
        code, text = ask(q.strip())
        self.reply(code, text.encode(), "text/plain")
