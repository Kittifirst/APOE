# Changelog

## 2026-12-25 · Claude

- The four games can ask "who is playing?" before a round, with the faces seen at this place. The nearest face is already chosen; tap to change or pick several, or skip. With no tap the game starts by itself and that play counts as a guess.
- It works only when a place is picked in the face check bar and the face app has the question switched on for that place. Otherwise, or when the face app does not answer, games start as before. MICE Hub / the faces watcher must list this game address in `presentCorsOrigins`.

## 2026-12-24 · Claude

- The face check bar can pick the place this game stands at (set up in the face app). Only people seen at that place count, and a photobooth at the same spot can pick the same place. "ทุกกล้อง" works as before. Needs a face app and MICE Hub that know places.
- The face check can show an unregistered player by codename (needs MICE and face tracking switched on). A registered name still comes first, and nobody is blocked from playing.

## 2026-12-23 · Claude

- Face check now works inside all four games. The controls sit under each game title instead of floating over other buttons on phones.
- The quiz name field fills from the recognised face when "บันทึกลง Sheet" is on.

## 2026-12-04 · Codex

- Allow shop admins to preview a theme when the deployed Google Apps Script is older than the theme API. Show why shop-wide sync is unavailable.
- Publish Christmas from the website configuration when the deployed Apps Script lacks the shop theme record. A deployed shop theme still takes priority.
- Open navigation and the configured theme while shop data loads. Batch changed game data into one refresh and keep game starts guarded during the first load.
- Start new shop visits on the welcome page, remember the confirmed theme, and spin while the server confirms the prize.
- Animate the wheel while its initial stock loads and clear the loading state when the shop answers or times out.
- Keep the initial page hidden before its CSS arrives, until the selected theme has been applied.
