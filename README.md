# Rental Issues Board

[![License: MIT](https://img.shields.io/badge/License-MIT-37453b.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Version-0.15.2-ebe5d3.svg)](CHANGELOG.md)
[![Node.js](https://img.shields.io/badge/Node.js-24%2B-66806d.svg)](https://nodejs.org/)

An open-source, MIT-licensed maintenance tracker for vacation rental hosts. Every open issue across your homes sits on one simple board — no coding, no account, and no monthly fee required.

[MIT license](LICENSE) · [Host guide & definitions](GUIDE.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Releasing](RELEASING.md) · [Workflows](docs/workflows.md) · [Walkthrough](TRIAL.md)

![The board: six summary tiles, filters, and Needs action, In progress and Waiting columns.](board.png)

## Quick start for hosts (no coding needed)

1. **Download the free board:** Grab **`Rental-Issues-Board.html`** from the latest release (or unzip **`Rental-Issues-Board-Starter-<version>.zip`** and open **`Start Here.html`**).
2. **Save it in a regular folder:** Put the file somewhere you won't accidentally delete it, such as *Documents → Rental Issues Board*.
3. **Open it in desktop Chrome:** Double-click the file, click **Add a home**, and log your first repair. Click **Guide** in the top bar anytime for a plain-English walkthrough and definitions (also in [GUIDE.md](GUIDE.md)). Your data stays private on your own computer.
4. **Save a backup once in a while:** Click **Settings → Backup & restore → Download backup** so you always have a safe copy before switching computers or updating.

> **Not a software person? That's it.** You can ignore Git, Node.js, and the technical sections below unless you want the Mac app with automatic backups, Hospitable message checks, or AI drafts.

## Start here (all editions)

**Downloaded the free HTML board?** Keep the file in one folder and open it in desktop Chrome. Select **Add a home**. Your changes stay in that browser profile. Use **Settings → Backup** before moving the file or clearing browser data. Choose **Updates** to check for a new copy. The portable file works for one browser. Shared sign-ins and automatic background sync need a server.

**Invited to a hosted board?** Open your private link, accept the invitation and save your access key. Use the key to sign in on later visits.

**Deciding where to run it?** Both the portable HTML board and self-hosting are free forever for any number of listings. You get the repair tools, team access and integrations, and you manage updates and backups. **Managed hosting is coming soon** and will be priced by the number of listings — your team can check repairs while your computer is off, with automatic updates and encrypted backups. Both options use your own provider accounts.

This public repository contains the **free, MIT-licensed portable edition** (`Rental-Issues-Board.html` and reproducible build source). Managed hosting (coming soon, priced by number of listings) and private server code are maintained separately.


For a first visit, download the **Starter ZIP** from [Releases](https://github.com/thompsonbd1/rental-issues-board-public/releases). Unzip it in a permanent folder and open **Start Here.html** in desktop Chrome. Choose who handles repairs, review the rules and select **Apply setup**. Use **Return to my board** on later visits.

You can also open **Rental-Issues-Board.html** on its own for a quick trial. The portable board saves your work in that browser. Download a backup before moving or replacing the file. For background guest checks, shared accounts, AI assistance and reviewed sending, unzip the Mac release and open **Start Here.html**. Release files are separate from the source code.

Select **Add a home** to start without an account. Choose **Explore sample** to practice with fictional data. If someone invited you to a team, open the link they sent and paste your team access key. Choose **Add your first issue** or **Capture issue**, enter a short title and describe the problem. Open the issue to assign it, schedule a check or draft an update.

[Choose your models](docs/models.md) in **Settings → Your AI**. On a personal installation you can sign in with ChatGPT and approve plan usage. You can also connect an API key for OpenAI, Claude, Gemini or Grok, run Ollama locally or use a compatible chat server. Use one default or choose separate models for daily priorities, new issues, guest reports, summaries, next steps and drafts for guests, owners and vendors.

If someone gave you a setup file, select **Use a setup file** to review the proposed rules. You can also [build an offline starter kit](starter/README.md) for hosts who want to choose a solo, co-host or team setup. The kit runs offline without signup or payment.

## Help keep the project going

The board is available under the [MIT license](LICENSE). Use it, adapt it or share a fix. [Contribute a test, translation or integration](CONTRIBUTING.md) without sharing real guest data. There is no required subscription. External services you choose can have their own fees.

## Make it yours

Open **Settings → Workflow** to choose a solo or team preset, edit your brand and columns, and set who handles each type of issue. You can run the board without an AI assistant. [Configure routing, follow-ups and your own messaging tools](docs/workflows.md).

[Set up named accounts and optional message delivery](docs/team.md). Give operators, viewers and admins their own access keys. Copy drafts into your usual app or configure Hospitable, Quo SMS, Twilio SMS, WhatsApp Cloud, Resend email or a webhook. Every send requires review. See [channel setup and verification limits](docs/team.md#connect-a-message-provider).

## What it does

- **Board.** Open issues sit in three columns: Needs action, In progress and Waiting. Click a card to open it in place. You see the guest's words, the latest update, the stay with a link to the booking in Hospitable, and buttons to change its status, add a note or resolve it. **Open** shows the full history. Drag a card to move it, or use its grip on a phone. Search or filter by home, owner and category.
- **From guests.** When a guest message, review or Hospitable alert mentions a problem, such as no hot water or a door code that doesn't work, it appears under **From guests**. Nothing goes on the board until you choose **Add to board**. Choose **Not an issue** to dismiss it. Your AI learns from both choices. Scheduled messages don’t count as replies. A message from a connected service can still need follow-up. Open the booking and check the conversation before replying. If the guest reports the same problem after you added or dismissed it, the new report appears for review. Your earlier decision stays on record.
- **Capture issue.** Click the button at the top of any page. Pick the stay it belongs to, and the board suggests a category based on how you categorized the same issue before.
- **Your AI.** Connect Claude Desktop, Claude Code, Grok Build or Codex from **Settings → Your AI**. Your AI can report issues, read and work the board, review guest signals and mark an issue as looking resolved. It can't close an issue. You confirm the fix or keep the issue open.
- **Health.** **Settings → Health** shows when the board last checked Hospitable, whether each step worked, and what to do when one didn't. **Copy for my AI** copies a report you can paste into any AI chat to get help. The report leaves out your token, guest names and guest messages.
- **Learning.** Category corrections, issues reopened after your AI flagged them, confirmed fixes, dismissed guest signals and next-time advice all show under **AI learning**. Your AI reads them before it reports.

## Install

Use [Node.js 24 or later](https://nodejs.org/en/download). The Mac installer runs the app at login. For a manual start, run `npm start` in the project folder and open http://127.0.0.1:48936. Keep that terminal open. Windows and Linux have not been verified.

1. Unzip the release and open **Start Here.html**. You can try the portable board first, without installing anything.
2. Double-click `install.command`. If macOS asks whether to open it, choose **Open**.
3. The board opens in your browser at http://127.0.0.1:48936. Bookmark it.

The installer sets the board to start when you log in and to restart if it stops. To stop it for good, double-click `uninstall.command`. Your data is kept.

To try the board without installing it, double-click `launch.command`. It runs only while its Terminal window is open.

## Keep it running

The board checks Hospitable every 15 minutes, but only while it is running. **Settings → Keep it running** shows whether the board is installed.

1. **Install it.** Use `install.command`, so the board runs after a restart without anyone opening it.
2. **Keep the computer on.** Checks happen only while the computer is awake. A desktop Mac that stays on works best. A laptop catches up a few minutes after you open the lid.
3. **Keep your Hospitable token working.** If Hospitable stops accepting it, Health turns red. Create a new token in Hospitable and paste it under **Settings → Hospitable**.
4. **Keep a copy elsewhere.** The board saves a backup of your issues every day and keeps the newest 30. Download one now and then to a drive or cloud folder with **Backup & restore**.
5. **Update it.** Unzip the new release and double-click `install.command` again. The installer copies the app to Application Support. Once it opens, you can move the download. Your homes and issues stay in place.

## Get new features

Choose **Settings → Updates → Check for updates**. To get reminders, select **Check weekly**. This browser checks for the latest stable release when the board is open and visible. Checks send no workspace data or credentials. Install when you’re ready. See [CHANGELOG.md](CHANGELOG.md) for what changed in each release.

- **Mac app**. Download the ZIP, unzip it and run `install.command` on the computer running the board. The installer saves homes and issues under `upgrade-backups/` in your data folder. The new version keeps settings in place. Refresh any open tabs. If startup fails, the installer restores the prior app.
- **Portable board**. Choose **Download backup** on the Updates page. Under **Check your download**, choose the saved file. Wait for **Backup checked** before opening the new HTML file. If the board is empty, choose **Restore a backup**, check the preview and confirm. Keep the original until you’ve checked your homes and issues.

## What it reads from Hospitable

Connect under **Settings → Hospitable** with a personal access token. To create one, open Hospitable, then **Apps → API access → Add new**. Sync is read-only. To send reservation messages, set up a separate channel in **Settings → Messaging**. The board cannot change a reservation or post a review response.

| What | How much |
| --- | --- |
| Homes | Name, photo, listing photos and time zone, for the homes you link |
| Reservations | From 30 days ago to 60 days ahead: dates, guest first name and last initial, booking code, platform and any Hospitable alert |
| Guest messages | For stays within 14 days of today, guest messages sent from a week before check-in. The board keeps the time and source category of the latest non-scheduled host message for each linked stay. It excludes the host’s text. |
| Reviews | The newest 10 per home. Only reviews from the last 60 days can raise a signal. A rating of 3 or lower always does. |

The app stores the guest inbox in `local.sqlite` on the computer running the board. A downloaded JSON backup excludes the inbox. It can still include booking links, dates, codes, private notes, drafts and delivery receipts. Protect that file. Hosted recovery snapshots include both databases and saved provider credentials.

## Editions

**App (recommended).** Installed as above, or run `npm run build` and then `node server.mts`. Records are saved in `~/Library/Application Support/Rental Issues Board/`. To use a different folder, set `RENTAL_ISSUES_DIR` to its absolute path before installing. Updates reuse the installed folder. After uninstalling, set the variable again before reinstalling a custom board.

| File | What it holds |
| --- | --- |
| `workspace.sqlite` | Homes, issues and their history |
| `local.sqlite` | Reservations, guest signals, sync history, AI connections and delivery attempts. Excluded from JSON exports. |
| `team.json`, `delivery.json` | Optional access key hashes, provider credentials and routes. Protect these files. |
| `model.json`, `chatgpt.json` | Optional model keys, assignments and personal sign-in credentials. Keep these private and out of shared folders. |
| `hospitable-token` | Your Hospitable token, readable only by your Mac user |
| `backups/` | A daily JSON copy of your homes and issues, newest 30 kept |
| `logs/app.log` | What the installed app printed while running |

**Portable.** Open `Issues Board.html` in desktop Chrome. Records stay in that browser profile. The portable edition can import homes from Hospitable, but it can't read guest messages or connect to your AI.

To move between the two editions, use **Backup & restore**.

## AI tools

`mcp.mjs` is a stdio MCP server with no dependencies. **Settings → Your AI** shows the exact setup for Claude Desktop, Claude Code, Grok Build and Codex on this computer, and when each one last used the board.

| Tool | What it does |
| --- | --- |
| `list_homes` | Lists homes, with their time zones and open counts |
| `list_issues` | Lists issues by home, column (`needs_action`, `in_progress`, `waiting`, `looks_resolved`, `resolved`) or text |
| `report_issue` | Adds an issue, or reopens one with the same title, and returns earlier history and learnings |
| `update_issue` | Moves an issue between columns, sets its owner, category or stay, or adds a note |
| `mark_looks_resolved` | Flags an issue for you to confirm or reopen |
| `get_learnings` | Returns corrections, fixes, next-time advice, category hints and dismissed guest signals |
| `list_guest_signals` | Lists guest messages, reviews and alerts that mention a problem |
| `add_guest_signal` | Puts a guest signal on the board as an issue, linked to its stay |
| `dismiss_guest_signal` | Marks a guest signal as not an issue, with a reason |
| `list_stays` | Lists current and upcoming stays, with links to their bookings |
| `get_health` | Returns the same health report as **Copy for my AI** |

Every AI write is recorded with the name of the AI that made it, so the timeline shows whether Codex, Claude or you made each change.

## Your records

- Backups are plain JSON. Keep them private.
- In the app edition, the Hospitable token is stored in its own file and is never sent to the browser. The portable file uses the token for one import and does not save it. If you connected an older file, open that original file and disconnect Hospitable under Settings. A new file can’t clear another file’s storage. The board leaves it out of downloaded JSON backups. Hosted recovery snapshots include the saved token.
- Leave door codes and credentials out of notes and imports.

## Import repair history

Import one home per file, as CSV or as a JSON array of objects with these keys. Extra columns, such as Cost, are kept on the timeline.

| Column | What to enter |
| --- | --- |
| property | Exact home name |
| id | Stable event ID, unique to that home, so duplicates are skipped |
| kind | `report` or `closed` |
| time | Timestamp with a UTC offset, such as `2026-05-10T10:12:00-05:00` |
| item | Issue title. Use the same title for related events. |
| note | Symptom, or evidence of the repair |
| coverage | `complete` if you checked the repair history, otherwise `unknown` |

Optional columns include `category` (an active category name), `owner` and `severity` for reports, and `outcome` for closures. Severity accepts `low`, `normal`, `high` or `critical`. Outcome accepts `resolved`, `unconfirmed` or `dismissed`.

## Development

```
npm run gauntlet # unit tests, both Chrome editions and optional reference check
npm run build    # writes Issues Board.html
npm test         # unit tests, including the AI connector and guest sync
npm run smoke    # Chrome walkthroughs and named-action coverage (run npm ci first)
```

The app reads `RENTAL_ISSUES_HOSPITABLE_API`, `RENTAL_ISSUES_SYNC_MINUTES` and `RENTAL_ISSUES_TICK_MS` for testing.


To compare against a reference checkout, use local Git settings `board.reference` (absolute path), `board.reviewed` (full reviewed commit) and `board.paths` (JSON array of repository-relative path patterns). Run `npm run gauntlet`. If the reference changed, compare the affected tasks, add a failing scenario, implement the improvement and rerun the checks. Advance the reviewed commit only after evaluating the changes. This check never copies or publishes upstream data.


On macOS, the browser tests also create a temporary login item under a unique name, test installation and recovery with fictional data, and stop that item. The browser checks count distinct named actions across scenarios. They also exercise keyboard input, downloads, forms, drag and drop, team roles and mocked provider responses. They do not verify live guest delivery. To test a local chat model against a fictional issue, run `npm run build` and then `BOARD_TEST_OLLAMA="your-installed-model" node --test --test-name-pattern="new host adds" novice-smoke.mjs`. Use an installed chat model that can write an English update.

## Check a real AI provider

Run `npm run test:live-models -- PROVIDER MODEL_ID` from the source folder. You can add a second ID from that provider to check separate assignments. For example, `npm run test:live-models -- ollama my-chat-model` checks an installed model. Replace the example ID with one you have.

The check uses a temporary board and a fictional oven repair. It tests the connection, reloads the saved settings and asks for a summary and guest draft. It reports the requested model and any model ID the service returns. No message is sent. A successful run checks routing and basic relevance. Review actual suggestions for accuracy.

For hosted checks, supply the API key through your environment. Keep keys out of commands and source files. Providers may charge for requests. The regular test suite skips these checks.

| Provider argument | Credential or server |
| --- | --- |
| `openai` | `OPENAI_API_KEY` |
| `anthropic` | `ANTHROPIC_API_KEY` |
| `gemini` | `GEMINI_API_KEY` |
| `xai` | `XAI_API_KEY` |
| `ollama` | Local Ollama |
| `compatible` | Local Ollama’s OpenAI-compatible endpoint |

## Build and verify a release

With Node.js 24 or later, `tar`, and `zip` installed, run `npm run package -- ../board-release`. Choose a new directory. The release bundle contains:

- `Rental-Issues-Board.html` — standalone portable HTML board (zero dependencies)
- `Rental-Issues-Board-<version>.zip` — unsigned Mac app installer and runtime files
- `Rental-Issues-Board-Starter-<version>.zip` — offline starter kit with solo, co-host, and team presets
- `portable-source-<version>.tar.gz` — clean MIT source archive containing only portable build inputs (no git history, private server code, or credentials)
- `version.json` — machine-readable version, license, release date, and artifact list
- `SHA256SUMS` — SHA-256 checksums for all four downloadable artifacts

Verify downloads before opening them:

```sh
shasum -a 256 -c SHA256SUMS
```

On Linux, use `sha256sum -c SHA256SUMS`. You can reproduce the portable HTML file byte-for-byte from `portable-source-<version>.tar.gz` by extracting it and running `node build.cjs`.

### Versioning & safe upgrades

This project uses [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`). See [CHANGELOG.md](CHANGELOG.md) for release notes and [SECURITY.md](SECURITY.md) for vulnerability reporting and data handling reminders.

For each release, bump `version` in `package.json`, update `CHANGELOG.md`, run `npm test` (and `npm run gauntlet` when Chrome is available), package the files, and publish them together under a matching stable tag such as `v0.15.1`. To test an upgrade from an earlier release, set `BOARD_PREVIOUS_RELEASE` to a trusted folder containing the earlier ZIP, HTML and `SHA256SUMS` before running the gauntlet. Fork maintainers can change `releaseRepository` in `package.json` to their own GitHub owner and repository or set it to an empty string to disable online checks, then rebuild. Update the source download links in this guide and **Start Here.html** for your own project.

## License

Rental Issues Board is free and open-source software licensed under the **[MIT License](LICENSE)**.

- **You can:** use, copy, modify, merge, publish, distribute, sublicense, and sell copies of this software (including for commercial property management portfolios).
- **Condition:** include the original copyright notice and [LICENSE](LICENSE) text in copies or substantial portions of the software.
- **No warranty:** provided "as is", without warranty of any kind — keep verified backups of your repair records.

Copyright © 2026 Rental Issues Board contributors.
