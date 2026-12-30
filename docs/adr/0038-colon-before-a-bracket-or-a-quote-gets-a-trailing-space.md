# A colon before a bracket or a quote gets a trailing space

[ADR 0036](0036-colon-is-never-converted-and-emoticons-are-units.md) left a colon tight before a parenthetical: `參考:(1)在全球化的趨勢下` kept `:(1)`, like a colon before `[` or `"`. [pangu.js#350](https://github.com/vinta/pangu.js/issues/350) asked whether it should get a trailing space, like a colon before CJK, a letter, or a digit. [pangu.js#361](https://github.com/vinta/pangu.js/pull/361) added the rule for `(`, `[`, `{`, `"`, `'`, and `“`, each only when it closes on its line.

We measured it on 376 source lines from zh.wikipedia discussion pages. The search left out `[[`, `{{`, and `''`, which are wikitext markup. `CJK:"` appears 116 times, `CJK:[` 63 times, `CJK:“` 37 times, and `CJK:{` once. `CJK:(` appears 58 times: the emoticon rules read 33 as frowns and leave 25 for the colon rule. `CJK:'` appears 110 times, and 105 of them are in one PHP message file where the quote closes a string (`'用户名:',`).

The decision:

1. **A colon after CJK gets a trailing space before `(`, `[`, or `“`.** `綜合有五點意見值得參考:(1)在全球化的趨勢下` reads `綜合有五點意見值得參考: (1) 在全球化的趨勢下`, and `例如:[5]` reads `例如: [5]`. The emoticon rules read `:(` first, so a frown never reaches the colon rule.
2. **Before `"`, require another `"` later in the same string.** `請更正:"淞滬會戰"於1932年8月13日爆發` reads `請更正: "淞滬會戰" 於 1932 年 8 月 13 日爆發`. A quotation can span a line break. On a page, text spacing sees one text node at a time.
3. **Before `{` or a full-width bracket, the colon stays tight.** `漆在機關外牆的:「資源回收做的好，子孫代代沒煩惱」` is unchanged.
4. **Before `'`, require CJK, a letter, or a digit right after the quote.** `内容写她爸时:'他未出生便已经消失'` reads `内容写她爸时: '他未出生便已经消失'`. A quote that closes a string, as in `'跳转到:',`, stays tight. A single-quoted CJK label that ends in a colon also keeps its quotes tight, like other single-quoted CJK, unless CJK, a letter, or a digit follows the closing quote.

Alternatives rejected:

- **Every bracket and quote must close on its line.** The URL pattern takes the following `]` on 17 of the 63 `CJK:[` lines, so the closing bracket check left examples like `繁體:[https://w.wiki/5AgR]` tight. For `(` the check repeats what the emoticon rules already decided, and removing it changed no line.
- **A space before any `"`.** In `"<strong>姓名:</strong>"`, boundary spacing added a space inside the quotation. `FIX_QUOTE_ANY_QUOTE` cannot remove it because the opening quote is in another text node.
- **A space before `{`.** We found one occurrence. In a synthetic Python format string, changing `{用户:{宽度}}` to `{用户: {宽度}}` raises `ValueError` when formatting a string.
- **A space before any `'`.** It spaced 2 quotations and put a space inside string literals such as `print('学号:', student['stuid'])`.
- **Keep a bracket tight before `'`, so `print('学号:', student['stuid'])` stays as written.** It also removed the space in `HR-X ('91)` and `U+0027 (')`, and `print("学号:")` was still spaced. Code lines are left to [pangu.js#362](https://github.com/vinta/pangu.js/issues/362).
- **Widen the lookahead of `CJK_PUNCTUATION` instead.** It would also space `!`, `;`, `,`, and `?` before a bracket (`CJK,(CJK)`), which we did not measure.

## Consequences

- This reverses the first consequence of ADR 0036. The colon test's expected failure passes and loses its FIXME.
- An opening square bracket gets the space even without a closing bracket (`CJK:[CJK`).
- On a page, when a link splits the quotation in `請更正:"<a>淞滬會戰</a>"。`, the colon stays tight. `spaceText()` sees both quotes and adds the space. The page case is left to [pangu.js#383](https://github.com/vinta/pangu.js/issues/383).
- A quote that closes a label directly before CJK, a letter, or a digit reads as an opening quote, so `'CJK:'CJK` reads `'CJK: ' CJK`, with a space before the closing quote. We found no real line with this shape. On a page, `'CJK:'<b>CJK</b>` is misread too, which is left to [pangu.js#383](https://github.com/vinta/pangu.js/issues/383).
- Single quotes that open and close on the same line stay tight on the inside and get a space outside where they touch CJK, whatever the quotation holds. `都是'髒雪球'的例子` reads `都是 '髒雪球' 的例子`, and `诏:'婕妤王氏隆诞，亲属可依下项推恩……'` reads `诏: '婕妤王氏隆诞，亲属可依下项推恩……'`. A single quote right after a letter or digit never opens a quotation, so arcminutes and primes keep their space: `北緯38°51'和41°18'` reads `北緯 38°51' 和 41°18'` ([pangu.js#384](https://github.com/vinta/pangu.js/issues/384)).
- `CJK_COLON_OPENER` joins the shared entry's exports.
- Glossary: the punctuation entry gains the colon, and the emoticon entry's parenthetical is spaced.
