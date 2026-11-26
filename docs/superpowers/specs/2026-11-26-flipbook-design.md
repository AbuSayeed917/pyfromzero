# pyfromzero as a flipbook (Design)

Date: 2026-11-26 · Status: awaiting approval
Builds on: `2026-11-26-pyfromzero-book-design.md`. That design's content, writing and safety rules all still apply.

## 1. Intent

Reading pyfromzero should feel like holding a real book, the way Paperturn's flipbooks feel (owner's reference: paperturn.com/lp/flipbook-b).

What Paperturn's demo does, observed live:
- It shows one two-page spread with a shadow down the spine.
- ‹ › arrows sit outside the pages, and page numbers sit in the bottom corners.
- Turning a page plays a page-turn animation.
- Nothing scrolls inside a page.

The keyboard must keep working: ← → and the other shortcuts turn pages with the same animation.

**Owner's choices:**
- **(B) Real pages.** Each lesson is cut into as many fixed-size pages as it needs, nothing scrolls inside a page, and → turns one page at a time.
- **Approach 1.** Fixed-size paper, cut into pages in the browser, with our own 3D page turn. No new packages.

## 2. Goals, non-goals, anti-goals

**Goals**
- Lesson pages appear as a book: a two-page spread on wide screens, one page on narrow ones.
- Pages have a fixed size, are cut automatically, and never scroll inside.
- A 3D page turn, driven by arrows, keys, clicking a page's outer edge, or swiping.
- Every existing feature keeps working: terms, code with line notes, output, transcripts, what to notice, Go deeper, Ask AI, bookmarks, notes, edit, search, glossary links and reading memory.

**Non-goals (for now)**
- A thumbnail strip, zoom, sounds, or dragging a page corner by hand.
- Page numbers that continue across the whole book (see §5.4).
- A printable or PDF version.

**Anti-goals: failures even if it "works"**
- Any page whose content is cut off or scrolls.
- A code line split in half, or a line note on a different page from its line.
- Page turns that stutter, or that ignore "reduce motion".
- Losing your place when the window is resized or the page is refreshed.
- Breaking keyboard use, screen readers, or the no-JavaScript fallback.

## 3. Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| **1** | Fixed-size paper, cut into pages in the browser by measuring blocks, with our own CSS 3D page turn | Page cutting is the hardest code to get right | **Chosen** |
| 2 | Let the browser split the text into columns, and slide to the next pair of columns | Simplest, but there's no real page turn, so it isn't book-like enough | Rejected |
| 3 | Approach 1 plus the StPageFlip package for a curling corner | The most realistic turn, but it's a new dependency, it controls the pages itself, and keyboard and screen-reader support need workarounds | Rejected |

## 4. The look

**The desk and the paper**
- The book sits on a "desk" background filling the space below the site header.
- **Light theme:** a light grey desk, cream paper (`#fbf8f1`), and dark ink.
- **Dark theme:** a near-black desk, warm dark-grey paper (`#1c1b19`), and light ink. The paper follows the reader's theme, like an e-reader's night mode.

**The spread** (wide screens)
- Two pages side by side.
- A soft shadow gradient at the spine, on the inner edge of each page.
- A thin stack of page edges under the book.
- A drop shadow beneath the book.

**One page** (narrow screens) uses the same paper, with no spine.

**Page size**
- Each page is **560 × 792 CSS pixels**, roughly the shape of an A4 sheet.
- The whole book is scaled to fit the space available: `scale = min(availableWidth / bookWidth, availableHeight / bookHeight)`, capped at 1.5.
- A spread is used when the available space is at least 960 px wide **and** wider than it is tall. Otherwise one page is shown.

**Type**
- One serif font for prose, **Literata**, and one monospace font for code, **JetBrains Mono**.
- Both are self-hosted through `next/font/google`, which downloads them at build time. Every reader therefore gets the same fonts, so a lesson cuts into the same pages on every device.

**Running head and folio**
- At the top of each page, small caps show the lesson title on left pages and "Part n · Section" on right pages.
- At the bottom outer corner, a page number such as "3 / 7".

**Controls**
- ‹ › buttons sit outside the book on each side.
- Below the book is a bar holding:
  - "Lesson 8 · Page 3 of 7"
  - ☆ Bookmark
  - Edit this lesson
  - Ask AI about this lesson
  - the Contents button
- The left contents sidebar becomes a **Contents drawer** on every screen size, so the book gets the full width.

Text sketch of a spread, with the left page showing the end of the terms and the right page starting the code:

