# A colon before a bracket or a quote gets a trailing space

[ADR 0036](0036-colon-is-never-converted-and-emoticons-are-units.md) left a colon tight before a parenthetical: `參考:(1)在全球化的趨勢下` kept `:(1)`, like a colon before `[` or `"`. [pangu.js#350](https://github.com/vinta/pangu.js/issues/350) asked whether it should get a trailing space, like a colon before CJK, a letter, or a digit. [pangu.js#361](https://github.com/vinta/pangu.js/pull/361) added the rule for `(`, `[`, `{`, `"`, `'`, and `“`, each only when it closes on its line.

We measured it on 376 source lines from zh.wikipedia discussion pages. The search left out `[[`, `{{`, and `''`, which are wikitext markup. `CJK:"` appears 116 times, `CJK:[` 63 times, `CJK:“` 37 times, and `CJK:{` once. `CJK:(` appears 58 times: the emoticon rules read 33 as frowns and leave 25 for the colon rule. `CJK:'` appears 110 times, and 105 of them are in one PHP message file where the quote closes a string (`'用户名:',`).

Those lines came from a search for these shapes, so they show that a shape exists, not how common it is. In 62660 text nodes from 50 zh.wikipedia articles, 20 discussion pages, 180 V2EX posts, and 110 PTT posts, `CJK:(` that is not a frown appears once, `CJK:"` once, and `CJK:[`, `CJK:“`, and `CJK:'` never.

The decision:

1. **A colon after CJK gets a trailing space before `(`, `[`, or `“`.** `綜合有五點意見值得參考:(1)在全球化的趨勢下` reads `綜合有五點意見值得參考: (1) 在全球化的趨勢下`, and `例如:[5]` reads `例如: [5]`. The emoticon rules read `:(` first, so a frown never reaches the colon rule.
2. **Before `"`, `'`, `{`, or a full-width bracket, the colon stays tight.** `請更正:"淞滬會戰"於1932年8月13日爆發` reads `請更正:"淞滬會戰" 於 1932 年 8 月 13 日爆發`, and `'跳转到:',` and `漆在機關外牆的:「資源回收做的好，子孫代代沒煩惱」` are unchanged.

Alternatives rejected:

- **Every bracket and quote must close on its line.** The URL pattern takes the following `]` on 17 of the 63 `CJK:[` lines, so the closing bracket check left examples like `繁體:[https://w.wiki/5AgR]` tight. For `(` the check repeats what the emoticon rules already decided, and removing it changed no line.
- **A space before `"` when another `"` follows in the same string, and before `'` when CJK, a letter, or a digit follows it.** A straight quote opens and closes with the same character, so each needs its own condition, and a link that splits the quotation hides the second quote. Neither condition changed a text node in the sample.
- **A space before any `"`.** In `"<strong>姓名:</strong>"`, boundary spacing added a space inside the quotation. `FIX_QUOTE_ANY_QUOTE` cannot remove it because the opening quote is in another text node.
- **A space before `{`.** We found one occurrence. In a synthetic Python format string, changing `{用户:{宽度}}` to `{用户: {宽度}}` raises `ValueError` when formatting a string.
- **A space before any `'`.** It spaced 2 quotations and put a space inside string literals such as `print('学号:', student['stuid'])`.
- **Keep a bracket tight before `'`, so `print('学号:', student['stuid'])` stays as written.** It also removed the space in `HR-X ('91)` and `U+0027 (')`, and `print("学号:")` was still spaced. Code lines are left to [pangu.js#362](https://github.com/vinta/pangu.js/issues/362).
- **Widen the lookahead of `CJK_PUNCTUATION` instead.** It would also space `!`, `;`, `,`, and `?` before a bracket (`CJK,(CJK)`), which we did not measure.

## Consequences

- This reverses the first consequence of ADR 0036. The colon test's expected failure passes and loses its FIXME.
- An opening square bracket gets the space even without a closing bracket (`CJK:[CJK`).
- The spacing around a single-quoted quotation is in [ADR 0040](0040-single-quotes-pair-into-quotations.md).
- `CJK_COLON_OPENER` joins the shared entry's exports.
- Glossary: the punctuation entry gains the colon, and the emoticon entry's parenthetical is spaced.
