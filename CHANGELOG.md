# Changelog

## 2026-12-04 · Codex

- Allow shop admins to preview a theme when the deployed Google Apps Script is older than the theme API. Show why shop-wide sync is unavailable.
- Publish Christmas from the website configuration when the deployed Apps Script lacks the shop theme record. A deployed shop theme still takes priority.
- Open navigation and the configured theme while shop data loads. Batch changed game data into one refresh and keep game starts guarded during the first load.
- Start new shop visits on the welcome page, remember the confirmed theme, and spin while the server confirms the prize.
- Animate the wheel while its initial stock loads and clear the loading state when the shop answers or times out.
- Keep the initial page hidden before its CSS arrives, until the selected theme has been applied.
