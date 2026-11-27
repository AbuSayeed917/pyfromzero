1: \n is one escape sequence meaning "newline". One string, one print call, but two lines of output.
2-3: \t is a tab. The tab after "Name:" and after "Score:" moves the next text to the same column, so Ada and 92 line up.
4: To print a real backslash, write two: \\. Each pair in the code becomes one backslash in the output, giving a Windows-style path.
5: \' is a single quotation mark that does not end the string, even though the string started with '. Lesson 9's other way, using double quotes outside, is usually more readable.
6: \" does the same for a double quotation mark inside a double-quoted string.
7: Escape sequences can be mixed: a tab, then later a newline.
