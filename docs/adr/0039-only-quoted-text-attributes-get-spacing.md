# Only quoted text attributes get spacing

ADR 0005 kept spacing inside HTML attributes. [Issue 355](https://github.com/vinta/pangu.js/issues/355) showed how this changed fragment links, IDs, classes and ARIA references. Listing attributes to protect is fragile. Protecting `id` while still spacing `form` or `list` can disconnect a control from its form or datalist.

In HTML strings, `spaceText()` spaces the single- or double-quoted values of `alt`, `aria-description`, `aria-label`, `placeholder`, and `title`. Two other attributes supply labels on specific elements, following the [HTML standard's translatable attributes](https://html.spec.whatwg.org/multipage/dom.html#translatable-attributes).

- Space quoted `label` on `option`, `optgroup`, and `track`. An option's `value` stays as written.
- Space quoted `value` on `input` only when its `type` is `button` or `reset`. The type can be unquoted and can follow the value.

Match whole names and input types case-insensitively. Preserve the original name, whitespace around `=`, and quotes. Read each quoted value as a unit so a `title` or `type` inside another value cannot trigger spacing.

## Consequences

- A submit button can send its label as form data, so `<input type="submit">` keeps its `value`. An `input` without a `type` also keeps its `value`, changing the examples from [PR 347](https://github.com/vinta/pangu.js/pull/347).
- Some readable text in `data-title` and other application attributes stays tight. This keeps selectors such as `hx-target` and structured data such as Wikipedia's `data-noteta-code` intact.
- Unquoted values stay tight because an inserted space would end the value. On a live page the DOM path spaces text nodes and leaves attribute values alone.
