"""Run every lesson's example.py and compare what it prints with the output shown in the book.

Usage: python3 scripts/check_examples.py <content_root>
"""

from __future__ import annotations

import dataclasses
import difflib
import json
import os
import pathlib
import re
import subprocess
import sys

TIMEOUT_SECONDS = 10
RUNNABLE_KINDS = {"example"}
NOTE_LINE = re.compile(r"^(\d+)(?:-(\d+))?:\s")
# Tracebacks name files by absolute path, which differs per machine; the book shows only the file name.
TRACEBACK_FILE = re.compile(r'File "[^"]*?([^/\\"]+\.py)"')


@dataclasses.dataclass(frozen=True)
class Summary:
    checked: int
    skipped: int
    failed: int
    failures: tuple[str, ...]


def read_meta(folder: pathlib.Path) -> dict:
    meta_path = folder / "meta.json"
    try:
        return json.loads(meta_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise ValueError(f"{meta_path} is not valid JSON: {error}") from error


def is_runnable_lesson(folder: pathlib.Path) -> bool:
    return read_meta(folder).get("kind") in RUNNABLE_KINDS


def normalise_newlines(text: str) -> str:
    return text.replace("\r\n", "\n")


def outputs_match(expected: str, actual: str) -> bool:
    expected = normalise_newlines(expected)
    actual = normalise_newlines(actual)
    if expected == actual:
        return True
    # Editors often strip the final newline of a text file; one missing newline is not a real difference.
    is_actual_missing_newline = not actual.endswith("\n") and expected == actual + "\n"
    is_expected_missing_newline = not expected.endswith("\n") and expected + "\n" == actual
    return is_actual_missing_newline or is_expected_missing_newline


def parse_note_ranges(notes_text: str) -> list[tuple[int, int]]:
    ranges: list[tuple[int, int]] = []
    for line_number, line in enumerate(normalise_newlines(notes_text).split("\n"), start=1):
        if line.strip() == "" or line.startswith((" ", "\t")):
            continue
        match = NOTE_LINE.match(line)
        if match is None:
            raise ValueError(f"notes.md line {line_number}: expected '<line>: text' or '<from>-<to>: text'")
        start = int(match.group(1))
        end = int(match.group(2) or start)
        if start > end:
            raise ValueError(f"notes.md line {line_number}: range {start}-{end} runs backwards")
        ranges.append((start, end))
    return ranges


def describe_difference(label: str, expected: str, actual: str) -> str:
    diff = difflib.unified_diff(
        normalise_newlines(expected).splitlines(),
        normalise_newlines(actual).splitlines(),
        fromfile=f"expected {label}",
        tofile=f"actual {label}",
        lineterm="",
    )
    return f"{label} differs\n" + "\n".join(diff)


def check_notes(folder: pathlib.Path) -> list[str]:
    notes_path = folder / "notes.md"
    if not notes_path.exists():
        return []
    line_count = len(normalise_newlines((folder / "example.py").read_text(encoding="utf-8")).rstrip("\n").split("\n"))
    try:
        ranges = parse_note_ranges(notes_path.read_text(encoding="utf-8"))
    except ValueError as error:
        return [str(error)]
    return [
        f"note references line {end} but example.py has {line_count} lines"
        for _, end in ranges
        if end > line_count
    ]


def run_example(folder: pathlib.Path) -> subprocess.CompletedProcess[str]:
    stdin_path = folder / "stdin.txt"
    stdin_text = stdin_path.read_text(encoding="utf-8") if stdin_path.exists() else None
    return subprocess.run(
        [sys.executable, "example.py"],
        cwd=folder,
        input=stdin_text,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=TIMEOUT_SECONDS,
        env={**os.environ, "PYTHONHASHSEED": "0", "PYTHONIOENCODING": "utf-8", "PWD": str(folder.resolve())},
    )


def check_lesson(folder: pathlib.Path) -> list[str]:
    meta = read_meta(folder)
    example_path = folder / "example.py"
    output_path = folder / "output.txt"
    if not example_path.exists():
        return ["example.py is missing"]
    if not output_path.exists():
        return ["output.txt is missing"]

    reasons = check_notes(folder)
    try:
        completed = run_example(folder)
    except subprocess.TimeoutExpired:
        return [*reasons, f"timed out after {TIMEOUT_SECONDS}s"]

    stderr_path = folder / "stderr.txt"
    is_error_expected = stderr_path.exists()
    if meta.get("nondeterministic", False):
        if completed.returncode != 0:
            reasons.append(f"exited with code {completed.returncode}\n{completed.stderr}")
        return reasons

    if completed.returncode != 0 and not is_error_expected:
        reasons.append(f"exited with code {completed.returncode} but no stderr.txt exists\n{completed.stderr}")
    expected_stdout = output_path.read_text(encoding="utf-8")
    if not outputs_match(expected_stdout, completed.stdout):
        reasons.append(describe_difference("stdout", expected_stdout, completed.stdout))
    if is_error_expected:
        actual_stderr = TRACEBACK_FILE.sub(r'File "\1"', completed.stderr)
        expected_stderr = stderr_path.read_text(encoding="utf-8")
        if not outputs_match(expected_stderr, actual_stderr):
            reasons.append(describe_difference("stderr", expected_stderr, actual_stderr))
    return reasons


def find_lesson_folders(content_root: pathlib.Path) -> list[pathlib.Path]:
    return sorted(meta_path.parent for meta_path in content_root.rglob("meta.json"))


def check_content_root(content_root: pathlib.Path, timeout_seconds: int = TIMEOUT_SECONDS) -> Summary:
    global TIMEOUT_SECONDS
    original_timeout = TIMEOUT_SECONDS
    TIMEOUT_SECONDS = timeout_seconds
    checked = 0
    skipped = 0
    failures: list[str] = []
    try:
        for folder in find_lesson_folders(content_root):
            if not is_runnable_lesson(folder):
                skipped += 1
                continue
            checked += 1
            failures.extend(f"FAIL {folder}: {reason}" for reason in check_lesson(folder))
    finally:
        TIMEOUT_SECONDS = original_timeout
    failed_folders = {failure.split(":", 1)[0] for failure in failures}
    return Summary(checked=checked, skipped=skipped, failed=len(failed_folders), failures=tuple(failures))


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print("usage: python3 scripts/check_examples.py <content_root>", file=sys.stderr)
        return 2
    content_root = pathlib.Path(argv[1])
    if not content_root.is_dir():
        print(f"content root not found: {content_root}", file=sys.stderr)
        return 2
    summary = check_content_root(content_root)
    for failure in summary.failures:
        print(failure)
    print(f"checked {summary.checked} lessons, {summary.skipped} skipped, {summary.failed} failed")
    return 1 if summary.failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
