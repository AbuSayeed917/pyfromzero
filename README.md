# pyfromzero

A free, open-source online book with one goal: **after reading it, you can read and understand any Python code.**

- No exercises and no sign-up. You read.
- Each Part follows one idea (first `print`, then variables, …) through every setting a programmer meets: scripts, functions, classes, trees, APIs, backends.
- Every term is defined the first time it appears, in precise language.
- Every code example is real Python. Its shown output is checked by running it.

Read it at **https://abusayeed917.github.io/pyfromzero/**

## Working on the book

```bash
npm install
npm run dev              # http://localhost:3000/pyfromzero
npm run check:examples   # runs every lesson's example.py and compares its output
npm test                 # unit tests
npm run e2e              # browser tests against the static export
```

Lessons live in `content/part-<n>/<NNN>-<slug>/`:

| File | Purpose |
|---|---|
| `meta.json` | title, section, kind, terms introduced |
| `example.py` | the code shown in the lesson |
| `output.txt` | exactly what `example.py` prints |
| `notes.md` | line-by-line notes: `1: text` or `2-3: text` |
| `notice.mdx` | the "What to notice" section |

## Licences

- Code: [MIT](LICENSE)
- Book text (everything in `content/`): [CC BY-SA 4.0](LICENSE-CONTENT)
