"""Entry point: run this file to see the app work."""

from todo import TaskList


def main():
    tasks = TaskList()
    tasks.add("Read lesson 1")
    tasks.add("Read lesson 2")
    tasks.add("Make tea")
    tasks.complete("Make tea")

    print("My tasks:")
    for task in tasks.tasks:
        print(task)
    print(f"{len(tasks.remaining())} left to do")


if __name__ == "__main__":
    main()
