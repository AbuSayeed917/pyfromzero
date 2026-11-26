import type { LineNote } from "./types";

const NOTE_LINE = /^(\d+)(?:-(\d+))?:\s+(.*)$/;

function isContinuationLine(line: string): boolean {
  return line.startsWith(" ") || line.startsWith("\t");
}

export function parseNotes(raw: string): LineNote[] {
  const notes: LineNote[] = [];
  const lines = raw.replace(/\r\n/g, "\n").split("\n");

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    if (line.trim() === "") return;

    if (isContinuationLine(line)) {
      const previous = notes.at(-1);
      if (!previous) {
        throw new Error(`notes.md line ${lineNumber}: an indented continuation needs a note above it`);
      }
      notes[notes.length - 1] = { ...previous, text: `${previous.text} ${line.trim()}` };
      return;
    }

    const match = NOTE_LINE.exec(line);
    if (!match) {
      throw new Error(`notes.md line ${lineNumber}: expected '<line>: text' or '<from>-<to>: text'`);
    }
    const from = Number(match[1]);
    const to = match[2] ? Number(match[2]) : from;
    if (from > to) {
      throw new Error(`notes.md line ${lineNumber}: range ${from}-${to} runs backwards`);
    }
    notes.push({ from, to, text: match[3].trim() });
  });

  return notes;
}
