# A short bracket after a letter or digit stays tight

`AN_LEFT_BRACKET` puts a space between a letter or digit and the opening bracket after it whenever the text holds CJK anywhere. That is right for a name with an explanation: `APT(Advanced Passenger Train)` reads `APT (Advanced Passenger Train)`. It also split a call, a complexity, an oxidation state, and an optional suffix: `session_start ()`, `O (n)`, `Fe (III)`, `HTTP (S)`.

The decision: **the bracket stays tight when it is empty, or holds one letter, one digit, or a Roman numeral written with `I`, `V`, and `X`**. Everything else is spaced as before.

We compared the output before and after on 50 zh.wikipedia pages and 180 V2EX posts: 45683 text nodes with CJK, without code elements, `<pre>`, and `<math>`. 17 places changed, and none got worse. 8 are empty brackets, 5 are complexities, 3 are oxidation states, and 1 is `shift(1)`. The same samples hold about 330 calls that already sit in `<code>` or `<pre>`, where text spacing never runs.

Alternatives rejected:

- **Decide by letter case**: no space when the name or the content starts with a lowercase letter. It changed 18 places in the same text, and 4 got worse: `const(top-level const)`, `const(low-level const)`, `gui(pyside)`, and `SQL(` before a link.
- **Keep only an empty bracket tight.** It fixed 8 places and left `O (n)`, `Fe (III)`, and `HTTP (S)`.
- **Leave a line as written when it looks like code whose only CJK is inside quotes.** Source code is not a supported input, and pages put most code in a code element.

## Consequences

- A call with a longer argument is still split: `str(dict)` reads `str (dict)`. It has the same shape as `gui(pyside)`.
- The first two lines of [pangu.js#362](https://github.com/vinta/pangu.js/issues/362) are still split. They are source code.
