"""Keeps tasks in a list while the program runs."""

from todo.models import Task


class TaskList:
    """An ordered collection of tasks."""

    def __init__(self):
        self.tasks = []

    def add(self, title):
        task = Task(title)
        self.tasks.append(task)
        return task

    def complete(self, title):
        for task in self.tasks:
            if task.title == title:
                task.complete()
                return
        raise ValueError(f"No task called {title!r}")

    def remaining(self):
        return [task for task in self.tasks if not task.is_done]
