# Static file server for local playtesting that tells the browser never to cache, so ES module edits show up on reload.
import http.server, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

http.server.ThreadingHTTPServer(("", int(sys.argv[1])), NoCache).serve_forever()
