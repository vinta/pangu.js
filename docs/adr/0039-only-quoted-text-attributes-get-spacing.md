# Only quoted text attributes get spacing

ADR 0005 kept spacing inside HTML attributes. [Issue 355](https://github.com/vinta/pangu.js/issues/355) showed how this changed fragment links, IDs, classes and ARIA references. Listing attributes to protect is fragile. Protecting `id` while still spacing `form` or `list` can disconnect a control from its form or datalist.

In HTML strings, `spaceText()` spaces only the single- or double-quoted values of `alt`, `aria-description`, `aria-label`, `placeholder`, and `title`. Match the whole name case-insensitively. Preserve the original name, whitespace around `=`, and quotes. Read each quoted value as a unit so a `title` inside another value cannot trigger spacing.

## Consequences

- Even a visible `value` stays as written. The same attribute can hold a hidden identifier or other submitted data. This changes the `input` examples from [PR 347](https://github.com/vinta/pangu.js/pull/347).
- Some readable text in `data-title` and other application attributes stays tight. This keeps selectors such as `hx-target` and structured data such as Wikipedia's `data-noteta-code` intact.
- Unquoted values stay tight because an inserted space would end the value. On a live page the DOM path spaces text nodes and leaves attribute values alone.