```
            pyfromzero        Contents  Glossary  My library  Search
 ┌───────────────────────────────────────────────────────────────────┐
 │                         (desk background)                         │
 │  ‹  ┌──────────────────────────┬──────────────────────────┐  ›    │
 │     │ PRINTING A STRING LITERAL│      PART 1 · BARE PRINT │       │
 │     │                          │ The code                 │       │
 │     │ Character                │  1 print("Hello")        │       │
 │     │ One letter, digit, …     │  2 print("hello")        │       │
 │     │                          │  …                       │       │
 │     │ Case-sensitive           │ ① Line 1 The argument …  │       │
 │     │ Treating capital …       │ ② Line 2 A different …   │       │
 │     │                     3/7  │ 4/7                      │       │
 │     └──────────────────────────┴──────────────────────────┘       │
 │        Lesson 8 · Page 3–4 of 7   ☆ Bookmark   Edit   Ask AI      │
 └───────────────────────────────────────────────────────────────────┘
```

## 5. How it works

### 5.1 Server-rendered flow, then cut into pages in the browser

The lesson route still renders the **whole lesson as one plain article**, as it does today. This is the no-JavaScript and search-engine version, and it also serves as the editing view.

Each top-level piece of content is marked as a **flow block** with `data-flow`:

- **Lesson opening:** title + intro + Terms heading. It always starts page 1.
- **Each term:** one `dl` entry each.
- **Section headings:** "The code", "Output", "What to notice", and so on. A heading is kept with the start of the block that follows it.
- **Code:** split by line into a *code chunk*. Each chunk carries its own line notes (see 5.3).
- **Output, error output and transcripts:** split by line.
- **Prose in What to notice:**
  - Paragraphs, list items, table rows, blockquotes and headings.
  - A paragraph that is taller than a whole page is split at a sentence boundary.
- **Figures** (the language ladder, the project tree, project files):
  - Project files and the tree split by line, like code.
  - The ladder is one unbreakable block; if it is taller than a page, it is scaled down to fit.
- **Ending blocks:** Go deeper, Ask AI, My notes. They always come last.

A client component, `Flipbook`:
1. waits for `document.fonts.ready`
2. measures each flow block inside an offscreen page-sized "measuring page"
3. fills pages greedily from top to bottom.

**Splitting and keep-together rules:**
- A heading moves to the next page if it would be the last thing on a page.
- A split code chunk repeats the file name with "(continued)" at the top of the next page.
- A split output block shows "Output (continued)".
- A block that can't split and doesn't fit on an empty page is scaled down with a computed `transform` (an allowed inline style). It is never clipped.

The result is an array of pages, each a list of block references. Pages are rendered by moving or cloning the server-rendered nodes into page frames, so no content is generated twice.

The measurement is cached per lesson per page size. Resizing the window re-cuts the pages only when the page size or layout (spread or single) changes, and keeps the reader on the page that holds the **first block they were looking at**.

### 5.2 Page turn

**Spread, forward:**
- The right page becomes a two-sided leaf: its front is the current right page and its back is the next left page.
- The leaf rotates around the spine with `rotateY` from 0° to −180°, using `preserve-3d` and `backface-visibility`.
- A shadow sweeps across the page underneath, which already shows the next right page.
- Takes **600 ms** with ease-in-out. Backward is the mirror.

**One page:** the page leaf rotates off to the left (forward) or comes back from the left (backward).

**Reduced motion:** `prefers-reduced-motion: reduce` replaces the turn with a 150 ms crossfade.

**Rapid input:** key presses during a turn are queued, at most 2. Further presses are ignored, so holding → never piles up turns.

### 5.3 Code and line notes on paper

- The side-by-side "notes beside code" layout doesn't fit half a spread. On paper, each code chunk is followed directly by the notes for the lines in that chunk, as numbered callouts.
- A chunk plus its notes is kept together.
- If a chunk with all its notes is taller than a page, the chunk is cut at an earlier line, and the rest goes on the next page with *its* notes.
- Hovering or focusing a note still highlights its lines (on the same page).

### 5.4 Page numbers and addresses

**Page numbers count within a lesson:** "3 / 7". The book-wide count is unknown until every lesson is cut into pages, so continuous numbering would be wrong or slow.

**The current page is kept in the address** as `#page-3`:
- `history.replaceState` updates it on every turn, so turns don't flood the Back button.
- Refreshing the page or sharing the link reopens the same page.

**Crossing lessons:**
- Turning past the last page goes to the next lesson's page 1.
- Turning back from page 1 goes to the previous lesson's **last** page, using `#page-last`.
- The turn animation plays on the new lesson as it opens.

**Links to a term:** `#term-<name>` (from the glossary or search) opens the page that contains that term.

Reading memory also remembers the page, and "Continue reading" returns to it.

### 5.5 Input

| Input | Action |
|---|---|
| → / PageDown / Space | next page (or next lesson at the end) |
| ← / PageUp / Shift+Space | previous page (or previous lesson) |
| Home / End | first / last page of this lesson |
| ‹ › buttons | previous / next |
| Click the outer quarter of a page | previous (left page) / next (right page) |
| Horizontal swipe ≥ 50 px | previous / next |

