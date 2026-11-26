import os
import pathlib
import subprocess
import sys
import unittest

LESSON = pathlib.Path(__file__).parent.parent / "content" / "part-0" / "006-a-tour-of-a-real-codebase"
PROJECT = LESSON / "project"
ENV = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1", "PWD": str(PROJECT)}


class TourProjectTests(unittest.TestCase):
    def test_main_prints_the_expected_output(self):
        expected = (LESSON / "project-output.txt").read_text(encoding="utf-8")

        completed = subprocess.run([sys.executable, "main.py"], cwd=PROJECT, capture_output=True, text=True, env=ENV, timeout=10)

        self.assertEqual(completed.returncode, 0, completed.stderr)
        self.assertEqual(completed.stdout, expected)

    def test_the_project_tests_pass(self):
        completed = subprocess.run(
            [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-t", "."],
            cwd=PROJECT,
            capture_output=True,
            text=True,
            env=ENV,
            timeout=30,
        )

        self.assertEqual(completed.returncode, 0, completed.stderr)


if __name__ == "__main__":
    unittest.main()
