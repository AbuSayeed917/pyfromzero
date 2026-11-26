import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).parent))

import check_examples  # noqa: E402

FIXTURES = pathlib.Path(__file__).parent / "fixtures"


class CheckLessonTests(unittest.TestCase):
    def test_matching_output_passes(self):
        folder = FIXTURES / "pass-basic"

        reasons = check_examples.check_lesson(folder)

        self.assertEqual(reasons, [])

    def test_different_output_fails(self):
        folder = FIXTURES / "fail-output"

        reasons = check_examples.check_lesson(folder)

        self.assertEqual(len(reasons), 1)
        self.assertIn("stdout differs", reasons[0])

    def test_crlf_and_missing_final_newline_pass(self):
        folder = FIXTURES / "crlf-output"

        reasons = check_examples.check_lesson(folder)

        self.assertEqual(reasons, [])

    def test_expected_stderr_is_compared(self):
        folder = FIXTURES / "stderr-path"

        reasons = check_examples.check_lesson(folder)

        self.assertEqual(reasons, [])

    def test_transcript_lessons_are_skipped(self):
        folder = FIXTURES / "transcript"

        is_runnable = check_examples.is_runnable_lesson(folder)

        self.assertFalse(is_runnable)

    def test_nondeterministic_only_needs_clean_exit(self):
        folder = FIXTURES / "nondeterministic"

        reasons = check_examples.check_lesson(folder)

        self.assertEqual(reasons, [])

    def test_note_beyond_last_line_fails(self):
        folder = FIXTURES / "bad-note-line"

        reasons = check_examples.check_lesson(folder)

        self.assertTrue(any("note references line 9" in reason for reason in reasons), reasons)

    def test_infinite_loop_times_out(self):
        folder = FIXTURES / "timeout"
        original_timeout = check_examples.TIMEOUT_SECONDS
        check_examples.TIMEOUT_SECONDS = 1

        try:
            reasons = check_examples.check_lesson(folder)
        finally:
            check_examples.TIMEOUT_SECONDS = original_timeout

        self.assertTrue(any("timed out after 1s" in reason for reason in reasons), reasons)


class OutputsMatchTests(unittest.TestCase):
    def test_single_missing_final_newline_is_equal(self):
        self.assertTrue(check_examples.outputs_match("a\n", "a"))

    def test_trailing_space_is_a_difference(self):
        self.assertFalse(check_examples.outputs_match("a\n", "a "))

    def test_extra_blank_line_is_a_difference(self):
        self.assertFalse(check_examples.outputs_match("a\n\n", "a\n"))


class ParseNoteRangesTests(unittest.TestCase):
    def test_single_lines_ranges_and_continuations(self):
        notes_text = "1: one\n2-3: two\n  continued\n"

        ranges = check_examples.parse_note_ranges(notes_text)

        self.assertEqual(ranges, [(1, 1), (2, 3)])

    def test_malformed_line_raises(self):
        with self.assertRaisesRegex(ValueError, "line 1"):
            check_examples.parse_note_ranges("x: bad\n")


class CheckContentRootTests(unittest.TestCase):
    def test_summary_counts_checked_skipped_failed(self):
        summary = check_examples.check_content_root(FIXTURES, timeout_seconds=1)

        self.assertEqual(summary.checked, 7)
        self.assertEqual(summary.skipped, 1)
        self.assertEqual(summary.failed, 3)


if __name__ == "__main__":
    unittest.main()
