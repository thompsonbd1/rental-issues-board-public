# Help improve Rental Issues Board

## Try a repair

Use the Starter ZIP in a separate Chrome profile with sample homes. Try opening a repair, changing the owner, checking back and confirming it was fixed. If you get stuck, tell us which button you expected to find. Include your browser, operating system, board version, steps and what happened.

Use fictional examples in issues and pull requests. Leave out guest names, addresses, booking links, message text, screenshots of real boards, backups and access keys. For a sensitive security report, use the repository’s private reporting option if available. Keep details out of public issues.

## Contribute a change

Start with a small change that works for more than one host. For a new provider, explain what users connect, what data leaves their computer and how the board distinguishes an accepted request from a confirmed delivery. Use a local test server and fictional credentials. Keep setup optional.

Run these commands in a clean checkout with Node.js 24 or later and desktop Chrome. Use a Mac with the zip and unzip commands to test the installer.

```sh
npm ci
npm run gauntlet
```

Mention the scenarios you checked and any you couldn’t run. Include a regression test for a bug fix. For interface changes, verify a narrow phone layout and a desktop layout with fictional data.

## Fund shared work

An organization can propose funding a specific improvement, such as a provider adapter, accessibility testing or release maintenance. Open an issue describing who needs the change, what a working result would look like and how it can be tested without real records. Leave contract and payment details out of public discussions.

Proposed improvements should remain available to everyone under the project license. A proposal does not reserve a place on the roadmap or guarantee acceptance. Keep promotional links and tracking out of the board.
