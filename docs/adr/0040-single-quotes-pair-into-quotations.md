# Single quotes pair into quotations

Two rules space a single quote from the CJK it touches, and neither can tell an opening quote from a closing one. Only a quotation that held nothing but CJK was protected, and it stayed tight on both sides: `都是'髒雪球'的例子` was unchanged. When a quotation held anything else, CJK next to its quotes got a space on the inside: `意為'終結，結論'。` read `意為 ' 終結，結論 '。` ([pangu.js#384](https://github.com/vinta/pangu.js/issues/384)).

A quote between two CJK characters looks the same whether it opens or closes, so its neighbors cannot settle which it is. Double quotes are paired for the same reason. A single quote is harder, since it is also an apostrophe, an arcminute, and a prime.

The decision:

1. **Two single quotes on one line make a quotation, whatever it holds.** The quotes stay tight on the inside and get a space on the outside where they touch CJK, like double quotes. `都是'髒雪球'的例子` reads `都是 '髒雪球' 的例子`, and `意為'終結，結論'。` reads `意為 '終結，結論'。`.
2. **A quote right after a letter or digit never opens a quotation.** `北緯38°51'和41°18'` reads `北緯 38°51' 和 41°18'`, and `以3'端至5'端的方向` reads `以 3' 端至 5' 端的方向`.
3. **The exception is the prefix of a string literal that holds only CJK**: `u`, `U`, or `N`. `u'縣市長'` in Python and `N'张三'` in SQL stay as written.
4. **A possessive never opens a quotation, and it has no letter or digit after its `s`.** `林家豪's` is a possessive, and `請問這是'some personal's claim'` opens a quotation.

We measured it on 275 zh.wikipedia pages that have a single quote next to CJK. Dropping the CJK-only protection added 433 spaces outside quotations and removed none. It also stopped reading the CJK between two quotations as a quotation, as in `條目'Antichrist'的章節'History'的部份`.

Alternatives rejected:

- **Remove both spacing rules.** The inside stays tight, but so does the outside, and `北緯38°51'和` loses its space. It removed 866 spaces on those pages.
- **Keep CJK-only quotations tight on the outside.** The spacing would depend on what the quotation holds: `改成'你好'` next to `意為 '終結，結論'。`.
- **Pair across line breaks**, as double quotes do. A stray single quote is common, and it shifted the pairs on every line after it: 37 lines on 19 of the pages changed, and 16 more CJK-only quotations got spaces inside.
- **Let any letter open a quotation**, to cover every string prefix. A prime would open one too: `而A'與a也同名而去讓A'攀A的關係`.

## Consequences

- A stray quote shifts the pairs on the rest of its line. In `Bahá'í` the quote follows `á`, which is not in the letter class, so a CJK-only quotation later on that line gets spaces inside.
- A quotation that wraps onto the next line still gets spaces inside its quotes.
- Any other string prefix (`r'CJK'`) gets spaces inside its quotes.
- On a page, a quotation that a link or another element splits is not paired, so a space can go inside its opening quote (`CJK:'<a>CJK</a>'` reads `CJK: ' <a>CJK</a>'`). We do not handle it, see [ADR 0038](0038-colon-before-a-bracket-or-a-quote-gets-a-trailing-space.md).
- `SINGLE_QUOTE_PURE_CJK` leaves the shared entry's exports, and `SINGLE_QUOTE_CONTENT` joins them.
- Glossary: the punctuation entry gains single-quoted segments.
