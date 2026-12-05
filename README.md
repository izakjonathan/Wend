# Wordweave 8×8

An independent Next.js recreation of the 8×8 unlimited mode described in the [Wend rules](https://www.playwendgame.com/how-to-play). Original code, interface and puzzles. Not affiliated with Wend, PlayWendGame or LinkedIn.

Trace horizontally or vertically adjacent letters to find every hidden word. Dark tiles are blocked; every letter belongs to exactly one path. Use touch, mouse or keyboard. Each new game comes from a 32-bit seed. The generator partitions a randomized grid walk, fills it from a curated English word bank, and verifies that the board has only one exact cover with the shown word lengths **within that bank**. Share a seeded link to challenge someone to the same grid.

Uses Next.js App Router with a prerendered shell, file-based app icons, a web app manifest, and a React client component for local play. There are no external UI libraries, game services, or backend. The optional server-only `WORDWEAVE_WEBFONT_KEY` renders the site-licensed Agilera webfont during the production build; development and previews work with Geist when it is absent. The unencrypted webfont is not distributed in the public source repository. Add to Home Screen is supported on compatible devices; an internet connection is required to load the game. This device's active puzzle, placed words, hints and best no-hint time are stored locally. The clock starts on the first solved word. Daily puzzles, accounts and an online leaderboard are outside the 8×8 unlimited scope.

## Development

Requires Node.js 24.

```sh
npm ci
npm test
npm run dev
npm run build
```

Open `/unlimited/8x8`. The root redirects there. For Vercel, import the repository with the Next.js preset and Node.js 24; no additional configuration.

Open **Settings → UI Studio** to adjust the site, grid, clue and found-word colors. The palette applies live and is saved in this browser without changing puzzle progress or other players’ settings.

### Site-wide colors

In Settings → UI Studio, edits are a preview until **Publish site colors**. Closing without publishing restores the live palette. If a browser has colors from the old UI Studio, **Import this device’s old colors** copies them into a draft without publishing. This does not read or change puzzle progress.

Production needs a dedicated private Vercel Blob store linked to this project (`BLOB_READ_WRITE_TOKEN`) and `WORDWEAVE_PUBLISH_HASH`, the lowercase SHA-256 digest of a strong randomly generated publishing code. Store the code in a password manager and keep both configuration values out of the repo. Only deploy the publishing hash to the intended environment. A project with no configured store stays on defaults and does not accept publishes.

The published palette is stored as one validated JSON document, rendered on the server for new visitors, and refreshed when a browser returns to the page, without background polling. Concurrent publishes from stale drafts are rejected. For local testing, use `WORDWEAVE_LOCAL_THEME_FILE` with an absolute throwaway path and a development-only publishing hash; that file override is disabled on Vercel.

New puzzles use familiar words. Three-letter words appear on some boards,
and each answer on a board has a different length. All open tiles still belong to one answer.
Shared links carry a board version; unversioned links always use the original
generator. Progress stays in this browser and is saved separately per version
and puzzle, so opening someone else's board does not replace the board in play.
