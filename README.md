# CodeArena

Phase 1 of CodeArena by ZAVELO Technologies. The public site, solo arena and five games run locally with no service credentials.

## Run locally

Requires Node.js 22.13+ and pnpm. The community and admin features use Node’s built-in SQLite module.

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. Run `pnpm typecheck` for TypeScript validation or `pnpm build` and `pnpm start` for the production build. Set `SITE_URL` to the deployed site's absolute origin to populate the sitemap.

## Play

- Code Racer has three snippets per language in Python, JavaScript, C, C++ and Java. Type the source exactly, including indentation and newlines.
- Bug Hunter has 186 debugging questions, two attempts per question, and repair explanations.
- Sorting Master walks through five algorithms across three difficulty levels. Use the highlighted pair and the step instruction to choose whether to swap or keep the order.
- Output Predictor has 186 timed Python and JavaScript code-tracing questions.
- Code Builder has three programs to assemble through drag and drop or accessible move buttons.

Bug Hunter and Output Predictor offer a two-question quick round, 10-question practice with 15 minutes, 30 questions with one hour, and 60 questions with two hours. The longer formats save one round per game in this browser. Pausing and reading explanations stop the timer. A longer round clears when at least half of its questions are solved.

XP is awarded on the first successful completion of a game difficulty. Scores, activity, preferences and level clears persist in the current browser. Local profiles are personalization only. Use a synthetic email for the demo. There is no password collection or network account creation.

## Admin portal and community

Run the server on loopback for local use. In PowerShell:

```powershell
$env:CODEARENA_LOCAL_SETUP='1'
pnpm build
pnpm start --hostname 127.0.0.1 --port 3001
```

Open http://127.0.0.1:3001/admin and choose the first admin password. After the account is created, the setup form is disabled. The Arena Settings page also links to the portal. SQLite persists content, accounts, friendships, and ranking entries in `.data/platform.sqlite`. Point `CODEARENA_DATA_DIR` at a persistent writable directory if the process runs from a temporary filesystem. Use SQLite’s backup tools or stop the server before copying the database files.

For Vercel, follow [the deployment guide](VERCEL.md). The hosted app uses Turso for durable data and the local app continues to use SQLite.

- **Questions.** Publish or save drafts by sector and difficulty in Bug Hunter or Output Predictor. Published questions appear in mission setup and can be played on their own or with the built-in bank.
- **Daily challenges.** Schedule a named challenge for a calendar date and attach one of the available games.
- **Placement Zone and achievements.** Create, edit and publish modules and rule-based badges. Badge rules are evaluated against the existing local records.
- **Leaderboard.** Publish verified results for registered handles. Players can opt in from Friends. Shared rankings and the Friends filter use these results. Solo records stay local.
- **Friends.** Create a community account in each browser session. Send requests by handle, then accept or decline them in the recipient’s session. Separate tabs using the same browser profile normally share a community session. Use separate browser profiles or devices connected to the same server when testing two accounts.

## Backend handoff

In Phase 2, create a Supabase project and supply its URL and publishable key in environment variables. Replace the local profile forms with Supabase Auth and secure session handling, enable verified email and optionally configure Google OAuth with deployment-specific redirects. Replace the local progress adapter with authenticated server endpoints backed by Postgres. Make score verification and XP grants transactional on the server, and use row-level security to prevent direct client writes to rewards, ranks and entitlements. The browser demo records are user-editable and should never count as validated competitive results. Real-time matches, automated verified leaderboard scoring, the remaining seven games, and payments are planned in later phases.

## Source layout

`app/` owns the Next.js routes, layout and theme. `components/` provides the shared interface, arena and game shell. `lib/catalog.ts` describes the library and learning paths, `lib/missions.ts` defines original missions and sorting steps, and `lib/progress.ts` implements local progression. Artwork is served locally from `public/art/`.




