1: end="" tells print to write nothing at the finish instead of a newline. The output stays on the same line, waiting.
2: This print continues the same line: "Loading" is followed directly by "...". Again, end="" means no newline yet.
3: An ordinary print. Its default end is a newline, so after " done" the line is finished.
4-5: end=" " finishes each print with a space instead of a newline, so A and B share a line.
6: The default end finally ends the line after C.
7: The label "Countdown:" and then a space, staying on the same line.
8-10: Each number is followed by its own end text: a comma and space, then "! " after the last number.
11: "Go" is printed and the default newline ends the line.
