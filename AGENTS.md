# AGENTS.md

## Constraints

- Preserve the zero-runtime-dependency package design unless the user explicitly accepts a new dependency and its maintenance cost.
- Keep exact dependency versions in `package.json`; do not introduce `^` or `~` ranges.

## Workflow

- In GitHub issues, put real examples right after the scope. Keep explanations brief and focused on expected behavior. Omit actual output, rule analysis, proposed fixes, and prototype results.
  - Follow each call with the exact output on `// expected:` lines, even when the input should stay unchanged ([#362](https://github.com/vinta/pangu.js/issues/362)).
  - Group related examples in one code block. Split them when a short explanation between blocks clarifies why the cases differ ([#370](https://github.com/vinta/pangu.js/issues/370)).
  - For page examples, include the URL and expected HTML. Describe any effects the HTML alone cannot show, such as the visible gap or what gets copied as plain text ([#366](https://github.com/vinta/pangu.js/issues/366)).
- For model-assisted prompt experiments, use [prompt-experiments](.agents/skills/prompt-experiments/SKILL.md). Ordinary deterministic spacing fixes use the Verification checks.
- Before editing `CHANGELOG.md`, read [docs/maintenance/writing-changelog.md](docs/maintenance/writing-changelog.md).

## Verification

- Run `npm run build` before `npm run lint` or `npm run typecheck`; these checks depend on generated package outputs. The `test` and `test:*` scripts already run the full build.
- Run the smallest check that covers the files changed, then broaden only when risk or failures require it: `npm run test:shared`, `test:node`, `test:browser`, or `test:extension` by area, and `npm run lint:package` for build, packaging, or export changes.
- Do not leave new warnings behind.

## Glossary

- `CONTEXT.md` is the glossary of terms the spacing rules, docs, and code share. Read it before touching spacing rules, and use its terms, never the synonyms it lists under _Avoid_.
- Never blanket find-replace a domain term: pangu vocabulary doubles as ordinary verbs (space, settle). After a rename, grep the changed files for the old word's remaining forms, identifiers included, and read each hit for noun versus verb.

## Spacing Rules

- First check that the problem exists, before you review a fix, prototype, or write tests. An issue or a PR is a claim, even when the user filed it. Report these, recommend going on or closing it, and stop until the user decides:
  - Who hit it on real text, with a link. Search open and closed issues and PRs in `vinta/pangu.js`, `vinta/pangu.py`, and `vinta/pangu` (pangu.go) first: a closed one can hold the count, the decision, and a working fix. "Nobody" is an answer.
  - Whether the input is supported. Web pages and plain text are; Markdown and source code are not.
  - How many times it happens in text that spacing reaches, over about 50 zh.wikipedia pages and 100 forum posts, next to how many times the same shape sits in an ignored element. Quote every hit when there are few.
  - When nobody hit it and the hits are few, recommend closing it, unless one short condition looks enough to fix them and make nothing worse. The bracket rule for #362 went through three versions, an ADR, and a PR before this count. One condition then fixed 17 places in 45,683 text nodes.
- Take counts and test sentences from the page's HTML, one text node at a time. Skip the elements text spacing ignores (`<code>`, `<pre>`, `<kbd>`, `<samp>`, `<tt>`) and `<math>`. Never use a plain-text export: Wikipedia's drops the tags, so `eval()` in a `<code>` looked like prose.
- When one example turns out to be wrong, recheck everything else taken from the same source before you continue: tests, counts, and docs.
- Decisions that changed a spacing contract are ADRs in `docs/adr/`. Check them before proposing a rule change that reverses one.
- Before fixing a spacing issue, tell the user in your first line who reaches the code path, by function name: only a string passed to `spaceText()` (the CLI and `spaceFile()` pass one too), only a page (`spacePage()`, `autoSpacePage()`, the extension), or both. A text spacing rule reaches both, since a page's text node is a string too. A real tag or attribute reaches only `spaceText()`, since a text node holds no tags. Boundary spacing reaches only a page. When a case or a candidate looks rare or unusual, ask the user whether to support it before building for it. Put "stop doing it" in the candidate table beside the fixes. Attribute spacing in HTML strings grew a skip list, then an allowlist with per-element rules, across two PRs; deleting it fixed the bug with less code than master had.
- Open every issue and PR about a spacing problem with that scope in its first sentence, and name the side that is not affected too: "Only a string passed to `spaceText()` is affected. A page is not, since a text node holds no attributes." Say it with function names, because a shape like `CJK<code>A</code>CJK` reads the same for both sides and "text spacing" covers a page's text nodes as well. A fix for attribute values in HTML strings reads as a page bug when nothing at the top says pages are untouched.
- When fixing a spacing issue, first try absorbing it into an existing rule (widen a character class, adjust a lookahead, rename the rule if its name stops matching). Add a separate rule when the tweak would overcomplicate the existing one, such as forcing one regex to serve two unrelated readings: optimize for total complexity of the rule set, not rule count.
- Start with the simplest candidate that fixes the hits, and add a condition only for a hit it misses. Keep the counts in the ADR.
- Before changing a spacing rule, prototype every candidate on a patched copy of the built engine (`dist/shared/index.js`) and generate a per-case table with one block per case: input, rules output, extension output. Cover the symbol's test file plus real-world shapes, and decide on the diff between candidates, never on argument.
- A rule change should alter only the shapes it targets. Run each candidate over every `tests/shared` input and over whole real-world files as written, not single lines, and list every output that changes outside the target as a before/after line, marked better or worse. Narrow the rule until each worse entry is gone or the user accepts it; never accept one yourself or write it as a passing test. When it cannot be narrowed, drop or defer the change instead of adding a fix on top of it. A hyphen added to the tag name pattern looked harmless line by line, but on whole files it hid text up to the next `>` several lines down.
- Before changing a spacing rule in `src/`, write the expected outputs as tests, known misses included, and wait for the user to review them.
- When a simpler spacing rule is blocked only by rare test cases (typo-shaped input, degenerate shapes, nothing a real user reported), challenge the user to drop those cases instead of complicating the rule to preserve them. Show the candidate rule and exactly which expectations it breaks, then recommend dropping. Comment dropped cases out in place with `// Rare cases, ignore`, and record reversals of documented contracts as an ADR (precedent: ADR 0007). This licenses dropping rare-case contracts, not pruning tests in general.
- Example inputs use real-world text only. Never invent a name, term, or sentence to show an unlisted or boundary case; made-up input proves nothing about real text. A synthetic token is allowed only for a regex-boundary unit test, and says so.
  - Prefer text originally written in Traditional Chinese (zh-TW). When you find none, use real Simplified Chinese text exactly as written. When you find neither, drop the case unless it is a regex-boundary unit test. Existing Simplified tests stay.
  - Never convert one script to the other: converted text is not what anyone wrote. zh.wikipedia converts in its `zh-tw` view, so read its HTML with `?variant=zh`, which keeps each author's characters.
- A per-line reading (pipe, plus, hyphen) must test its contact before an earlier rule spaces that contact away. Plus reading missed every `CJK+A` line until it moved ahead of the operator rules, while the glossary promised the flip all along. When a glossary promise fails on a shape, check rule order before the regex.

## Style

- Avoid hard-wrapping Markdown prose; keep paragraphs and list items on single logical lines unless a format requires manual line breaks.
- Do not wrap code comments early. Fill each comment line up to Prettier's `printWidth` (200, in `.prettierrc.json`) and break only when the line would exceed it. Prettier never reflows comment text, so an early-wrapped comment stays narrow forever.
- Write code comments in English with ANS characters only. Never paste CJK sample text from tests into a comment: a generic shape written with `CJK` and ANS class names (`CJK | CJK`, `A+CJK`) is cleaner and easier to read than a full real-world example line. Use `\uXXXX` escape notation when a specific character matters.
- Prefix a console call with `[pangu]` only in code that runs in an ordinary web page's console (content scripts, `src/shared/`), where the prefix is the only filter separating our logs from the site's. Options page, popup, and service worker logs stay unprefixed.

## Tests

- In `tests/shared/`, write each `spaceText` case as its own literal `expect(...).toBe(...)` statement, never a loop or `it.each`, so a failure names its input. When the input is a sentence or the line would be longer than 120 columns, put `expect(...)` and `.toBe(...)` on two aligned lines under `// prettier-ignore`, so the two strings are easy to compare. Prettier wraps only at 200, so it does not catch these.
- Keep every `// FIXME` line and `FIXME:` prefix in tests, even beside `it.fails` or `test.fail`: the user greps FIXME to find pending work.
- `fixtures/` has no `.prettierignore` on purpose. A byte-sensitive fixture carries a leading `<!-- prettier-ignore -->` pragma that `loadFixture()` strips before browser tests byte-compare `innerHTML` against the `.expected.html` files. The pragma guards only the next node, so many fixtures fail `prettier --check`. Never format fixtures in bulk (a repo-wide `prettier --write` breaks browser tests), and leave unreferenced fixtures alone.

## Releasing

- `npm run bump-version <x.y.z>` bumps `package.json`, the extension manifest, `src/shared/index.ts`, and `examples/package.json`, then builds and packs the extension zip. It does not commit or tag. Run it only when the task explicitly asks for a release/version flow.
- Before changing release or packaging scripts, verify their generated output paths.
- For a release, follow [docs/maintenance/releasing.md](docs/maintenance/releasing.md). Tag and push only after the user says "publish". Never run `npm publish` locally: publishing runs in GitHub Actions on a pushed `v*` tag.
