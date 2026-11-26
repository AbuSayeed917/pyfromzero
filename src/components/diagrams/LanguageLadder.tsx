type Rung = { level: string; reader: string; code: string };

// Ordered top (closest to people) to bottom (closest to the processor).
const RUNGS: readonly Rung[] = [
  { level: "Python", reader: "Written for people. One line does the whole task.", code: "print(2 + 3)" },
  {
    level: "C",
    reader: "Written for people, but the programmer manages more details.",
    code: '#include <stdio.h>\n\nint main(void) {\n    int result = 2 + 3;\n    printf("%d\\n", result);\n    return 0;\n}',
  },
  {
    level: "Assembly language (x86-64)",
    reader: "One line per processor instruction, with short names instead of numbers. Only the addition is shown; displaying the result needs many more instructions.",
    code: "mov eax, 2    ; put 2 into the register eax\nadd eax, 3    ; add 3 to it, so eax holds 5",
  },
  {
    level: "Machine code",
    reader: "The binary numbers the processor actually reads. These two lines are the two assembly instructions above.",
    code: "10111000 00000010 00000000 00000000 00000000\n10000011 11000000 00000011",
  },
];

export function LanguageLadder() {
  return (
    <figure className="language-ladder" aria-labelledby="language-ladder-caption">
      <figcaption id="language-ladder-caption">
        The same calculation at four levels, from closest to people (top) to closest to the processor (bottom).
      </figcaption>
      <div className="language-ladder-body">
        <p className="language-ladder-axis" aria-hidden="true">
          <span>closer to people</span>
          <span>closer to the machine</span>
        </p>
        <ol className="language-ladder-rungs">
          {RUNGS.map((rung) => (
            <li key={rung.level} className="language-ladder-rung">
              <p className="language-ladder-level">{rung.level}</p>
              <pre>{rung.code}</pre>
              <p className="language-ladder-reader">{rung.reader}</p>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
