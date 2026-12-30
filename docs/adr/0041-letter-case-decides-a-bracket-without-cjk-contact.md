# Letter case decides the space before a bracket that touches no CJK

`AN_LEFT_BRACKET` put a space between a letter or digit and the opening bracket after it whenever the text held CJK anywhere. That is right for an abbreviation with its full name, `APT(Advanced Passenger Train)`. It splits a function call in Chinese prose: `JavaScript提供eval()函数` read `JavaScript 提供 eval () 函数`. It also split `O (n)` and the code lines in [pangu.js#362](https://github.com/vinta/pangu.js/issues/362): `print ('学号:', student ['stuid'])`.

We compared 3182 calls and definitions in two code repositories with 55 parentheses in Chinese prose. Dotted names and content that starts with CJK are left out. Many of the 55 are calls that the prose mentions. A name with an explanation mostly starts with a capital on both sides of the bracket.

| Pattern                                  | Share of the code | Of the 55 in prose | In the rule |
| ---------------------------------------- | ----------------- | ------------------ | ----------- |
| The name starts with a lowercase letter  | 72.5%             | 33                 | yes         |
| Nothing inside                           | 37.9%             | 20                 | yes         |
| The content starts with a quote          | 5.8%              | 1                  | yes         |
| `new` before the name                    | 20.2%             | 0                  | no          |
| A comma inside                           | 18.2%             | 4                  | no          |
| `;` `.` `{` `)` or `,` after the bracket | 72.2%             | 5                  | no          |

The decision, for a `(`, `[`, or `{` right after a letter or digit:

1. **When CJK comes right after the bracket, it gets a space.** `collection(数据库集合)` reads `collection (数据库集合)`, as before.
2. **Otherwise it gets a space only when the name does not start with a lowercase letter, and the content starts with a capital or a digit.** `APT(Advanced Passenger Train)` reads `APT (Advanced Passenger Train)`. `round(1.5)`, `O(n)`, `new Values(word)`, `eval()`, and `print('学号:')` stay as written.
3. **A dotted name keeps its bracket tight**, as before.

We compared the output before and after on real text:

- 50 zh.wikipedia articles, 30 of them about programming, 12210 lines with CJK outside code elements: 63 changed, nearly all calls and complexities that now stay as written. One got worse: `const(top-level const)` loses its space.
- The Java files of java-study, 304 lines with code before a CJK comment: the code part changed on 99 before and on 20 after.

Alternatives rejected:

- **Space only when CJK is right inside the bracket.** It follows **no CJK contact, no change** without an exception, but `CrowdStrike(CRWD.US)` and `APT(Advanced Passenger Train)` come out tight on the left and spaced on the right.
- **Keep only an empty bracket or a bracket before a quote tight.** `foo(x)` was still split: the code part changed on 52 of the 304 lines.
- **Look only at the name.** `O(n)` and `new Values(word)` were still split.
- **Read `new` before the name as code too.** The rule already keeps all but 114 of the 3182 tight, and `new` would fix 29 more, such as `new Semaphore(1)`. It needs another condition in the regex.
- **Read a `;`, `.`, or `,` after the bracket as code.** It would fix 90 of the 114, mostly Java definitions, but prose puts the same punctuation after an explanation.
- **Leave a line as written when it looks like code whose only CJK is inside quotes.** It covers every line in #362, but not a call in Chinese prose or code next to a CJK comment, where the code part still changed on 99 of the 304 lines.

## Consequences

- Code that starts with a capital or a digit on both sides is still split: `HTTP (S)`, `Fe (II)`, `O (1)`, `new Semaphore (1)`. The tests keep them as expected failures.
- An explanation that starts with a lowercase letter or a symbol gets no space. No abbreviation with a lowercase full name was found in the samples.
- A name such as `iPhone` starts with a lowercase letter, so it reads as code unless CJK is right inside the bracket.
- A call or subscript whose content starts with CJK is still spaced: `a[开始:停止]` reads `a [开始: 停止]`. It has the same shape as `collection(数据库集合)`.
- This reverses part of [ADR 0038](0038-colon-before-a-bracket-or-a-quote-gets-a-trailing-space.md), which kept the space in `HR-X ('91)` and `U+0027 (')`. Both stay tight when typed tight.
- `RIGHT_BRACKET_AN` still spaces a closing bracket from a letter or digit without CJK contact.
- Spaces at the edges inside a double-quoted string are still removed, so `" 年龄:"` in #362 reads `"年龄:"`.
- Glossary: **no CJK contact, no change** names its bracket exceptions.
