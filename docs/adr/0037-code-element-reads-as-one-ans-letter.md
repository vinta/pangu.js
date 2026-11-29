# A code element reads as one ANS letter at a boundary

Text inside `<code>` is never spaced, and the element was invisible to boundary spacing too. `例如<code>x_1</code>表示` stayed as written. The two text nodes around the element were read as adjacent, so a space could only come from their own characters, and it landed after the element. 028dbf5a spaced `<code>` in 2019 for [issue 97](https://github.com/vinta/pangu.js/issues/97) with a rule that looked at sibling text nodes only. It spaced ANS from code as well, and 50cfcf36 retired it because of fragmented text nodes.

The decision:

1. **A code element takes part in boundary spacing.** It is a `<code>` or `<pre>` element outside any other ignored element: one rule for both tags. The walker collects the element itself, never its text, so it sits in the list between the text nodes around it.
2. **It reads as one ANS letter, whatever it holds.** `使用<code>/kill</code>不能击杀它。` reads `使用 <code>/kill</code> 不能击杀它。`. CJK next to it is spaced from it, even when the code holds CJK: `<code>cd フォルダの場所</code> を実行します`. ANS next to it stays tight (`<code>gt</code>or<code>gT</code>`), by no CJK contact, no change. Punctuation and brackets follow the text rules for a letter, so `（<code>-&gt;</code>）` stays tight.
3. **The space goes outside the element.** `<code>` joins the space-sensitive tags, next to links and `<i>`. The space lands at the end of the text node before it, at the start of the text node after it, or in a pangu element when the other side is space-sensitive too. Pangu never writes inside it.
4. **A space at the edge inside the code already separates.** `Option<code>--reload </code>は` gets nothing more.

Alternatives rejected:

- **Read the code's own first and last characters.** Prototyped: the symbol rules fire on code. A leading slash or dot stays tight on that side only, so `通过<code>.Last.value</code>去获取` comes out as `通过<code>.Last.value</code> 去获取`.
- **Space ANS from code too**, as zhlint does and as 028dbf5a did. It breaks no CJK contact, no change. autocorrect spaces CJK only.
- **Leave it to native text-autospace.** The extension sets `code { text-autospace: no-autospace }`, and Chromium 149 renders no gap at the edge of the element. The gap also ignores symbols, and the npm package would get nothing.
- **Wait for Markdown support** ([issue 127](https://github.com/vinta/pangu.js/issues/127)). A page already has the `<code>` element, so nothing needs parsing.

## Consequences

- `CJK<code>A</code>CJK` becomes `CJK <code>A</code> CJK` on a page. `spaceText()` does not change.
- The text nodes on the two sides of a code element are no longer adjacent, so a space that came from reading across it is gone: `<code>gt</code>or` used to get a space before `or`.
- Other ignored elements are still read across: `<textarea>`, an element with the `no-pangu-spacing` class, and an element with `contenteditable`. A `<code>` inside one of them is not a code element. A `<code>` inside a `<pre>` belongs to that `<pre>`.
- A `<pre>` is a block by default, and a `<code>` styled as a block still counts as a code element. Their spaces land at a line edge, where they do not render. Under a parent with `white-space: pre-wrap`, they do render. A `<pre>` styled inline gets visible spaces on both sides, like a `<code>`.
- A code element shares the limitation links have: `<a>CJK</a><b><code>A</code></b>` gets no space, because the `<pangu>` would be the first child of `<b>` and is removed. The same rule keeps a `<pangu>` from landing between table cells or list items.
- A hidden code element gets no space, by the hidden check that links use.
- `DomWalker.collectTextNodes()` and `DomWalker.findAdjacentTextNode()` return code elements next to text nodes.
- The walker's filter runs for every element now, not only for text nodes.
- Glossary: code element is a new entry. Boundary spacing no longer lists an ignored tag between two text nodes as a case where nothing is added, which the code never did: `CJK A<pre>...</pre>CJK` already got a space after the `<pre>`.
