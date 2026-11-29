# A colon is never converted, and an emoticon is one unit

`FIX_CJK_COLON_ANS` rewrote a half-width colon after CJK into `：` when a parenthesis followed, the one colon exception the glossary documented. It matched every `:)` and `:(`: `他只回一個:)就已讀了` became `他只回一個：) 就已讀了`. A letter mouth broke another way. `CJK_PUNCTUATION` read its colon as a label colon, so `他傳了一個:P給我` became `他傳了一個: P 給我`. [pangu.js#316](https://github.com/vinta/pangu.js/issues/316) reported both, and [pangu.py#19](https://github.com/vinta/pangu.py/issues/19) reported the rewrite.

We measured it on 977 lines from zh.wikipedia discussion pages. `CJK:)` appears 189 times and the rule rewrote all of them. `CJK:(` appears 60 times: about 52 frowns and 8 labels. `CJK:D` and `CJK:P` before something other than a letter or digit appear 96 times, all emoticons, all split.

The decision:

1. **A half-width colon is never converted to full-width.** `FIX_CJK_COLON_ANS` and `UPPER_AN` are deleted. This is the rewrite [ADR 0009](0009-nbsp-suppresses-spacing-never-rewritten.md) noted as still standing.
2. **An emoticon is one unit that is spaced from CJK.** The set is `:)`, `:(`, `:-)`, `:-(`, `:D`, `:P`, and `:p`. `呵呵没事就会上来逛逛:)` reads `呵呵没事就会上来逛逛 :)` and `他傳了一個:P給我` reads `他傳了一個 :P 給我`. An emoticon the author already spaced stays as written.
3. **A `(` mouth that closes on its line before any other parenthesis opens a parenthetical.** `摘要表示:(正確台文寫法)` is not a frown and stays tight.
4. **A letter mouth before a letter or digit starts a word.** `壞處:DYK質量可能無人檢查` keeps the label reading, `壞處: DYK 質量可能無人檢查`.

Alternatives rejected:

- **Only delete the conversion.** Emoticons stop being rewritten, but `CJK:)CJK` comes out `CJK:) CJK`, spaced on one side only, and letter mouths stay split.
- **Any later `)` on the line makes `:(` a parenthetical.** It misread 18 real frowns, because a signature such as `(UTC)` often follows on the same line.
- **Skip `:)` inside an unclosed `(`.** It needs a depth count in code, and on the real lines it was right once and wrong once.
- **Semicolon eyes (`;)`).** 1 of 4 real lines is a semicolon list inside parentheses: `那娑(梵;那莎-泰;那洒-壮;)`.
- **A model shape for `CJK:D`.** The rule reads all 96 real cases, and the npm package, pangu.py, and pangu.go have no model.

## Consequences

- A label before a parenthetical loses its full-width colon and stays tight (`參考:(1)在全球化的趨勢下`), like a colon before `[`, `"`, or `「` already does. Whether it should get a trailing space is [pangu.js#350](https://github.com/vinta/pangu.js/issues/350), and the colon test keeps that reading as an expected failure.
- A colon before a closing parenthesis reads as a smile: `(推薦講者:)` becomes `(推薦講者 :)`. 1 of 189 real lines.
- A parenthetical that does not close on its own line reads as a frown.
- A label before a lone `D`, `P`, or `p` reads as an emoticon. The measured text is discussion pages, which have no answer keys or grades.
- On a page, an emoticon is read inside one text node. `<a>CJK</a>:)` gets no space on its left. An element that starts right after the emoticon hides what follows it: `CJK:(<b>CJK</b>)` reads as a frown, and `CJK:D<b>A</b>` reads as an emoticon.
- The `it.fails` emoticon test passes and loses its FIXME.
- `FIX_CJK_COLON_ANS` and `UPPER_AN` leave the shared entry's exports.
- Glossary: the punctuation entry drops the colon exception, and emoticon gets its own entry.
