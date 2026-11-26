"""Request every "Go deeper" link in the book and report the ones that no longer work.

Usage: python3 scripts/check_links.py <content_root>
"""

from __future__ import annotations

import concurrent.futures
import json
import pathlib
import sys
import urllib.error
import urllib.request

TIMEOUT_SECONDS = 15
MAX_WORKERS = 8
USER_AGENT = "pyfromzero-link-checker/1.0"
# Some servers refuse HEAD but serve GET; retry those with GET before calling the link broken.
RETRY_WITH_GET = {403, 405, 501}
# 429 means "too many requests": the page exists, the site is only rate-limiting us.
RATE_LIMITED = 429


def collect_links(content_root: pathlib.Path) -> dict[str, list[str]]:
    lessons_by_url: dict[str, list[str]] = {}
    for meta_path in sorted(content_root.rglob("meta.json")):
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        lesson_name = meta_path.parent.relative_to(content_root).as_posix()
        for link in meta.get("links", []):
            lessons_by_url.setdefault(link["url"], []).append(lesson_name)
    return lessons_by_url


def request_status(url: str, method: str) -> int:
    request = urllib.request.Request(url, method=method, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code


def check_url(url: str) -> str | None:
    try:
        status = request_status(url, "HEAD")
        if status in RETRY_WITH_GET:
            status = request_status(url, "GET")
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        return f"unreachable: {error}"
    is_broken = status >= 400 and status != RATE_LIMITED
    return f"HTTP {status}" if is_broken else None


def find_broken_links(content_root: pathlib.Path) -> list[str]:
    lessons_by_url = collect_links(content_root)
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        problems = dict(zip(lessons_by_url, executor.map(check_url, lessons_by_url)))
    return [
        f"BROKEN {', '.join(lessons_by_url[url])}: {url} ({problem})"
        for url, problem in problems.items()
        if problem is not None
    ]


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print("usage: python3 scripts/check_links.py <content_root>", file=sys.stderr)
        return 2
    content_root = pathlib.Path(argv[1])
    broken = find_broken_links(content_root)
    for line in broken:
        print(line)
    print(f"checked {len(collect_links(content_root))} links, {len(broken)} broken")
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
