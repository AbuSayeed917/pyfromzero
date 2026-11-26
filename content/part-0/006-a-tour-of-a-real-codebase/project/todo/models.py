"""The data the app works with: a single task."""


class Task:
    """One thing to do, with a title and whether it is done."""

    def __init__(self, title):
        self.title = title
        self.is_done = False

    def complete(self):
        self.is_done = True

    def __str__(self):
        mark = "x" if self.is_done else " "
        return f"[{mark}] {self.title}"
