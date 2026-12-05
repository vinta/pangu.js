# URL and ID attribute values stay unspaced

ADR 0005 spaced every attribute value. On real pages that breaks a token: an `id` of `CJK-A-CJK` becomes `CJK - A - CJK`, and the `href` fragment that pointed at it gains a space, so the link misses. `aria-controls` was read as `controls`, because the attribute regex was `\w+` and stopped at the hyphen, and the value was spaced anyway. Issue 355 reports 165 changed non-text values across 10 pages, including `id` 105, `href` 23, `class` 16, and ARIA ID references 11, and 838 text values (`title`, `alt`) that should still change. The extension is unaffected: the DOM path never reads attributes.

The decision:

1. **The attribute name includes hyphens and colons.** The regex is `[\w:-]+`, so `aria-controls` and `xml:lang` are the whole name.
2. **A URL, token, or ID-reference value is not spaced.** The names, compared case-insensitively, are `href`, `src`, `srcset`, `action`, `formaction`, `poster`, `cite`, `id`, `class`, `for`, `name`, `style`, event handlers (`on*`), and `aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-owns`, `aria-activedescendant`, `aria-details`, `aria-errormessage`, `aria-flowto`.
3. **Text values and unknown names are still spaced.** `title`, `alt`, `value`, `aria-label`, `data-*`, `hx-*`, and any other name. ADR 0005 still holds for those. An `http://` or `https://` URL inside any value remains a URL unit (ADR 0026).

Skipping `href` alone is not enough: the `id` would still be spaced, and an in-page link would miss it.

## Consequences

- An `id` and the `href` that points at it stay as written, in either quote style.
- An event-handler value is not rewritten, so the script stays as written.
- `value="CJKN"` still reads `value="CJK N"`. `data-*` and `hx-*` still get spaces.
- A name that is only `controls`, not `aria-controls`, is still spaced. That is the point of reading the whole name.
