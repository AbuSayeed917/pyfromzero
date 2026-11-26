# pyfromzero: The Python Reading Book (Design)

Date: 2026-11-26 · Status: awaiting approval
Supersedes: the 2026-11-25 interactive-exercise design (deleted; the owner chose a reading book instead).

## 1. Intent

A free, open-source **online book** with one goal: **after reading it, a person can read and understand any Python code.**

- **No writing, no exercises, no tests for the reader.** The owner judged that practice platforms add complexity now. Reading is the product.
- **Immersion over isolation.** Most courses show `print` once and move on, so learners panic when `print` later appears inside a class or an API handler. This book follows one idea through *every* setting a programmer meets, so nothing looks alien.
- **Real vocabulary.** The explanations are granular and use proper terms, not analogies. The reader should finish able to *talk like a programmer*.
- **The owner learns Python by reading it,** in batches as lessons are written.

## 2. Structure

- The book has **Parts**, one per big idea: Part 1 `print`, Part 2 variables, and so on.
- Each Part has **Lessons**, and Lessons are grouped into **Sections**, one per setting (functions, OOP, trees, …).
- **Part 0, "Before you read":** five short lessons:
  1. what a program is
  2. how programmers think: understand the problem, break it down, spot patterns, plan before code (Pólya)
  3. low-level vs high-level languages
  4. why Python
  5. how to read this book, plus the reading list. The books: *Think Python* (free online), *Automate the Boring Stuff with Python* (free online), *Python Crash Course*, *Think Like a Programmer*, *How to Solve It*, *Code*.
- **Part 1, `print` everywhere:** about 110 lessons (draft table of contents in §8).
- **Parts 2+** are decided after Part 1 is written and read. The owner has named variables as Part 2. This is YAGNI: no structure is built for Parts that don't exist yet.

**"Just enough" rule:** when a lesson uses a setting the reader hasn't formally studied (a class, a tree, an HTTP handler), it defines every term the code needs to be read. It goes no deeper; the full treatment comes in that idea's own Part.

## 3. Writing rules (apply to every lesson)

1. **Precise language, no analogies.** Write "a variable is a name bound to an object", not "a variable is like a box".
2. **Every term is defined the first time it appears** in the book, in one or two plain sentences. Later lessons link back to the glossary instead of redefining it.
3. **Granular:** explain each token that matters. That includes keywords, punctuation (`:` `()` `,`), indentation and order of execution.
4. **Short sentences.** One idea per sentence. No jargon left unexplained.
5. **Every code example is real, runnable Python 3.** Output shown in the book is exactly what Python prints (enforced, §6).
6. **Code grows across a Part.** Early examples are 1–5 lines. By the later Sections, examples are realistic files of 30–80 lines where `print` is one part among many, and the line-by-line notes focus on what the reader needs to follow the flow.

## 4. The lesson page

Every lesson has the same five blocks, in order:

1. **Title:** `Part 1 · Lesson 23: print inside a function`.
2. **Terms introduced:** a list of new terms with definitions. Each also feeds the glossary.
3. **The code:** a line-numbered code block, with syntax highlighting done at build time.
4. **Line by line:** notes keyed to line numbers.
   - On wide screens the notes sit beside the code.
   - On mobile they sit below it.
   - Hovering or focusing a note highlights its line, and the reverse.
5. **Output:** exactly what running the code prints. For lessons that read input, it shows the input used, marked as such.
6. **What to notice:** two to four sentences on the takeaway, sometimes with a short "compare with" example.

**Optional:** a **diagram** (static SVG made as a React component), used only where it genuinely helps reading. Examples: call stack for recursion, tree shape for traversal, object/reference arrows for mutability, the method lookup order (MRO) for multiple inheritance.

## 5. Site

