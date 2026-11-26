import http.server
import json
import pathlib
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).parent))

import check_links  # noqa: E402


class QuietHandler(http.server.BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.send_response(200 if self.path == "/ok" else 404)
        self.end_headers()

    def do_GET(self):
        self.do_HEAD()

    def log_message(self, *args):
        pass


class CheckLinksTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler)
        cls.base_url = f"http://127.0.0.1:{cls.server.server_address[1]}"
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def make_content(self, urls):
        root = pathlib.Path(tempfile.mkdtemp())
        lesson = root / "part-0" / "001-x"
        lesson.mkdir(parents=True)
        links = [{"title": url, "url": url, "kind": "docs"} for url in urls]
        (lesson / "meta.json").write_text(json.dumps({"title": "x", "links": links}))
        return root

    def test_working_link_passes(self):
        root = self.make_content([f"{self.base_url}/ok"])

        broken = check_links.find_broken_links(root)

        self.assertEqual(broken, [])

    def test_missing_page_is_reported(self):
        root = self.make_content([f"{self.base_url}/ok", f"{self.base_url}/missing"])

        broken = check_links.find_broken_links(root)

        self.assertEqual(len(broken), 1)
        self.assertIn("/missing", broken[0])
        self.assertIn("404", broken[0])

    def test_unreachable_host_is_reported(self):
        root = self.make_content(["http://127.0.0.1:9/nothing-listens-here"])

        broken = check_links.find_broken_links(root)

        self.assertEqual(len(broken), 1)


if __name__ == "__main__":
    unittest.main()
