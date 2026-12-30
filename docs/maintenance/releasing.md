# Releasing

Run `npm run bump-version <x.y.z>` first; `AGENTS.md` says what it changes.

When the release won't ship a new extension to the Chrome Web Store, restore the manifest version with `git restore browser-extensions/chrome/manifest.json` before committing, so the manifest doesn't claim an extension release that never happens. [`/verify-before-npm-publish`](../../.claude/skills/verify-before-npm-publish/SKILL.md) decides: it fails when extension build inputs changed since the last store release but the manifest wasn't bumped, or didn't change but the manifest was.

Before step 1, replace the `## vX.Y.Z / yyyy-mm-dd` heading in `CHANGELOG.md` with the version and the release date, and commit it.

1. **Verify**: run `/verify-before-npm-publish`, or the command block in its `SKILL.md` where the command is unavailable. It must print `VERIFY OK` on the exact HEAD being tagged, so rerun it whenever HEAD moves after a pass.
2. **Tag**: tag (`git tag -a vX.Y.Z -m ""`) and push master plus the tag only after the user says "publish".
3. **npm publishing** runs in GitHub Actions (`publish.yml`) on a pushed `v*` tag, using npm Trusted Publishing (OIDC). Never run `npm publish` locally. ADR 0014 records why publishing is one job, not a pack/publish split.
4. **Confirm**: `npm install pangu@X.Y.Z --min-release-age=0` in a scratch directory.
