# Changelog

All notable changes to **Rental Issues Board** are documented here. This project follows [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`).

## [0.15.2] — 2026-12-26

- Add a plain-English **Guide** tab right inside the board (works offline, on desktop and mobile, on the blank welcome screen, for read-only viewers, and via `#guide`).
- Dynamically display each board's own column names, waiting reasons, and custom workflow categories inside the Guide.
- Explain all 7 default issue categories with real property examples, next steps, and the *"Had we already told the guest?"* rule of thumb — plus priorities, closing outcomes, repeats & links, read-only Hospitable sync, optional AI learning, and safety reminders.
- Add standalone `GUIDE.md` and link it from `README.md`, `Start Here.html`, and the release archives.

## [0.15.1] — 2026-12-25

- Forget one-time Hospitable import credentials immediately in the portable board instead of saving them in browser storage or backups.
- Add legacy token cleanup guidance (**Settings → Hospitable → Disconnect** for older portable files).
- Ship clean, editable MIT source build inputs with byte-identical reproducible output (`node build.cjs`).
- Package `portable-source-<version>.tar.gz`, `version.json`, and complete `SHA256SUMS` in `npm run package`.
- Verify model assignments after app restarts.

## [0.15.0] — 2026-12-25

- Ship a free offline starter kit with solo host, co-host, and team workflow presets and workflow previews.
- Support reusable JSON setup files under **Settings → Workflow**.
- Clarify manual backups, one-time portable home imports, and server-only AI capabilities.

## [0.14.1] — 2026-12-25

- Keep guest follow-ups visible after scheduled messages and service replies.
- Flag first-person promises added by draft suggestions and quote them during review.

## [0.14.0] — 2026-12-25

- Check downloaded backups before switching board files (**Check your download**).
- Simplify the first-repair onboarding flow.
- Resurface recurring reports without overwriting earlier guest quotes or decisions.
