# Deploy CodeArena to Vercel

This folder is the Next.js project root. Deploy the source, lockfile, and public assets from this folder. The local SQLite database, backups, and secrets belong outside the repository.

## Connect storage

1. Create a Turso database that supports the libSQL client.
2. Copy its database URL and create a database authentication token with write access.
3. Generate a secret for first-time admin setup, for example with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Store the resulting value privately.

## Configure Vercel

Import the repository in Vercel, choose **Next.js**, and set **Root Directory** to the folder containing `package.json` and `vercel.json`. If you commit this folder as its own repository, keep the root at `./`. Keep the default install and build settings. Use Node.js 22 or 24.

| Environment variable | Value |
| --- | --- |
| `TURSO_DATABASE_URL` | Turso database URL |
| `TURSO_AUTH_TOKEN` | Database write token |
| `CODEARENA_SETUP_KEY` | Private first-time admin setup key |
| `SITE_URL` | Optional public site origin for the sitemap |
| `CODEARENA_ORIGIN` | Optional browser origin restriction. Use the exact HTTPS origin for that environment. Leave unset to accept the deployment's own host. |

Use a separate database and setup key for Preview if you enable the backend there. Enter configuration in **Project Settings → Environment Variables** and redeploy after changes. Keep `CODEARENA_LOCAL_SETUP` and `CODEARENA_DATA_DIR` unset in Vercel.

Deploy, open `/admin`, enter the setup key, and choose an admin password. Tables and default content are created on the first API request. Remove the setup key from Vercel and redeploy once the admin account has been created. Verify a published question and a friend request using separate browser profiles.

The hosted database starts fresh. Existing local SQLite data stays on this computer. Solo progress is browser-local and tied to the site origin.

- [Vercel Functions runtime and filesystem](https://vercel.com/docs/functions/runtimes)
- [Turso TypeScript and libSQL reference](https://docs.turso.tech/sdk/ts/reference)

