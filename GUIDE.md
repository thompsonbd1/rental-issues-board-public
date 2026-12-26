# Rental Issues Board — Host Guide & Definitions

A plain-English walkthrough of how to use **Rental Issues Board** for your vacation rental properties, including what every column, issue category, priority, and closing status means.

> **New here?** You can also click **Guide** inside the board anytime — it works offline and updates automatically if you rename columns, categories, or waiting reasons.

---

## 5-minute start (your first property)

1. **Add your property.** Open the board and choose **Add a home** (or run a one-time read-only import from Hospitable). Each home keeps its own time zone, check-back timer, and repair history.
2. **Capture a real issue.** Click **Capture issue** when a guest, cleaner, or co-host flags something. Give it a short, reusable title like **Hot water** or **Entry keypad** so future repeats stay on one history.
3. **Pick a type, priority, and owner.** Choose the category that explains *why* it happened, set how urgent it is, and assign the person or team handling it (for example: Maintenance, Housekeeping, or you).
4. **Work it across the board.** Move cards from **Needs action** → **In progress** → **Waiting**. Set a **Follow up** time so overdue checks jump to the top of **Today**.
5. **Verify before closing.** Only pick **Resolved** once you actually know it's fixed. Add a quick note on how to prevent it next time — that note resurfaces automatically if it ever happens again.
6. **Save a backup.** On the portable HTML file, keep it in one permanent folder and occasionally choose **Backup & restore → Download backup**.

---

## Board columns (stages)

| Column | What it means | Property example |
| --- | --- | --- |
| **Needs action** | Just reported. Nobody has started working on it yet. | A guest reports a dripping bathroom sink. |
| **In progress** | Someone owns it and is actively handling it. | Your handyman is on the way to check the water heater. |
| **Waiting** | Paused until someone else moves. | Waiting on a replacement keypad part, vendor quote, or guest reply. |
| **Looks resolved** | Your AI or team thinks it's fixed, waiting for your confirmation. | Cleaner sent a photo; you verify before closing. |
| **All closed** | Finished history kept on your timeline. | Includes `Resolved`, `Closed, unconfirmed`, and `Not an issue`. |

---

## What type of issue is it? (Default categories)

Categories answer **why** the problem happened so you can stop repeat issues between turnovers — not just track tickets.

> **Quick rule of thumb:** Ask, *"Had we already told the guest?"*
> - **No** → **Communication** (add it to your pre-arrival message or guidebook).
> - **Yes** → **Guidebook overlooked** (make it easier to spot or shorten the instructions).

| Category | Definition | Property example | Next step |
| --- | --- | --- | --- |
| **Uncategorized** | Not sorted yet. Pick a category so the board and your AI can learn. | A guest texted "something smells weird" and you haven't checked yet. | Pick the real category once you know the cause. |
| **Communication** | We never told the guest ahead of time. Missing from the guidebook or our messages; the fix is on our side. | Guests couldn't find the Wi-Fi password because we never sent it before check-in. | Update your welcome message or pre-arrival flow. |
| **Guidebook overlooked** | We had already told the guest and they asked anyway. | Guest asked how to turn on the hot tub even though the steps were sent and posted. | Make the instruction easier to spot or simplify it. |
| **Preventable** | We or a vendor could have caught it before the stay: a cleaning miss, known defect, or overdue maintenance. | Dishwasher wasn't emptied, air filter was clogged, or a loose handle we already noticed. | Add it to your cleaner checklist or maintenance schedule. |
| **Unpreventable** | Outside our control with no warning: sudden equipment failure, weather, utility outage, or neighbors. | Storm knocked out power, AC compressor failed suddenly, or noisy neighbor. | Handle the guest quickly; note for warranty or owner updates. |
| **Guest caused** | The guest caused it through damage, misuse, or user error. Consider a damage claim. | Guest broke a wine rack, flushed something wrong, or forced the door keypad. | Document with photos and consider a damage claim. |
| **False alarm** | Nothing was actually wrong. | Guest thought the stove was broken, but it just needed the burner dial pushed in. | Close as *Not an issue* so it doesn't skew repair counts. |

### Starter preset categories

When you choose a **Solo**, **Co-host**, or **Team** preset from the Starter Kit (or **Settings → Workflow**), the board starts with three role-based categories and automatic check-back timers:

- **Maintenance** (default first check: 30 minutes)
- **Turnover** (default first check: 20 minutes)
- **Guest question** (default first check: 10 minutes)

You can rename, add, or remove categories anytime in **Settings → Workflow**.

---

## Priority levels

| Priority | Meaning | Property example |
| --- | --- | --- |
| **Critical** | Safety, habitability, or guest can't stay/get in. | Gas smell, locked out at midnight, no heat/AC in extreme weather. |
| **Urgent** (`high`) | Major stay impact. Handle right away. | No hot water, Wi-Fi down for a remote worker, leaking pipe. |
| **Normal** | Real problem, but the stay is fine for now. | Loose cabinet handle, slow sink drain, noisy patio chair. |
| **Low** | Small touch-up or future improvement. | Scuffed baseboard, spare lamp bulb, minor squeaky door. |

---

## Waiting reasons & closing outcomes

### Default waiting reasons
When a card moves to **Waiting**, pick what's holding it up so your next morning check knows who to nudge:
- **Vendor** — Waiting on a cleaner, handyman, plumber, or technician.
- **Guest** — Waiting on a reply, photo, or confirmation from the guest.
- **Parts** *(Starter presets)* — Waiting on a shipment or replacement part.

### Closing outcomes
- **Resolved** — The fix is verified (for example: you tested the lock or saw photo proof). Only verified fixes count on the **Resolved** tile.
- **Closed, unconfirmed** — Closed out without solid proof it was fixed (for example: guest checked out before anyone re-checked).
- **Not an issue** — Logged for visibility, but no repair was needed (for example: an early check-in question or false alarm).

---

## Recurring issues & linked cards

- **Same title = automatic reopen:** Reporting **Hot water** at the same home reopens the earlier card so past notes, dates, and fixes stay together.
- **Link related issues:** On the active board, use **Select issues → Review selection → Link issues** to mark cards as a **duplicate** (same incident), a **repeat** (happened again later or at another home), or **related** (may share a cause).
- **Hold for review:** Pauses AI changes on an issue and holds its drafts until a person checks it.

---

## Built for Hospitable hosts (read-only)

- **Portable HTML edition:** One-time read-only home import using your Hospitable personal access token. The token is used once and never saved in browser storage or backups.
- **Mac app & self-hosted server:** Checks reservations, guest messages, and reviews every 15 minutes. Possible problems appear under **From guests** — nothing lands on your board until you click **Add to board** or **Not an issue**.
- **Independent software:** Rental Issues Board is MIT-licensed open-source software, not affiliated with or endorsed by Hospitable.

---

## Optional AI & AI learning

You do not need AI to use the board. On the Mac app or self-hosted server, you can connect Claude Desktop, Claude Code, Codex, Grok Build, OpenAI, Gemini, or local Ollama.

Every category correction, dismissed guest signal, reopened fix, and "next time" advice appears under **AI learning**. Your AI reads those lessons before reporting. It can draft updates and flag **Looks resolved**, but it **never** closes an issue or sends a guest message without you.

---

## Safety reminders

- Leave door codes, Wi-Fi passwords, and API tokens out of notes and CSV imports.
- Practice safely anytime with **View sample** (fictional homes only).
- Save and check a JSON backup before moving your portable HTML file or clearing browser data.
