# Release & Version Control Guide

This runbook keeps every public **Rental Issues Board** release predictable, reproducible, and safe for non-technical hosts.

## Versioning policy

Rental Issues Board uses [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`):

- **PATCH** (`0.15.x`): bug fixes, safety improvements, copy fixes, and documentation updates — safe drop-in upgrades.
- **MINOR** (`0.x.0`): new host features or workflow presets that remain compatible with existing JSON backups.
- **MAJOR** (`x.0.0`): breaking changes to backup format, settings, or upgrade requirements.

## Release checklist

1. **Create a branch** from `main` (never commit release edits directly to `main`).
2. **Bump `version`** in `package.json`.
3. **Update `CHANGELOG.md`** with plain-English bullets explaining what changed for hosts (no internal jargon).
4. **Verify tests and build:**
   ```sh
   npm run build
   npm test
   ```
   When desktop Chrome is available, also run `npm run gauntlet`.
5. **Check privacy & secrets:** confirm no real guest names, addresses, booking links, tokens, backups, or private keys appear in git status or release notes.
6. **Package the release into a new directory:**
   ```sh
   npm run package -- ../rib-release-<version>
   ```
   Verify every checksum:
   ```sh
   cd ../rib-release-<version> && shasum -a 256 -c SHA256SUMS
   ```
7. **Merge PR to `main` and create an annotated Git tag** matching `v<version>`:
   ```sh
   git tag -a v<version> -m "Rental Issues Board <version>"
   git push origin v<version>
   ```
8. **Publish the GitHub release** (never leave drafts pointing at stale assets) with all 6 generated files attached:
   - `Rental-Issues-Board.html`
   - `Rental-Issues-Board-<version>.zip`
   - `Rental-Issues-Board-Starter-<version>.zip`
   - `portable-source-<version>.tar.gz`
   - `version.json`
   - `SHA256SUMS`
9. **Sync downstream public pages & update check:**
   - Update the live `/version` endpoint so **Settings → Updates → Check for updates** sees the new release.
   - Update `version`, `releaseDate`, `portableSha256`, `sourceSha256`, and `releases` in the Oikos Tools page config.
   - Verify downloading `Rental-Issues-Board.html` and restoring a backup from the previous version in a clean browser profile.
