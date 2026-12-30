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
- On a page, a quotation can be split by a link or sit inside another element, where text spacing cannot see both quotes. See the update below.
- A quote that closes a label directly before CJK, a letter, or a digit reads as an opening quote, so `'CJK:'CJK` reads `'CJK: ' CJK`, with a space before the closing quote. We found no real line with this shape. On a page, `'CJK:'<b>CJK</b>` is misread the same way.
- The spacing around a single-quoted quotation is in [ADR 0040](0040-single-quotes-pair-into-quotations.md).
- `CJK_COLON_OPENER` joins the shared entry's exports.
- Glossary: the punctuation entry gains the colon, and the emoticon entry's parenthetical is spaced.

## Update: a quotation that another element splits or holds

[pangu.js#383](https://github.com/vinta/pangu.js/issues/383): boundary spacing adds the space in two cases, only when nothing separates the two text nodes.

1. **A text node ends with the colon and a straight quote.** Content touches the quote, so it reads as an opening quote. `我覺得以維基百科:"<a>自由的百科全書</a>"` reads `我覺得以維基百科: "<a>自由的百科全書</a>"`.
2. **A text node ends with the colon, and the next one starts with a quotation.** The conditions are the same as inside one string. `改編為:<i>"el equipo del gobierno, la vergüenza del país"</i>` reads `改編為: <i>"el equipo del gobierno, la vergüenza del país"</i>`. In `"<strong>姓名:</strong>"` the next text node is a lone quote, so the colon stays tight.

We found one place in 114493 text nodes with CJK, from 586 zh.wikipedia, V2EX, and PTT pages. We then searched zh.wikipedia for these shapes and compared the output on 37 pages. 36 places changed, and none got worse: 30 of the first case and 6 of the second. Some are copies of one paragraph on several pages, so there are 31 different passages. All of them are double quotes.

Alternative rejected:

- **Pair the straight quotes across the text nodes of a block.** It changed the same 36 places. It reads the whole block again for every colon, so 4000 synthetic quotations in one block took 6.3 s instead of 58 ms. In a synthetic list, a stray `"` in one item kept the colon tight in the next.

Known misses:

- `'CJK:'<b>CJK</b>` and an unclosed `CJK:"<a>CJK</a>` get the space. We found neither on a real page.
- When the link comes later in the quotation, the colon stays tight and a space goes inside the opening quote: `汉语直译:"这里是<a>罗德岛</a>，就在这里跳吧！"` reads `汉语直译:" 这里是<a>罗德岛</a>，就在这里跳吧！"`.
