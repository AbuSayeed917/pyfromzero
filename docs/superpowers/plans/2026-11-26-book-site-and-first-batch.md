# pyfromzero Book: Site + Part 0 + Part 1 Lessons 1–10 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the reading-book site on GitHub Pages with Part 0 (5 lessons) and Part 1 lessons 1–10. Every shown output must be verified by running the code.

**Architecture:**
- Lessons are folders of plain files: metadata JSON, a Python example, expected output, line notes, and an MDX "What to notice" body.
- A Node prebuild script generates a typed registry of MDX imports.
- Server components read the lesson files with `fs` at build time and render a fixed lesson layout.
- The site is a static export served under `/pyfromzero`.
- A stdlib-only Python script runs every example and compares its output exactly.

**Tech Stack:** Next.js 16.4 (App Router, `output: 'export'`), React 19, TypeScript strict, Tailwind CSS 4, `@next/mdx`, `shiki`, Vitest 5, Playwright 1.65, Python 3.14 (stdlib only, `unittest`).

**Spec:** `docs/superpowers/specs/2026-11-26-pyfromzero-book-design.md`

## Global Constraints

**Repo and git**
- The repo is `~/pyfromzero`, published as public GitHub `AbuSayeed917/pyfromzero`.
- Every commit is authored as `Muhammad Abu Sayeed <133922166+AbuSayeed917@users.noreply.github.com>`, set in repo-local git config in Task 1.
- `gh` must be on the AbuSayeed917 account. Creating the repo and the first push need the owner's yes in chat at that moment.

**Build and hosting**
- Static export, `basePath: '/pyfromzero'`, `images.unoptimized: true`. No server code.
- Served at `https://abusayeed917.github.io/pyfromzero/`.

**Dependencies**
- npm packages are limited to: `create-next-app` defaults, plus `@next/mdx @mdx-js/loader @mdx-js/react @types/mdx shiki vitest @playwright/test`.
- `gray-matter` from the spec is **not** needed (metadata is JSON; see the deviation below).
- Python tooling is stdlib only.

**URLs, ids and keys**
- URLs: `/part-<n>/<slug>`, where the slug is the folder name without its `NNN-` prefix.
- Lesson id: `part-<n>/<slug>`, the same as its URL path.
- Reading-memory localStorage key: `pyfromzero.reading.v1`.

**Example checking (the quality gate)**
- Examples run with **Python 3.14**, `PYTHONHASHSEED=0`, a 10 s timeout, and `cwd` = the lesson folder.
- stdout is compared to `output.txt`. If present, stderr is compared to `stderr.txt` after replacing absolute paths to `example.py` with `example.py`.
- Lesson `kind` is one of `example | transcript | essay`. `transcript` and `essay` lessons are not executed. `nondeterministic: true` lessons are executed but only required to exit with code 0.

**Lesson page and writing rules**
- Lesson page blocks, in order: Title, Terms introduced, The code, Line by line, Output, What to notice (+ optional diagram).
- Writing rules (spec §3): precise terms, no analogies, every term defined on first use, short sentences, every example real Python.
- **Each term is defined in exactly one lesson.** The build fails on a duplicate (case-insensitive).

**UI rules (CLAUDE.md)**
- Semantic HTML, keyboard-operable, skip link, mobile-first.
- No `style={{}}` except computed values. No empty `catch`. Booleans `is/has/should/can`.
- Dark-first with a `prefers-color-scheme: light` override.

**Licences:** `LICENSE` (MIT) and `LICENSE-CONTENT` (CC BY-SA 4.0, covers `content/`).

