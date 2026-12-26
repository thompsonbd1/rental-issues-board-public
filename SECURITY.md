# Security Policy

## Reporting a vulnerability

If you discover a security issue in Rental Issues Board, please do **not** open a public GitHub issue with exploit details, real guest data, or credentials.

Use GitHub’s private security advisory reporting option when available on the repository, or contact the maintainer privately with:

- The affected edition (Portable HTML, Mac App, or Self-Hosted) and version (`package.json` / **Settings → Updates**).
- Minimal steps to reproduce using **fictional** homes and issues.
- What data or access could be impacted.

## Data handling reminders

- **Portable HTML edition**: Data stays in your desktop Chrome browser profile. Hospitable home import uses your personal token once and does not save it in browser storage or backups. If you used an older portable file connected to Hospitable, open that original file and choose **Settings → Hospitable → Disconnect**.
- **Backups**: Exported backups are plain JSON. Store them privately and never paste door codes, lock PINs, API keys, or real guest messages into issue notes or public bug reports.
- **Updates**: Manual update checks request only the latest stable version string and never send workspace records or credentials.
- **Read-only sync**: Hospitable integration is read-only and cannot modify reservations or post review responses. Any outbound messaging integration requires explicit review before sending.
