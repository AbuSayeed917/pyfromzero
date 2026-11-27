1: A heading line.
2: A call with no arguments. There is nothing to show, but print still writes its end, a newline, so an empty line appears.
3-4: Two ordinary lines of the report.
5-6: Two empty calls in a row produce two blank lines, a bigger gap.
7: The closing line.
8: No items and end="": print writes nothing at all, not even a newline. This line has no visible effect.
9: Because line 8 wrote nothing, this text starts on a fresh line, straight after "End of report".