**Pages**
- `/`: what the book is, who it's for, a "Start reading" link and a "Continue where you left off" link.
- `/contents`: all Parts, Sections and Lessons.
- `/part-1/<lesson-slug>`: a lesson page, with prev/next links and a breadcrumb.
- `/glossary`: every term A–Z, each linking to the lesson that introduced it.

**Navigation and search**
- A collapsible contents sidebar on desktop; a contents button on mobile.
- **Search** is client-side over a JSON index of lesson titles, terms and headings, generated at build time. It uses a simple word-match ranking in TypeScript with no new dependency, and is loaded only when the search box is opened.

**Reading memory**
- localStorage, under the key `pyfromzero.reading.v1`, holds the last lesson opened and which lessons have been opened.
- The contents page shows a ✓ on opened lessons.
- Without storage, everything still works and nothing is remembered.

**Look:** dark-first, light mode follows the system. A comfortable reading width (~70 characters for prose), large body text, monospace code, clear focus outlines.

**Accessibility:** semantic HTML (`<nav>`, `<main>`, `<article>`, `<ol>` for line notes), a skip link, and the whole site works by keyboard. Diagrams have text descriptions.

## 6. How it's built

**Stack and hosting**
- **Next.js (App Router) static export**, React 19, TypeScript strict, Tailwind CSS.
- **Hosting: GitHub Pages** (owner's choice). The site is served at `https://abusayeed917.github.io/pyfromzero/` with `basePath: '/pyfromzero'`, deployed by a GitHub Actions workflow on push to `main`.

**Lesson source format** (one folder per lesson):
```
content/part-1/023-print-inside-a-function/
  lesson.mdx      # frontmatter (title, number, section, terms) + prose blocks
  example.py      # the code shown in "The code"
  output.txt      # exact expected stdout
  notes.md        # line notes: "1: ...", "2-3: ..." (a line or a range)
  stdin.txt       # optional: input fed to the program
```
- Keeping code, output and notes as separate files means the code is real Python that tools can run, and the MDX stays readable.

**Packages**
- Rendering uses `@next/mdx` with build-time syntax highlighting via `shiki`.
- New packages to install, with the owner's OK given by approving this design: `@next/mdx`, `@mdx-js/loader`, `@mdx-js/react`, `@types/mdx`, `shiki`, `gray-matter`, `vitest`, `@playwright/test`.

**The quality gate: every example is run for real.**
- A Python script `scripts/check_examples.py` runs every `example.py` with Python 3.12+. It feeds `stdin.txt` if present, uses a 10 s timeout, and has `PYTHONHASHSEED=0`.
- It fails the build if stdout differs from `output.txt`, or if a lesson's `notes.md` names a line number the example doesn't have.
- It runs locally (`npm run check:examples`) and in CI before deploy.
- **Settings that can't run for real in CI become stdlib-only stand-ins,** so their output stays deterministic:
  - Network APIs and HTTP servers become functions that build request/response dicts, plus `json`.
  - Databases use in-memory `sqlite3`.
  - Randomness is always seeded.
  - Threads become lessons whose output is made deterministic with `join` order, or the lesson declares `nondeterministic: true` in frontmatter. The gate then only checks that it exits cleanly, and the page shows "your output order may differ".
  - NumPy/pandas lessons pin their packages in `requirements-examples.txt`.
- **Site tests:**
  - Vitest for the content loader, the notes parser, the search ranking and the reading-memory store.
  - Playwright for navigation, the sidebar, search, glossary links, line-note highlighting, mobile layout and keyboard use.

**Repo and licences**
- Public `AbuSayeed917/pyfromzero`, at `~/pyfromzero` locally.
- Commits authored as `Muhammad Abu Sayeed <133922166+AbuSayeed917@users.noreply.github.com>`.
- MIT for code, CC BY-SA 4.0 for the book text.
- Creating the GitHub repo and the first push need the owner's yes at that moment.

## 7. Goals, non-goals, anti-goals

**Goals for this project**
- The site.
- Part 0.
- Part 1, written and published in **batches of about 10 lessons**, so the owner reads each batch and steers before the next.

**Non-goals**
- Code editors, running code in the browser, exercises, quizzes, grading, accounts, comments.
- Parts 2+ (planned after Part 1).

**Anti-goals: failures even if it "works"**
- An example whose shown output is wrong.
- A term used before it is defined.
- Analogies standing in for real explanations.
- Walls of prose without code. Every lesson centres on one example.
- Lessons that teach a whole topic when they should only make its code readable (the "just enough" rule).
- Tracking, ads, cookie banners.

## 8. Draft table of contents: Part 1, `print` everywhere

About 110 lessons. Order and splits may change as lessons are written; the Sections are fixed.

**A. The workspace (7)**
1. What a `.py` file is and how Python runs it top to bottom
2. The terminal: running `python3 hello.py`, and where output appears
3. The REPL (`>>>`), and echo vs `print`
4. Comments and blank lines
5. Reading a traceback when `print` is misspelled
6. `pip` and virtual environments
7. Project folders and Git

**B. Bare print (10)**

8. A string literal
9. Quotes: single, double, triple, and quotes inside quotes
10. Integers and floats
11. Expressions and operator precedence
12. Several arguments and `sep`
13. `end`, and printing on one line
14. An empty `print()` and blank lines
15. Escape sequences: `\n`, `\t`, `\\`
16. `print` returns `None`
17. Printing other types: `True`, `None`, lists (the repr)

**C. Variables (6)**

18. Assignment, then printing the variable
19. Reassignment and order of execution
20. Naming rules and several variables
21. A variable name vs the string `"name"`
22. Mutability and references (list aliasing)
23. `None` and truthiness

**D. Numbers and strings (6)**

24. `/` vs `//` vs `%`, and int vs float
25. Concatenation and `str()`
26. String methods
27. Indexing and slicing
28. f-strings
29. Format specifiers: width, decimals, alignment (receipts and tables)

**E. Decisions (4)**

30. Booleans and comparisons
31. `if` / `else`
32. `elif` chains
33. `and` / `or` / `not`, and nested `if`

**F. Loops (6)**

34. `while`
35. `for` with `range`
36. `for` over strings and lists
37. `break` and `continue`
38. Nested loops and grid patterns
39. Accumulators, `enumerate`, `zip`

**G. Collections (6)**

40. Lists
41. Tuples and unpacking
42. Sets
43. Dictionaries
44. Nested data
45. Comprehensions

**H. Functions (7)**

46. `print` inside a function
47. Parameters and arguments
48. `return` vs `print`
49. Default and keyword arguments
50. `*args` and `**kwargs`
51. Scope: local and global
52. Closures, `lambda`, `map` / `filter` / `sorted(key=)`

**I. Errors, modules, files (7)**

53. `try` / `except`
54. `raise` and custom exceptions
55. `import` and `if __name__ == "__main__"`
56. The standard library: `math`, `random`, `collections`
57. Reading and writing files with `with`
58. `print(file=...)`, `pathlib`, and CSV
59. Never trusting input: validation basics

**J. Object-oriented programming (14)**

60. `class` and object
61. `__init__` and `self`
62. Instance vs class attributes
63. Instance, class and static methods
64. Encapsulation: `_name` and `__name`
65. `@property`
66. Abstraction and `abc`
67. Inheritance and `super()`
68. Polymorphism and duck typing
69. Multiple inheritance and MRO
70. Composition
71. `__str__` vs `__repr__`
72. Operator overloading and dunder methods
73. Dataclasses and enums

**K. Further Python (8)**

74. Iterators
75. Generators and `yield`
76. Decorators
77. Custom context managers
78. Type hints
79. Recursion, with an indented call trace
80. Unicode and bytes
81. Design patterns: Factory, Observer, Strategy, and SOLID before/after

**L. Debugging and code quality (4)**

82. Print debugging: tracing values
83. `print` vs `logging`
84. `print` vs `assert` and tests
85. PEP 8, and reading other people's code

**M. Data structures and algorithms (16)**

86. Big-O by counting steps
87. Stacks
88. Queues and `deque`
89. Linked lists
90. Binary trees and traversals
91. Binary search trees
92. Heaps
93. Tries
94. Graphs: BFS and DFS
95. Union-find
96. Linear and binary search
97. Bubble and insertion sort
98. Merge and quick sort
99. Hashing, two pointers, sliding window, prefix sums
100. Backtracking and greedy
101. Dynamic programming and bit manipulation

**N. Real programs (10)**

102. A console menu app
103. `sys.argv` and command-line tools
104. JSON
105. Dates and times
106. Regular expressions
107. HTTP requests and responses (stand-ins)
108. A backend request handler and server logs
109. SQLite
110. Threads and `asyncio`
111. NumPy and pandas output

**Batches:** Part 0 plus Lessons 1–10 first (with the site), then 10 lessons per batch.

## 9. Calls Claude made (owner can override)

- The name `pyfromzero`, the licences, and dark-first styling.
- Part 0 kept from the earlier design.
- Lesson folder format; the line-notes file syntax; Shiki for highlighting.
- Homemade search instead of a search library, to avoid another dependency.
- Reading memory in localStorage (last lesson and opened lessons); nothing more.
- Stand-ins for networked, database and nondeterministic examples, so every shown output is verified.
- Batches of about 10 lessons.
- The draft table of contents above.
- **URLs:** `/part-<n>/<slug>`, where the slug is the folder name without its number prefix (`023-print-inside-a-function` → `print-inside-a-function`). Part 0 lives at `/part-0/…`.
- **Each term is defined once.** The build fails if two lessons define the same term. "Never use a term before it's defined" can't be fully machine-checked, so it's an editorial rule.
- **Tracebacks:** the gate compares stdout with `output.txt`. Lessons that show an error also have `stderr.txt`, compared after replacing file paths with `example.py`. CI and local use **Python 3.14** (installed locally), so traceback wording matches what readers see.
- **Multi-file lessons** (imports, project folders) add a `files/` folder. Each file is shown as its own code block, and `example.py` stays the entry point that's run.
- **Terminal, REPL and Git lessons** (A.2, A.3, A.6, A.7) set `kind: transcript` in frontmatter and show a `session.txt` as a terminal session. These aren't executed by the gate; they are the only exemption besides `nondeterministic`.

## 10. Left to the builder

- Component boundaries and file names within the structure above.
- Visual styling details within the "Look" rules.
- Lesson prose, within the writing rules (§3) and the lesson page format (§4).

## 11. Addendum (2026-11-26): reader tools and codebase reading

Added by the owner during the build. Everything here stays free and works on a static site: there are no accounts and no server.

### 11.1 Keyboard reading
- On lesson pages, **←** opens the previous lesson and **→** the next.
- Keys are ignored while focus is in a text field, a textarea or an editable region, or when a modifier key (Ctrl/Cmd/Alt/Shift) is held.
- A one-line hint near the pager says "Tip: use ← → to turn pages".

### 11.2 Ask AI (owner's choice: open the reader's own AI in a new tab)
- **Selection toolbar.** Selecting text inside a lesson shows a small floating toolbar with **Ask Claude**, **Ask ChatGPT**, **Add note** and **Copy**. It is keyboard reachable: after selecting text with the keyboard, the toolbar can be focused with **Alt+A**.
- Each lesson also has an **"Ask AI about this lesson"** button that asks about the whole lesson, with no selection needed.
- **What gets opened:**
  - Claude: `https://claude.ai/new?q=<prompt>`
  - ChatGPT: `https://chatgpt.com/?q=<prompt>`
  - Both open in a new tab with `rel="noopener noreferrer"`.
- **The prompt:**
  ```
  I'm reading the free Python book pyfromzero: Part <n>, Lesson <m> "<title>" (<url>).
  About this passage:
  > <selection, truncated to 1,500 characters>
  Explain it in more detail for a beginner, using correct programming terms.
  ```
- Nothing is sent anywhere until the reader clicks. The selected text then goes to the AI service the reader chose, under their own account. The button's tooltip says so.

### 11.3 Bookmarks, notes and personal edits (the reader's library)
- **Storage:** everything is in the reader's browser under one localStorage key, `pyfromzero.library.v1`:
  ```ts
  { bookmarks: string[];                       // lesson ids
    notes: { id: string; lessonId: string; quote: string; text: string; createdAt: string }[];
    edits: Record<string, Record<string, string>> }  // lessonId → blockId → edited HTML
  ```
- **Bookmarks:** a ☆/★ toggle in each lesson header; bookmarked lessons are marked in the contents.
- **Notes:**
  - Select text, choose **Add note**, and type. The note stores the quoted text plus your note.
  - Notes are listed in a "My notes" panel at the end of the lesson, each editable and deletable.
  - Notes don't highlight text inside the lesson body (YAGNI); the quote shows what each one refers to.
- **Edit this lesson (your version):**
  - An **Edit** toggle makes the lesson's prose blocks editable in place: the intro, each term definition, each line note, and What to notice. Code, output and terminal sessions are never editable, so the verified examples can't drift.
  - **Save** stores each changed block. A banner then says "You're reading your edited version" with **Show original** and **Reset this lesson** buttons.
  - Saved HTML is **sanitised** (scripts, event handlers, `javascript:` links and iframes are removed) both on save and on import.
- **The `/library` page:**
  - Lists all bookmarks, all notes (grouped by lesson), and the lessons you've edited.
  - **Export** downloads `pyfromzero-library.json`; **Import** merges a file back in (with validation, and a summary of what was added).
  - **Clear everything** asks for confirmation first.
- **If storage is unavailable:** the tools are shown disabled, with the same "your browser is blocking storage" notice.

### 11.4 "Go deeper" links on every lesson
- `meta.json` gains `links: { title: string; url: string; kind: "docs" | "reading" }[]`. It is required (at least one link) for `example` and `transcript` lessons.
- Links prefer the **current** official documentation (`https://docs.python.org/3/…`, which always points at the latest Python 3), plus the official pages of tools such as pip, venv and Git.
- Rendered as a "Go deeper" section after What to notice.
- `scripts/check_links.py` (stdlib only) requests every link and fails on HTTP status 400 or above, or on timeouts. It runs on pull requests that touch `content/`, and **weekly** on a schedule, so a link that breaks later is noticed.

### 11.5 Learning to read a codebase
- **Part 0, new lesson 6, "A tour of a real codebase"** (essay): a small, realistic project (a to-do app of about 6 files: `main.py`, a `todo/` package with `models.py` (a class), `storage.py`, `__init__.py`, plus `tests/`, `README.md` and `requirements.txt`).
  - The folder tree is shown first, then each file in turn, with one or two sentences on what that file is *for*.
  - The reader is told explicitly not to understand every line yet, only to see that a codebase is a set of small, named files with clear jobs.
  - The project's files are real and run (checked by a test), even though the essay itself isn't gated.
- **Part 1, new Section "Reading a codebase"** (after Section I) with about 6 lessons:
  1. project layout
  2. modules and following an `import` to its file
  3. a class in its own file
  4. following one call across three files
  5. the entry point (`main.py`, `if __name__ == "__main__"`)
  6. reading tests to learn what code is supposed to do

  The Part 1 lesson count becomes about 117.
- **"Read the wild" blocks:** from Part 1 lesson 30 onward, some lessons end with a longer realistic file (30–80 lines) in which only the parts relevant to the lesson are annotated.
