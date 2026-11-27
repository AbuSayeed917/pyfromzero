1: Three positional arguments, separated by commas in the code. print shows all three on one line, with one space between each.
2: The arguments can be of different kinds: a string and an expression. Python evaluates 3 + 4 to 7 first. The output has a space between "Total:" and 7, which print added; it is not in the string.
3: An int, a float and a string in one call. print converts each to text and joins them with spaces.
4: A keyword argument, sep="-", replaces the space between items with a hyphen. sep itself is not printed as an item.
5: sep="" is the empty string, so the items are joined with nothing between them.
6: The separator can be any text, here a space, a vertical bar and another space.
7: sep=" " writes out the default explicitly. The output is the same as without it.
