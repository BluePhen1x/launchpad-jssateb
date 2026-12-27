"""Serve only the static app and its Gemini endpoint on the local network."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from api.ask import ROOT, handler


class LocalServer(SimpleHTTPRequestHandler, handler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_POST(self):
        if self.path != "/api/ask":
            return self.send_error(404)
        return super().do_POST()


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8181), LocalServer).serve_forever()
