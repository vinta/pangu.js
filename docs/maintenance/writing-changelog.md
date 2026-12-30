# Writing Changelog

- Entries are plain factual zh-TW lines saying what literally changed, verified against the commit diffs (test expectation flips are the ground truth), not the issue's framing.
- Retroactive entries only correct a statement that is now false or add a missing scope note; never backfill a change the changelog was deliberately silent about.
- An entry that changes only one of the two says which in its main line, not only in a sub-bullet: `spaceText()` for a string (the CLI and `spaceFile()` pass one too), `spacePage()` for a page (`spaceNode()`, `autoSpacePage()`, and the extension run the same path). An entry with no scope note applies to both. A shape with a tag in it always carries the note, because it reads the same for both: `CJK<code>A</code>CJK` is boundary spacing on a page and stays as written in `spaceText()`, while an attribute value is reached only through `spaceText()`.
- Write an example as a shape (`CJK<i>A</i>CJK` becomes `CJK <i>A</i> CJK`), with `CJK`, `A`, `N`, `S` standing in for characters of that class, never a real-world sentence: the real-world-text rule in AGENTS.md covers test and prototype input, not entries.
- An unreleased version's heading is literally `## vX.Y.Z / yyyy-mm-dd`. The version and the release day are unknown until the release, so fill in both only as part of it.
- No jokes: the humor there is Vinta's own voice.