- **The existing guards stay:** keys are ignored while typing, while a dialog is open, with Ctrl, Cmd or Alt held, and while a scrollable code element has focus.
- **Space and Shift+Space** turn pages only when focus isn't on a button, link or form control, so Space still presses a focused button.
- **A swipe is ignored** while text is selected, or when the gesture is more vertical than horizontal.
- The site already uses `/` for search and Alt+A for the selection toolbar; neither clashes with these keys.

### 5.6 Reader tools in book mode

- **Selection toolbar** (Ask Claude / ChatGPT / Add note / Copy): works on the pages, positioned relative to the book.
- **Bookmark** and **Ask AI about this lesson** are in the bar below the book. **Go deeper** and **Ask AI** also appear as the last page's content.
- **My notes:** the lesson's notes form the final page(s), and are refreshed when a note is added.
- **Edit this lesson:** switches to the **editing view**, which is the plain scrolling article that exists today. On Save or Cancel it returns to the book and re-cuts the pages.
- **The reader's edited version** is what gets cut into pages, so book pages always show it.

### 5.6a Interactivity on cut pages

Pages are filled with **`cloneNode(true)` copies** of the server-rendered blocks. The originals stay in a `hidden` container that React still owns, so React's tree is never disturbed. Copies carry no React event handlers, so:

- **Everything interactive inside a page works through one delegated listener on the book root**, using `data-*` attributes already in the markup:
  - hovering or focusing a `[data-note-range]` highlights the matching `[data-line]` lines in the same page
  - links are ordinary `<a>` elements and work as they are
  - the selection toolbar reads the DOM selection, so it works on copies.
- **Anything that changes data is in the bar below the book or in dialogs**, never inside a page:
  - bookmarking and editing
  - adding, editing and deleting notes (the "My notes" pages are a read-only copy with a "Manage notes" button that opens the notes dialog)
- **Duplicate ids:** the hidden originals keep their `id`s and the copies keep theirs. `#term-…` and `#page-…` navigation is resolved by `Flipbook` searching only the page copies, never through `document.getElementById`.
- **After any data change** (an edit saved, a note added), the originals re-render through React, and `Flipbook` re-copies and re-cuts the pages.

### 5.7 Accessibility

- The book is a `region` labelled "Book".
- Each page is an `article` labelled "Page 3 of 7".
- Only the visible page(s) are in the accessibility tree; hidden pages get `inert` and `aria-hidden`.
- After a turn, a polite live region announces "Page 4 of 7", and focus stays on the control that was used.
- The ‹ › buttons are real `<button>`s, disabled at the very start and end of the book.
- Screen-reader users can switch to the plain article at any time: a "Read as one page" toggle in the bar does that, and the setting is remembered.

### 5.8 Other pages

Home, Contents, Glossary and My library are not paginated. They get the paper-and-desk look on a single scrolling sheet of paper.

The home page becomes a **book cover**:
- the title, a subtitle and "Open the book"
- "Continue reading" when the reader has a place saved.

## 6. Testing

**Unit (Vitest): the pure page-fill function.**
- Signature: `paginate(blocks: MeasuredBlock[], pageHeight: number): Page[]`.
- `MeasuredBlock` describes each block's height, whether it can split, the heights of its split points (line heights), whether it must be kept with the next block, and any attached-note heights.
- Cases:
  - Blocks fill greedily.
  - A heading never ends a page.
  - A code chunk is split only between lines, and keeps each line's notes on the same page.
  - A block that's too tall is marked `scaleToFit`.
  - Every block appears exactly once, in order.

**End-to-end (Playwright):**
- **Nothing overflows:** on every lesson, at both a spread size (1400×900) and a phone size (390×844), every page's content box has `scrollHeight ≤ clientHeight` and nothing is clipped. Every flow block appears on exactly one page.
- **Turning pages:**
  - → turns within a lesson, then crosses into the next lesson's page 1.
  - ← from page 1 opens the previous lesson's last page.
  - Home and End work.
- **`#page-n`** survives a reload. `#term-…` opens the page holding that term.
- **Resizing** from spread to single keeps the first visible block on screen.
- **Reduced motion** skips the 3D turn.
- **Typing** in a note or the search box doesn't turn pages.
- **The editing view** opens, saves, and returns to the book.
- **With JavaScript disabled**, the full article is still readable.
- **All existing e2e tests** keep passing, updated where the layout changed.

## 7. Calls Claude made (owner can override)

- **Page size, fonts and paper colours:** 560 × 792 px; Literata and JetBrains Mono; cream paper in light mode, dark paper in dark mode.
- **Page numbers** count within each lesson, and the page is kept in the address (`#page-3`).
- **Contents** becomes a drawer on all screens.
- **Editing** happens in a scrolling "editing view".
- **Only lessons are paginated**; the home page becomes a book cover.
- **Turn timing:** 600 ms; at most 2 queued turns; a 150 ms crossfade under reduced motion.
- **Line notes** sit under their code chunk, not beside it.

## 8. Left to the builder

- Exact component boundaries and file names.
- How measuring and moving nodes is implemented, within §5.1.
- The exact easing and shadow gradients, within §4 and §5.2.