**Deviations from the spec (Claude's calls)**
1. Metadata lives in `meta.json` and the prose in `notice.mdx`, instead of one `lesson.mdx` with frontmatter. `@next/mdx` doesn't parse frontmatter without two more packages, and JSON needs none.
2. `kind: essay` is added for Part 0 lessons. These are conceptual chapters that may have no runnable example; their MDX body *is* the content, and the code/output blocks are omitted.

## Review Focus

1. **Output containing HTML-looking text or significant whitespace** (`<b>`, trailing spaces, blank lines). It must render literally, escaped, with whitespace preserved. (Task 4 test)
2. **A long code line on a 375 px phone.** The code block scrolls horizontally inside itself; the page body never scrolls sideways. (Task 4 test)
3. **Search queries with punctuation or no matches** (`print(`, `\n`, `zzz`). There's no crash, and "No results for …" appears. (Task 6 unit test)
4. **Reading memory pointing to a lesson that no longer exists** (a renamed slug). "Continue reading" falls back to the first lesson instead of a 404. (Task 7 test)
5. **`output.txt` saved with CRLF or without a final newline.** The checker normalises `\r\n` → `\n` and treats one missing final newline as equal. Any other difference fails. (Task 2 test)

---

### Task 1: Scaffold, static export, test harness

**Files:**
- Create: the project via `npx create-next-app@16.4.6 . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm` inside `~/pyfromzero`. Move `docs/` aside and back if the tool refuses a non-empty folder.
- Modify: `next.config.ts` (export, basePath, unoptimized images, `@next/mdx` wrapper, `pageExtensions: ['ts','tsx','md','mdx']`), `package.json` scripts.
- Create:
  - `src/mdx-components.tsx`
  - `vitest.config.ts`
  - `playwright.config.ts`
  - `scripts/serve-out.mjs`
  - `LICENSE`, `LICENSE-CONTENT`, `README.md`, `.gitignore` additions (`src/content/generated/`)
- Test: `e2e/smoke.spec.ts`

**Interfaces:**
- Produces these npm scripts:
  - `test` (vitest), `e2e` (playwright), `typecheck` (`tsc --noEmit`), `lint`
  - `check:examples` (`python3 scripts/check_examples.py content`)
  - `prebuild` and `predev` (`node scripts/generate-registry.mjs`; a stub that writes an empty registry until Task 3)

- [ ] **Step 1:** Scaffold, install the allowed packages, run `npx playwright install chromium`. Run `git init` and set the repo-local `user.name` / `user.email` per Global Constraints.
- [ ] **Step 2:** Write `scripts/serve-out.mjs` (Node `http`/`fs` only). It serves `out/` under `/pyfromzero` on port 4173, resolves `/x/` → `x/index.html` and `/x` → `x.html`, and returns 404 otherwise. Set Playwright `webServer.command` to `npm run build && node scripts/serve-out.mjs` and `baseURL` to `http://localhost:4173`.
- [ ] **Step 3: Write the failing test** `smoke.spec.ts › home renders under basePath`: `page.goto('/pyfromzero/')`, then expect `getByRole('heading', { level: 1 })` to contain `pyfromzero`.
- [ ] **Step 4:** Run `npm run e2e`. Expected: FAIL.
- [ ] **Step 5:** Configure `next.config.ts`. Make `src/app/page.tsx` a minimal `<main><h1>pyfromzero</h1></main>`. Write the README: purpose, `npm run dev`, `npm run check:examples`, licences.
- [ ] **Step 6:** Run `npm run e2e && npm run typecheck && npm run lint`. Expected: PASS.
- [ ] **Step 7:** Commit: `chore: scaffold static Next.js book site with test harness`.

### Task 2: Example checker (Python)

**Files:**
- Create:
  - `scripts/check_examples.py`
  - `scripts/test_check_examples.py`
  - fixtures under `scripts/fixtures/` (`pass-basic/`, `fail-output/`, `crlf-output/`, `stderr-path/`, `transcript/`, `nondeterministic/`, `bad-note-line/`, `timeout/`), each a mini lesson folder with `meta.json`

**Interfaces:**
- Produces:
  - CLI: `python3 scripts/check_examples.py <content_root>`. It exits `0` when all lessons pass. Otherwise it exits `1` and prints one line per failure: `FAIL <lesson folder>: <reason>`, plus a unified diff for output mismatches. Last line: `checked N lessons, M skipped, K failed`.
  - `check_lesson(folder: pathlib.Path) -> list[str]`, returning failure reasons (an empty list means pass).
  - `outputs_match(expected: str, actual: str) -> bool`.
  - `parse_note_ranges(notes_text: str) -> list[tuple[int, int]]`
    - A note line matches `^(\d+)(?:-(\d+))?:\s` at column 0.
    - Indented lines continue the previous note.
    - A malformed non-indented line raises `ValueError` naming the line.
- `meta.json` fields read by the checker: `kind`, `nondeterministic` (optional, default false). A lesson folder is any folder containing `meta.json`.

- [ ] **Step 1: Write failing `unittest` tests (AAA), one per fixture:**
  - `pass-basic` → `[]`
  - `fail-output` → one reason containing `stdout differs`
  - `crlf-output` → `[]`, and `outputs_match("a\n", "a")` is `True`; `outputs_match("a\n", "a ")` is `False`
  - `stderr-path` (a NameError example) → `[]`
  - `transcript` → skipped and counted as skipped
  - `nondeterministic` → `[]` even though `output.txt` differs
  - `bad-note-line` (a note references line 9 of a 3-line example) → a reason containing `note references line 9`
  - `timeout` (`while True: pass`) → a reason containing `timed out after 10s`. Patch the timeout to 1 s in the test via a module constant `TIMEOUT_SECONDS`.
- [ ] **Step 2:** Run `python3 -m unittest scripts/test_check_examples.py -v`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement with `subprocess.run([sys.executable, "example.py"], cwd=folder, input=stdin, capture_output=True, text=True, timeout=TIMEOUT_SECONDS, env={**os.environ, "PYTHONHASHSEED": "0"})`. When `stderr.txt` exists, normalise stderr by replacing `str(folder / "example.py")` with `example.py`. A missing `output.txt` for `kind: example` is a failure.
- [ ] **Step 4:** Run the tests. Expected: PASS. Run `npm run check:examples` on the empty `content/`. Expected: `checked 0 lessons, 0 skipped, 0 failed`.
- [ ] **Step 5:** Commit: `feat: example checker that runs every lesson for real`.

### Task 3: Content loader, registry and glossary

**Files:**
- Create:
  - `src/content/types.ts`
  - `src/content/notes.ts` + `notes.test.ts`
  - `src/content/loadBook.ts` + `loadBook.test.ts`
  - `src/content/glossary.ts` + `glossary.test.ts`
  - `content/book.json`
  - `scripts/generate-registry.mjs`
  - test fixtures in `src/content/__fixtures__/book/`

**Interfaces:**
- `content/book.json`: `{ "parts": [ { "number": 0, "title": "Before you read", "sections": [ { "id": "intro", "title": "Before you read" } ] }, { "number": 1, "title": "print, everywhere", "sections": [ {"id":"A","title":"The workspace"}, {"id":"B","title":"Bare print"} ] } ] }`. Later batches append sections.
- `meta.json` per lesson: `{ "title": string, "section": string, "kind": "example"|"transcript"|"essay", "nondeterministic"?: boolean, "intro"?: string, "terms": [{ "term": string, "definition": string }] }`.
- Produces (`types.ts`):
  ```ts
  export type LessonKind = 'example' | 'transcript' | 'essay';
  export type Term = { term: string; definition: string };
  export type LineNote = { from: number; to: number; text: string };
  export type SourceFile = { name: string; source: string };
  export type Lesson = {
    id: string; part: number; number: number; slug: string; title: string;
    sectionId: string; kind: LessonKind; isNondeterministic: boolean; intro: string | null;
    terms: readonly Term[]; example: string | null; files: readonly SourceFile[];
    stdin: string | null; output: string | null; stderr: string | null;
    session: string | null; notes: readonly LineNote[];
  };
  export type Section = { id: string; title: string; lessons: readonly Lesson[] };
  export type Part = { number: number; title: string; sections: readonly Section[] };
  export type Book = { parts: readonly Part[]; lessons: readonly Lesson[] }; // lessons in reading order
  export type GlossaryEntry = Term & { lessonId: string; lessonTitle: string };
  ```
- Produces:
  - `parseNotes(raw: string): LineNote[]`: the same syntax as the Python parser. Throws `Error("notes.md line <n>: expected '<line>: text' or '<from>-<to>: text'")`, and throws when `from > to`.
  - `loadBook(contentRoot: string): Book`: synchronous `fs`.
    - Folders are `content/part-<n>/<NNN>-<slug>/`, where `NNN` gives the lesson number and order.
    - Throws on: an unknown `section` id, a missing required file for its kind (`example` needs `example.py` and `output.txt`; `transcript` needs `session.txt`; every kind needs `notice.mdx`), or a duplicate slug within a part.
  - `getLessonNeighbours(book: Book, id: string): { previous: Lesson | null; next: Lesson | null }`: across part boundaries.
  - `buildGlossary(book: Book): GlossaryEntry[]`: sorted A–Z case-insensitively. Throws `Error('Term "<t>" is defined in both <id1> and <id2>')`.
  - `scripts/generate-registry.mjs` writes `src/content/generated/registry.ts`, exporting `noticeRegistry: Record<string, () => Promise<{ default: React.ComponentType }>>`, which maps each lesson id to `() => import('../../../content/part-1/001-…/notice.mdx')`.
  - `src/content/book.ts`: `getBook(): Book` (memoised `loadBook(path.join(process.cwd(), 'content'))`).

- [ ] **Step 1: Write failing Vitest tests:**
  - **notes:**
    - `"1: a\n2-3: b\n  more"` → `[{from:1,to:1,text:'a'},{from:2,to:3,text:'b more'}]`
    - `"x: bad"` throws `/notes.md line 1/`
    - `"3-2: x"` throws
  - **loadBook** over the fixture book (2 parts, 3 lessons):
    - the lesson order and ids are `part-0/hello`, `part-1/first`, `part-1/second`
    - the `transcript` lesson has `example === null` and a non-null `session`
    - a fixture with an unknown section throws `/unknown section/`
  - **neighbours:** the first lesson has `previous === null`; the last has `next === null`; `part-0/hello.next.id === 'part-1/first'`
  - **glossary:** sorted; a duplicate `"String"` / `"string"` throws `/defined in both/`
- [ ] **Step 2:** Run `npm run test`. Expected: FAIL.
- [ ] **Step 3:** Implement the types, notes, loadBook, glossary, book.ts and the registry script.
- [ ] **Step 4:** Run `npm run test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: content loader, glossary and MDX registry`.

### Task 4: Lesson page

**Files:**
- Create:
  - `src/app/[partSegment]/[slug]/page.tsx` (`generateStaticParams` emits `partSegment: "part-<n>"`; `dynamicParams = false`)
  - `src/components/lesson/TermsList.tsx`
  - `src/components/lesson/CodeWithNotes.tsx` (client, for highlighting)
  - `src/components/lesson/highlight.ts` (server)
  - `src/components/lesson/OutputBlock.tsx`
  - `src/components/lesson/TranscriptBlock.tsx`
  - `src/components/lesson/LessonPager.tsx`
  - `src/components/lesson/Breadcrumb.tsx`
  - a test fixture lesson `content/part-1/000-render-fixture/`, excluded from production by `meta.json` `"isFixture": true` (filtered from the contents, search and sitemap, but still built so e2e can reach it)
- Test: `e2e/lesson-page.spec.ts`

**Interfaces:**
- Consumes: `getBook`, `getLessonNeighbours`, `noticeRegistry`.
- Produces:
  - `highlightPython(source: string): Promise<string>`: Shiki `codeToHtml` with themes `{ dark: 'github-dark', light: 'github-light' }`, plus a transformer adding `data-line="<n>"` to each `.line` span.
  - `<CodeWithNotes html: string; notes: readonly LineNote[]; fileName: string>`
    - Desktop (≥ 1024 px): two columns. Mobile: notes below.
    - Notes are an `<ol>` of buttons labelled `Line 2–3`.
    - Hovering or focusing a note adds `is-highlighted` to its lines. Hovering or focusing a code line highlights its note and scrolls it into view on desktop.
  - `<OutputBlock text: string; label: 'Output' | 'Error output' | 'Input given'>`: a `<pre>` with escaped text and preserved whitespace.
  - `<TranscriptBlock session: string>`: a terminal-styled `<pre>`. Lines starting with `$ ` or `>>> ` are rendered as the typed command.
  - Page layout:
    - `h1` is `Part <n> · Lesson <number>: <title>`; `intro` is shown below it.
    - Then: TermsList (as a `<dl>`), the code (`example.py` then each `files/` file, each with notes for `example.py` only), Input given (if stdin), Output, Error output (if stderr), "What to notice" (`noticeRegistry[id]`), then LessonPager.
    - `essay` lessons render only the title, terms and MDX body.
    - `nondeterministic` lessons show the note "Your output order may differ."

- [ ] **Step 1:** Write the fixture lesson:
  - `example.py`: 4 lines, one of them a 160-character string, and a print of `"<b>bold?</b>   "` with trailing spaces
  - `output.txt`: matching
  - `notes.md` covering lines `1` and `2-3`
  - a `notice.mdx` paragraph
- [ ] **Step 2: Write failing e2e tests** in `lesson-page.spec.ts`:
  - the heading text matches `/Part 1 · Lesson 0:/`
  - the output `<pre>` text contains `<b>bold?</b>   ` literally, and `page.locator('pre b')` has count 0 (Review Focus 1)
  - focusing the note button "Line 2–3" gives the `is-highlighted` class to code lines 2 and 3 only
  - at 375×812, `document.documentElement.scrollWidth <= 375` and the code block's `scrollWidth > clientWidth` (Review Focus 2)
  - Tab order reaches the notes after the code
- [ ] **Step 3:** Run `npm run e2e -- lesson-page`. Expected: FAIL.
- [ ] **Step 4:** Implement the components and page (`generateStaticParams` from `getBook().lessons`, `dynamicParams = false`). Add `npm run check:examples` to the `pretest:e2e` chain so the fixture is verified too.
- [ ] **Step 5:** Run `npm run e2e -- lesson-page && npm run check:examples`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat: lesson page with line notes, output and transcripts`.

### Task 5: Contents, sidebar, glossary page, layout

**Files:**
- Create:
  - `src/app/contents/page.tsx`
  - `src/app/glossary/page.tsx`
  - `src/components/nav/ContentsTree.tsx`
  - `src/components/nav/Sidebar.tsx` (client: collapsible on desktop, `<dialog>` on mobile)
  - `src/components/SiteHeader.tsx`
  - `src/app/sitemap.ts`, `src/app/robots.ts`
- Modify: `src/app/layout.tsx` (`<html lang="en">`, skip link, header, sidebar slot), `src/app/globals.css` (theme variables, dark-first, ~70ch prose width).
- Test: `e2e/navigation.spec.ts`

**Interfaces:**
- Consumes: `getBook`, `buildGlossary`.
- Produces:
  - `<ContentsTree book: Book; currentLessonId: string | null>`: nested `<ol>` of Part → Section → Lesson links. The current lesson has `aria-current="page"`. Opened-lesson ticks are added in Task 7 via a `data-lesson-id` attribute on each item.
  - The glossary page is a `<dl>` with an A–Z jump bar; each term links to `/part-n/slug#terms`.
  - The sitemap lists every non-fixture lesson plus `/`, `/contents`, `/glossary`.
- Also: in `TermsList`, each term gets `id="term-<kebab>"`, so the glossary deep-links to it.

- [ ] **Step 1: Write failing e2e tests:**
  - from `/pyfromzero/contents`, the Part 0 first lesson link opens that lesson
  - clicking "Next" through all lessons reaches the last, which has no "Next"
  - the glossary contains the term "Script" linking to its lesson, and following it lands with `#term-script` in view
  - on mobile, the "Contents" button opens the dialog, Esc closes it, and focus returns to the button
  - the skip link is the first Tab stop and focuses `main`
- [ ] **Step 2:** Run. Expected: FAIL (once Task 8 content exists; until then run against the fixture plus two stub lessons). Implement, then run. Expected: PASS.
- [ ] **Step 3:** Commit: `feat: contents, sidebar, glossary and site layout`.

### Task 6: Search

**Files:**
- Create:
  - `src/search/buildIndex.ts` + test
  - `src/search/rank.ts` + test
  - `src/app/search-index.json/route.ts` (static route handler with `dynamic = 'force-static'` emitting the index)
  - `src/components/search/SearchDialog.tsx` (client)

**Interfaces:**
- Produces:
  - `type SearchEntry = { lessonId: string; url: string; title: string; terms: readonly string[]; headings: readonly string[] }`
  - `buildSearchIndex(book: Book): SearchEntry[]` (excludes fixtures)
  - `rankSearchResults(entries: readonly SearchEntry[], query: string, limit = 20): SearchEntry[]`
    - Lower-case the query and split it on non-alphanumerics, dropping empties.
    - Every query word must appear as a substring in the title, terms or headings.
    - Score: title 3, term 2, heading 1, summed per word. Ties keep book order.
    - An empty word list → `[]`.
- `SearchDialog`:
  - Opens from the header button or the `/` key, using a native `<dialog>`.
  - Fetches `${basePath}/search-index.json` on first open. While fetching it shows "Loading…"; on a fetch failure it shows "Search couldn't load" with a Retry button.
  - Results are a list of links. Arrow keys move through them and Enter opens one. Zero results shows `No results for "<query>"`.

- [ ] **Step 1: Write failing unit tests:**
  - `rank(entries, 'print')` puts the entry with `print` in its title first
  - `rank(entries, 'string literal')` requires both words
  - `rank(entries, 'print(')` equals `rank(entries, 'print')`
  - `rank(entries, '\\n')` returns results containing `n` without throwing (Review Focus 3)
  - `rank(entries, '   ')` → `[]`
  - `rank(entries, 'zzz')` → `[]`
- [ ] **Step 2:** Run. Expected: FAIL. Implement. Run. Expected: PASS.
- [ ] **Step 3: Write and run the e2e test:** press `/`, type `script`, the first result links to the Lesson 1 page, Enter navigates there. Typing `zzz` shows `No results for "zzz"`. Expected: PASS.
- [ ] **Step 4:** Commit: `feat: build-time search index and search dialog`.

### Task 7: Reading memory and home page

**Files:**
- Create:
  - `src/reading/readingMemory.ts` + test
  - `src/reading/useReadingMemory.ts`
  - `src/components/ContinueReading.tsx`
  - `src/components/OpenedTicks.tsx`
- Modify: `src/app/page.tsx`, the lesson page (record the visit), `ContentsTree` usage.

**Interfaces:**
- Produces (pure):
  - `READING_STORAGE_KEY = 'pyfromzero.reading.v1'`
  - `type ReadingMemory = { lastLessonId: string | null; openedLessonIds: readonly string[] }`
  - `parseReadingMemory(raw: string | null): ReadingMemory` (bad data → empty plus `console.warn`)
  - `recordVisit(memory, lessonId): ReadingMemory` (immutable, de-duplicated)
  - `resolveContinueTarget(memory, validIds: readonly string[], firstId: string): string` (an unknown last id → `firstId`)
- Produces (client):
  - `useReadingMemory(): { memory: ReadingMemory; isStorageAvailable: boolean; recordVisit(id: string): void }`, with a module store and `useSyncExternalStore`. A storage probe failure is logged and sets `isStorageAvailable` to false.
  - `<OpenedTicks>` adds ✓ (with visually-hidden text "opened") to contents items whose `data-lesson-id` is in memory.
- Home page:
  - An `h1` naming the book.
  - A one-paragraph purpose (from spec §1): read and understand any Python code; no exercises; real vocabulary.
  - Who it's for: no experience needed.
  - How a lesson works: the five blocks.
  - A "Start reading" link to the first Part 0 lesson; `ContinueReading`, shown only when memory has a last lesson.
  - A footer with GitHub and licence links.

- [ ] **Step 1: Write failing unit tests:**
  - `parseReadingMemory('{"lastLessonId":5}')` → empty
  - `recordVisit` twice gives one id, and the original is unchanged
  - `resolveContinueTarget({lastLessonId:'part-1/old-slug',…}, ['part-0/a'], 'part-0/a') === 'part-0/a'` (Review Focus 4)
- [ ] **Step 2:** Run. Expected: FAIL. Implement. Run. Expected: PASS.
- [ ] **Step 3: Write and run the e2e test:** visit lesson 2, go home, and "Continue reading" links to lesson 2; `/contents` shows lesson 2 as opened. Then set storage to a stale id, and "Continue reading" goes to the first lesson. Expected: PASS.
- [ ] **Step 4:** Commit: `feat: reading memory and home page`.

### Task 8: Part 0: Before you read (5 essay lessons)

**Files:**
- Create: `content/part-0/001-what-is-a-program/` … `005-how-to-read-this-book/` (each with `meta.json` and `notice.mdx`), and `src/components/diagrams/LanguageLadder.tsx` (a static SVG with a `<title>` and `<desc>`, registered in `mdx-components`).

**Content** (kind `essay`; writing rules apply; each 600–1,000 words; at least one short code block shown as text):

| # | slug | Must cover | Terms defined here (only here) |
|---|---|---|---|
| 1 | what-is-a-program | A program is a sequence of instructions a computer executes exactly as written. Source code, and running a program. | program, instruction, source code, programming language, run (a program) |
| 2 | how-programmers-think | Pólya's four steps (understand, plan, carry out, look back); decomposition; pattern recognition; writing steps in plain English before code; one worked example (find the largest number in a list, written as numbered steps) | algorithm, decomposition, pattern recognition, pseudocode |
| 3 | low-vs-high-level | Machine code → assembly → C → Python, the same "add 2 and 3, show the result" shown at each level via `LanguageLadder`; what compilers and interpreters do | machine code, assembly language, low-level language, high-level language, compiler, interpreter |
| 4 | why-python | Readable syntax; the standard library; where Python is used (web, data, AI, automation, science); honest downsides (slower than C; dynamic typing errors appear at run time) | Python, syntax, standard library, library |
| 5 | how-to-read-this-book | The Parts/Sections idea and why `print` comes first; the five lesson blocks; "just enough" rule; the reading list (spec §2, with links only for *Think Python* `https://allendowney.github.io/ThinkPython/` and *Automate the Boring Stuff* `https://automatetheboringstuff.com/`); how to study: read the code before the notes, say each line aloud in your own words | (none) |

- [ ] **Step 1:** Write all five lessons and the diagram.
- [ ] **Step 2:** Run `npm run build && npm run check:examples && npm run e2e`. Expected: PASS, with no duplicate-term errors.
- [ ] **Step 3:** Commit: `content: Part 0, Before you read`.

### Task 9: Part 1, lessons 1–10

**Files:** `content/part-1/001-…/` through `010-…/`. Add Sections A ("The workspace") and B ("Bare print") to `content/book.json` if absent.

**Content.** Kind is `example` unless stated. Every example is 3–15 lines, outputs come from actually running the code, and notes cover every line.

| # | slug | Example idea | Terms defined here |
|---|---|---|---|
| 1 | how-python-runs-a-file | Three `print` lines, showing top-to-bottom order | `.py` file, script, statement, execute, execution order, built-in function, function call, argument |
| 2 | running-from-the-terminal | *transcript*: `cd`, `ls`, `python3 hello.py`, the output, the prompt returning | terminal, shell, command, shell prompt, current directory, standard output (stdout) |
| 3 | the-repl | *transcript*: `python3` → `>>> 2 + 3` echoes `5`; `>>> print("hi")`; `>>> "hi"` echoes `'hi'`; `exit()` | REPL, interactive mode, `>>>` prompt, expression, value, echo |
| 4 | comments-and-blank-lines | Prints with full-line and inline comments and blank lines; output unaffected | comment, `#` (hash), inline comment, blank line, whitespace |
| 5 | reading-a-traceback | `print("start")` then `prnt("Hello")`; `output.txt` = `start`; `stderr.txt` = the NameError traceback | error, exception, traceback, `NameError`, standard error (stderr), "Did you mean" suggestion |
| 6 | packages-and-virtual-environments | *transcript*: `python3 -m venv .venv`, activate, `pip install rich`, `pip list`, deactivate | package, third-party package, `pip`, virtual environment, activate (an environment) |
| 7 | project-folders-and-git | *transcript*: `mkdir`, folder tree with `main.py`, `git init`, `git add`, `git commit`, `git log --oneline` | project, directory, path, version control, Git, repository, commit |
| 8 | printing-a-string-literal | `print("Hello")`, `print("hello")`, `print("Hello, world!")`, `print("")`, `print("   spaced")` | string, string literal, character, quotation marks, case-sensitive |
| 9 | quotes-in-strings | single vs double quotes, `"It's"`, `'She said "hi"'`, a triple-quoted multi-line string | single-quoted string, double-quoted string, triple-quoted string, multi-line string |
| 10 | integers-and-floats | `print(42)`, `print(-7)`, `print(3.0)`, `print(1_000_000)`, `print(2.5)`, `print(42)` vs `print("42")` look the same | number, integer (`int`), floating-point number (`float`), numeric literal, type |

- [ ] **Step 1:** Write lessons 1–10 (example, output by running it, notes, `notice.mdx`). For each, run `python3 example.py > output.txt` (and `2> stderr.txt` for lesson 5), then read the output to confirm it matches what the notes claim.
- [ ] **Step 2:** Run `npm run check:examples && npm run build && npm run e2e`. Expected: PASS. `check:examples` reports `checked 16 lessons, 8 skipped, 0 failed`: 5 essays + 3 transcripts skipped; 7 example lessons + 1 render fixture run.
- [ ] **Step 3:** Commit: `content: Part 1 lessons 1–10`.

### Task 10: CI, Pages deploy, publish

**Files:**
- Create: `.github/workflows/deploy.yml`, `public/.nojekyll`

**Interfaces:**
- On push to `main` and on pull requests, job `check` runs: `actions/setup-node` (Node 24), `actions/setup-python` (`3.14`), `npm ci`, lint, typecheck, `npm run test`, `python3 -m unittest scripts/test_check_examples.py`, `npm run check:examples`, `npx playwright install --with-deps chromium`, `npm run e2e`.
- On `main` only, job `deploy` (needs `check`) runs: `npm run build`, `actions/configure-pages`, `actions/upload-pages-artifact` (`path: out`), `actions/deploy-pages`. Permissions: `contents: read, pages: write, id-token: write`.

- [ ] **Step 1:** Write the workflow and `.nojekyll`. Run `npm run build` and confirm `out/.nojekyll` exists. Commit: `ci: check every example and deploy to GitHub Pages`.
- [ ] **Step 2:** Ask the owner in chat: "Create public repo AbuSayeed917/pyfromzero and push main?" Only after a yes and after `gh auth status` shows AbuSayeed917, run `gh repo create AbuSayeed917/pyfromzero --public --source . --push` and `gh api -X POST repos/AbuSayeed917/pyfromzero/pages -f build_type=workflow`.
- [ ] **Step 3:** Run `gh run watch` once. Expected: `check` and `deploy` succeed.
- [ ] **Step 4:** Open `https://abusayeed917.github.io/pyfromzero/` in the browser pane and read Part 1 · Lesson 5 end to end. Hand over to the owner to read the batch.

---

## Addendum tasks (design §11). Execution order: 5, 6, 7, 11, 12, 13, 14, 15, 16, then 10 (deploy) last

Additional Global Constraints:
- **Library storage key:** `pyfromzero.library.v1`. Reading memory stays at `pyfromzero.reading.v1`.
- **No new npm packages.** Sanitising uses the browser's `DOMParser` with an allow-list.
- **AI URLs:** `https://claude.ai/new?q=` and `https://chatgpt.com/?q=`, with the selection truncated to 1,500 characters and the prompt template from spec §11.2 verbatim.

Additional Review Focus:
6. **An imported library file that is malformed, or contains `<script>` / `onerror=` HTML.** It is rejected or sanitised; nothing executes. (Task 12 test)
7. **Arrow keys pressed while typing in a note or edit box.** No navigation happens. (Task 11 test)

### Task 11: Keyboard page turning
**Files:** Create `src/components/lesson/ArrowKeyNavigation.tsx` (client). Modify the lesson page and `LessonPager` (add the hint). Test: `e2e/keyboard.spec.ts`.
**Interfaces:** `<ArrowKeyNavigation previousHref: string | null; nextHref: string | null>`. On `keydown` it uses `router.push`. It skips when `event.altKey || event.ctrlKey || event.metaKey || event.shiftKey`, or when `document.activeElement` is an `input`, a `textarea`, or `[contenteditable="true"]`.
- [ ] **Step 1: Write failing e2e tests:**
  - On `part-1/printing-a-string-literal`, pressing ArrowRight lands on `quotes-in-strings` and ArrowLeft goes back.
  - With focus in a textarea added through `page.evaluate`, ArrowRight leaves the URL unchanged (Review Focus 7).
- [ ] **Step 2:** Run; expect FAIL. Implement. Run; expect PASS. Commit: `feat: turn pages with arrow keys`.

### Task 12: Library store (pure)
**Files:** `src/library/library.ts` + `library.test.ts`, `src/library/sanitize.ts` (browser-only, tested in e2e), `src/library/useLibrary.ts`.
**Interfaces:**
- `type Note = { id: string; lessonId: string; quote: string; text: string; createdAt: string }`
- `type Library = { bookmarks: readonly string[]; notes: readonly Note[]; edits: Readonly<Record<string, Readonly<Record<string, string>>>> }`
- `LIBRARY_STORAGE_KEY = 'pyfromzero.library.v1'`, `emptyLibrary()`, `parseLibrary(raw: string | null): Library` (bad data → empty + `console.warn`)
- `toggleBookmark(lib, lessonId)`, `addNote(lib, note)`, `updateNote(lib, id, text)`, `deleteNote(lib, id)`
- `saveEdit(lib, lessonId, blockId, html)`, `resetLessonEdits(lib, lessonId)`
- `mergeLibraries(current, imported): { library: Library; summary: { bookmarksAdded: number; notesAdded: number; lessonsEdited: number } }` (notes de-duplicated by id; imported edits win)
- `validateLibraryJson(raw: string): Library` (throws `Error("Not a pyfromzero library file: <reason>")`)
- `sanitizeHtml(html: string): string` (allow-list: `p, br, strong, em, b, i, code, ul, ol, li, a[href^=http]`; everything else is unwrapped to text)
- `useLibrary()`: a module store with `useSyncExternalStore`, plus `isStorageAvailable`.
- [ ] **Step 1: Write failing unit tests:**
  - Toggling a bookmark twice gives an empty list.
  - `addNote` doesn't mutate the input.
  - `parseLibrary('{"bookmarks":3}')` gives an empty library.
  - `mergeLibraries` counts and de-duplicates correctly.
  - `validateLibraryJson('[]')` throws `/Not a pyfromzero library file/`.
  - `resetLessonEdits` removes only that lesson.
- [ ] **Step 2:** FAIL → implement → PASS. Commit: `feat: reader library store`.

### Task 13: Selection toolbar and Ask AI
**Files:** `src/components/reader/SelectionToolbar.tsx` (client), `src/components/reader/askAi.ts` + test, `src/components/reader/AskAboutLesson.tsx`. Modify the lesson page.
**Interfaces:**
- `buildAiPrompt(input: { part: number; number: number; title: string; url: string; selection: string | null }): string`. This is the spec §11.2 template. With no selection it uses "About this lesson:" without a quote.
- `buildAiUrl(service: 'claude' | 'chatgpt', prompt: string): string`
- The toolbar appears on a non-empty selection inside `article.lesson`, positioned above the selection with the computed `top`/`left` inline style (the allowed computed-value exception). Esc hides it.
- [ ] **Step 1: Write failing unit tests:**
  - The prompt contains the title, URL and a `> `-quoted selection.
  - A 2,000-character selection is truncated to 1,500 characters plus `…`.
  - `buildAiUrl('claude', 'a b&c')` equals `https://claude.ai/new?q=a%20b%26c`.
- [ ] **Step 2: Write failing e2e tests:**
  - Selecting a sentence in What to notice shows a toolbar with "Ask Claude".
  - Clicking it opens a popup whose URL starts `https://claude.ai/new?q=`. Use `context.waitForEvent('page')` and route-abort external hosts so the test stays offline.
- [ ] **Step 3:** Implement. Run; expect PASS. In the browser pane, open one real Claude and one ChatGPT link to confirm the prompt is prefilled, and ledger the result. Commit: `feat: ask your own AI about any passage`.

### Task 14: Bookmarks, notes and the library page
**Files:** `src/components/reader/BookmarkToggle.tsx`, `src/components/reader/LessonNotes.tsx`, `src/components/reader/NoteComposer.tsx` (a native `<dialog>`), `src/app/library/page.tsx`, `src/components/reader/LibraryExportImport.tsx`. Modify the lesson page, `ContentsTree` (★ marker) and the header (Library link).
- [ ] **Step 1: Write failing e2e tests:**
  - The bookmark toggle persists across a reload and shows on `/library`.
  - Select text → Add note → type → Save; the note appears in "My notes" with its quote. Edit and delete both work.
  - Export downloads JSON (`page.waitForEvent('download')`).
  - Importing a crafted file that has `<img src=x onerror=alert(1)>` in an edit shows the import summary; no dialog fires (fail on `page.on('dialog')`), and the stored HTML contains no `onerror` (Review Focus 6).
  - Clear everything needs confirmation.
- [ ] **Step 2:** Implement. PASS. Commit: `feat: bookmarks, notes and library page`.

### Task 15: Edit this lesson (your version)
**Files:** `src/components/reader/EditableBlock.tsx` (client: wraps a server-rendered block and takes a `blockId`), `src/components/reader/EditBar.tsx`. Modify the lesson page so the intro, terms, line notes and notice are wrapped.
**Interfaces:**
- Block ids: `intro`, `term-<kebab>`, `note-<from>-<to>`, `notice`.
- `EditableBlock` renders the saved sanitised HTML when present and "Show original" is off.
- In edit mode it sets `contentEditable` on the wrapper. Save calls `saveEdit` with `sanitizeHtml(element.innerHTML)` for each block whose HTML changed.
- [ ] **Step 1: Write failing e2e tests:**
  - Edit → change the notice text → Save → reload: the edited text appears with the banner.
  - Show original shows the original text; Reset restores it permanently.
  - The code blocks never become editable.
  - Arrow keys inside an edited block don't turn the page.
- [ ] **Step 2:** Implement. PASS. Commit: `feat: edit any lesson and keep your own version`.

### Task 16: Go deeper links and the codebase tour
**Files:**
- Modify: `src/content/types.ts` (`links`), `loadBook.ts` (validation: required for example/transcript, `https://` only), the lesson page (`GoDeeper` section), and all 16 lesson `meta.json` files (add links).
- Create:
  - `scripts/check_links.py` + `scripts/test_check_links.py`
  - `.github/workflows/links.yml` (weekly cron `0 6 * * 1` plus PRs touching `content/`)
  - `content/part-0/006-a-tour-of-a-real-codebase/` (essay + `project/` folder with the to-do app files)
  - `scripts/test_tour_project.py` (runs `project/main.py` and its tests)
- Interfaces:
  - `check_links.py <content_root>` exits 1 on any link with status ≥ 400 or an error, and prints `BROKEN <lesson>: <url> (<reason>)`.
  - It's unit-tested with a local `http.server` on a free port serving 200 and 404 paths.
- [ ] **Step 1: Write failing tests:**
  - loadBook throws for an example lesson without links.
  - The link checker flags the 404 fixture and passes the 200 one.
  - The tour project's `main.py` output matches its expected file, and its own tests pass.
- [ ] **Step 2:** Implement. Add 2–4 links per lesson (docs.python.org/3 pages for `print`, strings, numbers, errors, the tutorial's interpreter page, the venv/pip docs, git-scm.com docs). Write the tour essay (spec §11.5). Run `python3 scripts/check_links.py content`; expect no broken links. Commit: `feat: go-deeper links, weekly link check, codebase tour`.
