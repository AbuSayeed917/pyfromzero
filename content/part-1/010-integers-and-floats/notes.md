1: A numeric literal with no quotation marks: the integer 42. print shows it as 42.
2: A negative integer. The minus sign is part of the number.
3: A float, because it has a decimal point.
4: Also a float. 3.0 equals 3 in value, but the decimal point makes it a float, and print keeps the .0 to show that.
5: Written as 2.50, but print shows 2.5. A number has no memory of how many zeros you typed; print shows the shortest form that means the same value.
6: Underscores between digits are allowed, to make long numbers easier to read. Python ignores them, so print shows 1000000.
7-8: These two lines print the same characters, 42, but they are different values. Line 7 prints an integer; line 8 prints a string containing the characters 4 and 2.
9: type(42) is a function call inside another function call. Python runs the inner call first: type gives back the type of 42. Then print shows that type: <class 'int'>. Here, class means type. Section J of this Part explains classes fully.
10: The type of 3.0 is float.
11: The type of "42" is str, Python's name for strings. Same printed characters as 42, different type.
