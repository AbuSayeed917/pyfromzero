1: The inner call runs first: it shows Hello (its side effect) and returns None. The outer print is then called with that None as its argument, so it shows None.
2: The same idea once more. The inner print shows Hi and returns None; type(None) is the type NoneType, and the outer print shows it.
3: For contrast, len is a built-in function whose whole job is to return a value: the number of characters in a string. It shows nothing itself. print shows the 5 that len returned.
4: The value len returned is an int.
