# A bracket after a letter or digit gets a space only when CJK is right inside it

`AN_LEFT_BRACKET` put a space between a letter or digit and the opening bracket after it whenever the text held CJK anywhere. A function call in Chinese prose came out split: `JavaScript提供eval()函数` read `JavaScript 提供 eval () 函数`. So did a chemical formula (`Fe (II)`), `HTTP (S)`, and the code lines in [pangu.js#362](https://github.com/vinta/pangu.js/issues/362): `print ('学号:', student ['stuid'])`. In none of these does the bracket touch CJK, so the rule broke **no CJK contact, no change** ([ADR 0003](0003-symbols-between-half-width-are-tokens.md)).

The decision: **a `(`, `[`, or `{` after a letter or digit gets a space only when CJK comes right after it**, with ordinary or non-breaking spaces allowed in between. `collection(数据库集合)` still reads `collection (数据库集合)`. A dotted name keeps its parenthesis tight, as before.

We compared the output before and after on real text:

- 20 zh.wikipedia articles, 3478 lines with CJK: 16 changed. 13 are calls, subscripts, or formulas that now stay as written. 3 lose a space: `CrowdStrike(CRWD.US)`, `APT(Advanced Passenger Train)`, and `KTX-I(KTX)`.
- The Markdown files of Python-100-Days, 8759 lines with CJK outside code fences: 212 changed, nearly all LaTeX such as `$\small {r}$`.
- The Java files of java-study, 304 lines with code before a CJK comment: the code part changed on 99 before and on 12 after.

Alternatives rejected:

- **Leave a line as written when it looks like code whose only CJK is inside quotes.** It covers every line in #362, but not a call in Chinese prose or code next to a CJK comment, where the code part still changed on 99 of the 304 lines.
- **Remove the rule.** `114/07/02(遇假日順延)` and `2016-12-26(奇幻电影节)` would stay tight on the left and be spaced on the right.
- **Narrow `RIGHT_BRACKET_AN` the same way.** `(1)body count` would lose the space after a list number.

## Consequences

- An abbreviation or ticker in brackets after an ANS name stays as the author typed it: `CrowdStrike(CRWD.US)`.
- This reverses part of [ADR 0038](0038-colon-before-a-bracket-or-a-quote-gets-a-trailing-space.md), which kept the space in `HR-X ('91)` and `U+0027 (')`. Both stay tight when typed tight.
- A call or subscript whose content starts with CJK is still spaced: `a[开始:停止]` reads `a [开始: 停止]`. It has the same shape as a word with a gloss, such as `collection(数据库集合)` or `Lock(显示锁)`. The `.java` files of java-study and the `.py` files of Python-100-Days held 14 glosses of this shape and no call or subscript.
- `RIGHT_BRACKET_AN` still spaces a closing bracket from a letter or digit without CJK contact.
- Spaces at the edges inside a double-quoted string are still removed, so `" 年龄:"` in #362 reads `"年龄:"`.
