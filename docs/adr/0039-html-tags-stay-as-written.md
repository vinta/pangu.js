# HTML tags stay as written

[ADR 0005](0005-bare-unpaired-tags-read-as-mentions.md) kept text spacing inside attribute values. [pangu.js#355](https://github.com/vinta/pangu.js/issues/355) showed what that does to a value that is not text: `<h2 id="什么是-javascript-语言">` became `<h2 id="什么是 - javascript - 语言">`, and the `href="#什么是-javascript-语言"` pointing at it stopped matching.

We measured it on 23 pages and READMEs from zh.wikipedia, MDN, GitHub Docs, Douban, PTT, iThome, and others, 46,663 tags in total. `spaceText()` changed 1,238 attribute values. At least 412 of them are not text: `id` 297, `href` 68, ARIA ID references 26, `onclick` 14, and `class` 7. 758 are `title` and `alt` text.

The decision:

1. **`spaceText()` leaves every attribute value as written.** `<a href="/wiki/JavaScript%E5%BC%95%E6%93%8E" title="JavaScript引擎">JavaScript引擎</a>` reads `<a href="/wiki/JavaScript%E5%BC%95%E6%93%8E" title="JavaScript引擎">JavaScript 引擎</a>`.
2. **Text spacing is for plain text.** On a page it sees one `Text` node at a time and never reads an attribute. An HTML string now gets the same treatment.

Alternatives rejected:

- **A list of attributes to skip.** [pangu.js#359](https://github.com/vinta/pangu.js/pull/359) skipped `id`, `href`, `class`, and the ARIA ID references. It still spaced `form` and `list`, which point at an `id`, and any attribute a framework adds, like Wikipedia's `data-noteta-code`.
- **A list of attributes to space.** [pangu.js#367](https://github.com/vinta/pangu.js/pull/367) spaced `alt`, `aria-description`, `aria-label`, `placeholder`, and `title`. It kept the 758 text values, but it needed an attribute matcher, a tag pattern that reads quotes, and per-element rules for `label` and `value`. That is an HTML parser growing inside a plain text engine.

## Consequences

- This reverses the attribute sentence in ADR 0005, and the single-quoted values from [pangu.js#347](https://github.com/vinta/pangu.js/pull/347). `<input value='測試123'>` stays as written.
- Text in `title` and `alt` stays tight in an HTML string.
- [ADR 0026](0026-urls-are-protected-units.md) said attribute values reach `spaceText()`. They no longer do: a URL inside `href="..."` is hidden with its tag.
- A tag name with a hyphen is read as a tag, so a custom element's attribute values stay as written too: `<mdn-language-switcher translations="[{&quot;native&quot;:&quot;日本語&quot;}]">`.
- A `>` inside a quoted attribute value still ends the tag there, and the rest of the tag is read as text.
- Glossary: the HTML entry says attribute values are protected with their tag.
