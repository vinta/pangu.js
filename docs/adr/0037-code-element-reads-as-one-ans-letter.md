# A code element reads as one ANS letter at a boundary

Text inside `<code>` is never spaced, and the element was invisible to boundary spacing too. `例如<code>x_1</code>表示` stayed as written. The two text nodes around the element were read as adjacent, so a space could only come from their own characters, and it landed after the element. 028dbf5a spaced `<code>` in 2019 for [issue 97](https://github.com/vinta/pangu.js/issues/97) with a rule that looked at sibling text nodes only. It spaced ANS from code as well, and 50cfcf36 retired it because of fragmented text nodes.

`<kbd>` and `<samp>` were not ignored at all: text spacing ran inside them, and a boundary space was written inside the element. On the zh.wikipedia article 快捷键, 14 of 278 `<kbd>` gained a leading space, and each of those key caps grew 4.5px wider. On the Chinese GitHub Docs page on keyboard shortcuts, 73 of 339 `<kbd>` gained a leading space. The key cap there is an inline-block that collapses it, so the CJK on its left stayed tight anyway. A key named in CJK got a stray space before `+` (`<kbd>转变</kbd> +<kbd></kbd>`), and `<kbd>Shift键</kbd>` became `<kbd>Shift 键</kbd>`.

The decision:

1. **A code element takes part in boundary spacing.** It is a `<code>`, `<kbd>`, `<samp>`, or `<tt>` element outside any other ignored element: one rule for all four tags. The informative default stylesheet in CSS Text 4 turns off `text-spacing` for `pre, code, kbd, samp, tt` together, to keep the character grid inside preformatted text. `<tt>` is on that list, and a boundary space was written inside it, as in `<kbd>`. The walker collects the element itself, never its text, so it sits in the list between the text nodes around it.
2. **It reads as one ANS letter, whatever it holds.** `使用<code>/kill</code>不能击杀它。` reads `使用 <code>/kill</code> 不能击杀它。`. CJK next to it is spaced from it unless decision 5 applies, even when the code holds CJK: `<code>cd フォルダの場所</code> を実行します`. ANS next to it stays tight (`<code>gt</code>or<code>gT</code>`), by no CJK contact, no change. Punctuation and brackets follow the text rules for a letter, so `（<code>-&gt;</code>）` stays tight.
3. **The space goes outside the element.** `<code>`, `<kbd>`, `<samp>`, and `<tt>` join the space-sensitive tags, next to links, `<i>`, and `<pre>`. The space lands at the end of the text node before it, at the start of the text node after it, or in a pangu element when the other side is space-sensitive too. Pangu never writes inside it.
4. **A space at the edge inside the code already separates.** `Option<code>--reload </code>は` gets nothing more.
5. **A margin on the code element already separates.** Where its margin on the side facing the text is greater than zero, nothing is added on that side: `margin-inline-start` when the text comes before it, `margin-inline-end` when the text comes after it. Padding, border, and background do not count, and neither does a negative margin.
6. **A `<pre>` is a block edge, not a code element.** Text spacing never runs inside it, and boundary spacing adds nothing on either side of it. The text before it never pairs with the text after it. `text-autospace` only acts between characters on the same line, and a `<pre>` is a block. Two scans of real pages held 4740 and 2212 `<pre>`: 1 was inline-level, and nothing was written next to it. heti does the same: `pre` is in its skipped elements with `code`, and also in its block elements, which `code` is not.

Across 54 real pages with inline code, 11 put a margin on it, 0.07em to 0.25em of the surrounding text, always the same on both sides. Only the heti demo page uses a margin with no padding or fill. On 5 of the 11, CJK touches the code. The gap from the CJK glyph to the first code glyph, as served and then with the space added:

- heti: 0.22em to 0.49em
- liaoxuefeng.com: 0.75em to 1.01em
- ruanyifeng.com blog: 0.50em to 0.86em
- techblog.zozo.com: 0.42em to 0.75em
- typescriptbook.jp: 0.26em to 0.49em

With decision 5, each keeps its as-served gap.

Alternatives rejected:

- **Read the code's own first and last characters.** Prototyped: the symbol rules fire on code. A leading slash or dot stays tight on that side only, so `通过<code>.Last.value</code>去获取` comes out as `通过<code>.Last.value</code> 去获取`.
- **Space ANS from code too**, as zhlint does and as 028dbf5a did. It breaks no CJK contact, no change. autocorrect spaces CJK only.
- **Leave it to native text-autospace.** The extension sets `code { text-autospace: no-autospace }`, and Chromium 149 renders no gap at the edge of the element. The gap also ignores symbols, and the npm package would get nothing.
- **Wait for Markdown support** ([issue 127](https://github.com/vinta/pangu.js/issues/127)). A page already has the `<code>` element, so nothing needs parsing.
- **Only add `<kbd>` and `<samp>` to the space-sensitive tags.** The space would move outside, but a key that starts with a symbol would stay unspaced on that side: 77 of 278 `<kbd>` on the Wikipedia page start with one, such as `⊞`. The stray space before `+` and the rewritten key names would stay too. This was read from the current rules' output, not prototyped.
- **Count the margin only from 1/8em**, the width of native text-autospace. It still spaces techblog.zozo.com and typescriptbook.jp, whose margins are 0.105em and 0.10em, although their gaps as served are 0.42em and 0.26em.
- **Read a `<pre>` as a code element too**, one rule for five tags. Prototyped: on real pages it wrote 40 spaces next to a `<pre>`, each 0px wide at a line edge. Under a parent with `white-space: pre-wrap`, the space would render as an indent.
- **Read across a `<pre>`**, as before. `amplify.yml</li></ol><pre>...</pre><ol><li>在其显示` on the docsify deploy page got a space before `在`, because `yml` was paired with it across the block.
- **Decide by the computed `display`** instead of the tag. It differs from the tag on real pages only at a `<kbd>` that is a flex item, where the space is 0px anyway, and a detached element has no computed `display`.
- **Count padding and border too.** Most boxed code would stop getting the space. This is a larger change, and it was not prototyped.
- **Add the space and take the width back**, by shrinking the page's margin, by a negative margin on a pangu element, or by a narrower space character. Each one edits the page's styling, adds elements, or changes the copied text.

## Consequences

- `CJK<code>A</code>CJK` becomes `CJK <code>A</code> CJK` on a page, unless decision 5 applies. `spaceText()` does not change.
- Text inside `<kbd>` and `<samp>` is no longer spaced. With them read like `<code>`, no `<kbd>` text changed on either page above. Across 15 pages and 1278 `<kbd>` and `<samp>` elements, 1 held a CJK and ANS contact inside its text.
- CJK after a key cap that holds CJK gets a space, by decision 2: `<kbd>キー</kbd> を押しながら`.
- The text nodes on the two sides of a code element are no longer adjacent, so a space that came from reading across it is gone: `<code>gt</code>or` used to get a space before `or`.
- Other ignored elements are still read across: `<textarea>`, an element with the `no-pangu-spacing` class, and an element with `contenteditable`. A `<code>` inside one of them is not a code element. A `<code>` inside a `<pre>` belongs to that `<pre>`.
- A `<code>` styled as a block still counts as a code element. Its spaces land at a line edge, where they do not render. Under a parent with `white-space: pre-wrap`, they do render. A `<pre>` styled inline gets no space.
- A code element shares the limitation links have: `<a>CJK</a><b><code>A</code></b>` gets no space, because the `<pangu>` would be the first child of `<b>` and is removed. The same rule keeps a `<pangu>` from landing between table cells or list items.
- A hidden code element gets no space, by the hidden check that links use.
- `DomWalker.collectContentNodes()` and `DomWalker.findAdjacentContentNode()` return code elements next to text nodes.
- The walker's filter runs for every element now, not only for text nodes.
- Native text-autospace still applies inside `<kbd>`, `<samp>`, and `<tt>`, because the extension's stylesheet does not list them.
- AI spacing steps past `<kbd>`, `<samp>`, and `<tt>` when it reads a candidate's sentence, as it does `<code>`.
- `<var>` is left as it is, an ordinary inline element.
- For a code element, the result of `spaceNode()` now depends on the page's CSS. Boxed code with no margin still gets the space, as on zh.wikipedia, GitHub, and wangdoc.com.
- A negative margin is ignored, and the margin is read whatever the element's `display` is.
- No page in the survey had a margin on one side only with CJK touching it.
- Glossary: code element and content node are new entries. Boundary spacing no longer lists an ignored tag between two text nodes as a case where nothing is added, which the code never did: `CJK A<pre>...</pre>CJK` got a space after the `<pre>`. By decision 6 it no longer does.
