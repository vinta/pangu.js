# A colon before a bracket or a quote gets a trailing space

[ADR 0036](0036-colon-is-never-converted-and-emoticons-are-units.md) left a colon tight before a parenthetical: `參考:(1)在全球化的趨勢下` kept `:(1)`, like a colon before `[` or `"`. [pangu.js#350](https://github.com/vinta/pangu.js/issues/350) asked whether it should get a trailing space, like a colon before CJK, a letter, or a digit. [pangu.js#361](https://github.com/vinta/pangu.js/pull/361) added the rule for `(`, `[`, `{`, `"`, `'`, and `“`, each only when it closes on its line.

We measured it on 376 source lines from zh.wikipedia discussion pages. The search left out `[[`, `{{`, and `''`, which are wikitext markup. `CJK:"` appears 116 times, `CJK:[` 63 times, `CJK:“` 37 times, and `CJK:{` once. `CJK:(` appears 58 times: the emoticon rules read 33 as frowns and leave 25 for the colon rule. `CJK:'` appears 110 times, and 105 of them are in one PHP message file where the quote closes a string (`'用户名:',`).

The decision:

1. **A colon after CJK gets a trailing space before `(`, `[`, `{`, `"`, or `“`.** `綜合有五點意見值得參考:(1)在全球化的趨勢下` reads `綜合有五點意見值得參考: (1) 在全球化的趨勢下`, `例如:[5]` reads `例如: [5]`, and `請更正:"淞滬會戰"於1932年8月13日爆發` reads `請更正: "淞滬會戰" 於 1932 年 8 月 13 日爆發`. The bracket or quote does not have to close on its line.
2. **Before a full-width bracket, the colon stays tight.** `漆在機關外牆的:「資源回收做的好，子孫代代沒煩惱」` is unchanged.
3. **The emoticon rules still read `:(` first.** The colon rule runs after them, so a frown never reaches it.

Alternatives rejected:

- **Every bracket and quote must close on its line.** A URL takes the `]` right after it, so `繁體:[https://w.wiki/5AgR]` stayed tight: 17 of the 63 `CJK:[` lines. For `(` the check repeats what the emoticon rules already decided, and removing it changed no line. For `"` it changed nothing where the quote closes.
- **A space before `'` too.** It spaced 2 quotations and put a space inside string literals: `print('学号:', student['stuid'])` became `print (' 学号: ', student ['stuid'])`. `FIX_QUOTE_ANY_QUOTE` strips that space again for `"`, and `'` has no such rule.
- **Widen the lookahead of `CJK_PUNCTUATION` instead.** It would also space `!`, `;`, `,`, and `?` before a bracket (`CJK,(CJK)`), which we did not measure.

## Consequences

- This reverses the first consequence of ADR 0036. The colon test's expected failure passes and loses its FIXME.
- A bracket that never closes gets the space too (`CJK:[CJK`).
- A colon before `'` is left to [pangu.js#362](https://github.com/vinta/pangu.js/issues/362).
- `CJK_COLON_OPENER` joins the shared entry's exports.
- Glossary: the punctuation entry gains the colon, and the emoticon entry's parenthetical is spaced.
