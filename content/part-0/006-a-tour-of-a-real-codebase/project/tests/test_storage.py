import unittest

from todo import TaskList


class TaskListTests(unittest.TestCase):
    def test_completed_tasks_are_not_remaining(self):
        tasks = TaskList()
        tasks.add("Read")
        tasks.add("Write")

        tasks.complete("Read")

        self.assertEqual([task.title for task in tasks.remaining()], ["Write"])

    def test_completing_an_unknown_task_raises(self):
        tasks = TaskList()

        with self.assertRaises(ValueError):
            tasks.complete("Nothing")


if __name__ == "__main__":
    unittest.main()
