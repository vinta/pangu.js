# `spaceHtml()` spaces HTML strings

[ADR 0039](0039-html-tags-stay-as-written.md) made text spacing a plain text operation: `spaceText()` only hides tags with a regex. [pangu.js#368](https://github.com/vinta/pangu.js/issues/368) lists what that leaves broken for an HTML string, such as spaced inline CSS and JavaScript, split character references and tight `title` text. `spacePage()` cannot help, since it needs a live page.

The decision is a second method, `spaceHtml()`, and `spaceText()` stays as it is:

1. **A linear scanner modelled on the HTML tokenizer**, with no dependency. It only finds where markup starts and ends. It builds no tree.
2. **Each piece of text between markup is spaced on its own**, as a page does with its text nodes. Nothing is spaced across a tag: there is no boundary spacing.
3. **Content stays as written where `spacePage()` never writes**: `<script>`, `<style>`, `<textarea>`, `<iframe>`, `<pre>`, `<code>`, `<kbd>`, `<samp>`, `<tt>`, `<rt>`, `<rp>`, `contenteditable` and `no-pangu-spacing`.
4. **Only the quoted values of `alt`, `aria-description`, `aria-label`, `placeholder` and `title` are spaced**, the list from [pangu.js#367](https://github.com/vinta/pangu.js/pull/367). The rejection in ADR 0039 was about growing an HTML parser inside `spaceText()`. Here the scanner already knows where each value is, so no per-element rules are needed.
5. **A character reference is read as its character and written back as it was.** Numeric references and a short list of names are read. Any other reference is kept whole, and nothing is spaced against it.
6. **A quote starts a value only right after `=`**, so a stray quote cannot swallow the rest of the page.

## Consequences

- The output is the input with spaces added, plus whatever text spacing itself changes inside one piece of text, such as a middle dot. Markup is unchanged.
- An unclosed tag, comment or raw text element leaves the rest of the string as written.
- An opted-out element whose end tag is omitted, such as `<li class="no-pangu-spacing">`, leaves the rest of the string as written.
- The full table of named references is not shipped.
