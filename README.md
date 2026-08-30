# Family NFL Poll

A private weekly NFL **confidence pool** for a family or friend group. Someone (the commissioner) loads the week from ESPN. Everyone picks a winner for each game and ranks those picks from **N (most sure) down to 1 (toss-up)**. A correct pick scores those points; a miss or tie scores 0. The weekly winner has the highest total. Season standings use total points and weekly wins.

This repo is meant to be cloned and run as **your** poll — your people, your database, your invite links.

## What you get

- Invite-only accounts (name + PIN, no email vendor)
- Pick sheet with unique 1–N confidence
- Per-game lock at kickoff (Thursday games do not freeze Sunday)
- Other people’s picks stay hidden until that game starts
- Automatic scoring from ESPN finals
- Division / conference badges, a short rivalry list, records, and neutral-site flags (London, Melbourne, etc.)

## Requirements

- **Node.js 20 or newer**
- npm (comes with Node)

## Setup

```bash
git clone <your-fork-or-this-repo>
cd Football_Poll
cp .env.example .env
```

Edit `.env`:

1. Set `DATABASE_URL` if you want the SQLite file somewhere other than `prisma/dev.db`.
2. Set `NEXTAUTH_SECRET` to a long random value (`openssl rand -base64 32`).
3. Leave `NEXTAUTH_URL` as `http://localhost:3000` for local work.

Then:

```bash
npm install
npx prisma db push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The **first visitor** creates the commissioner account. After that, `/setup` is closed.

If `prisma db push` and the running app seem to use different empty databases, point `DATABASE_URL` at an **absolute** path to `prisma/dev.db` and run `npx prisma db push` again.

## Running a season

1. Sign in as commissioner → **Admin**.
2. **Invite family** — enter a name, copy the link, send it yourself (text, email). They set a PIN **once**. Later they sign in with name + PIN.
3. **Sync week** from ESPN (year, week, regular / preseason / playoffs). Do this each week before you tell people the sheet is up.
4. Everyone fills **Picks**. **Submit** marks the sheet in; it does **not** lock the week. Each game locks at its own kickoff.
5. **Results** and **Standings** update as games go final. Use **Refresh scores** on Admin if a Sunday looks stale.

Invite links expire after 30 days and are single-use. Create a new invite if someone loses theirs before they claim it. After they have an account, they only need name + PIN.

## How scoring works

- Unique confidence 1…N for N games.
- Correct winner → that game’s confidence points. Wrong or tie → 0.
- Weekly rank is running total of **final** games. Season rank is total points; weekly wins go to whoever is first when every game that week is final (ties share the win).

## Security (read this before GitHub)

The **code** can be public. Your **family’s data** cannot.

Never commit:

- `.env` — session secret and database path
- `*.db` / `prisma/dev.db` — names, hashed PINs, invite tokens, picks

`.gitignore` already blocks those. Before the first push, run `git status` and confirm `.env` and any `.db` file are **not** staged.

Other practical rules:

- A PIN is 4–8 digits. Fine for a private family URL; not bank-grade. Don’t reuse a demo PIN like `1234` in production.
- The first account on an empty database is admin. Create that yourself before you share a public URL.
- Generate a **new** `NEXTAUTH_SECRET` for any hosted instance. Do not copy the local default.
- Invite URLs are capability links. Treat them like passwords; don’t paste them into a public README or issue.

## Hosting (Railway)

This app is a small Node server plus a SQLite file. Railway Hobby works if you attach a **volume**. Without a volume the database disappears on every deploy.

1. Push this repo to GitHub (private is fine).
2. In Railway: **New project → Deploy from GitHub** and pick this repo.
3. Add a **volume** mounted at `/data`.
4. Set variables (no trailing slash on the URL):

```
DATABASE_URL=file:/data/prod.db
NEXTAUTH_SECRET=<openssl rand -base64 32>
NEXTAUTH_URL=https://<your-service>.up.railway.app
```

After the first deploy, copy the public Railway URL into `NEXTAUTH_URL` if it is still a placeholder, then redeploy once so login cookies work.

5. Open that URL **yourself first**. The first account is the commissioner. Then invite family from Admin.

`railway.toml` already runs `scripts/start.sh`, which creates the SQLite file on the volume and starts Next.js.

**Offseason:** you can cancel Hobby, but download `/data/prod.db` first. Railway only keeps Hobby volumes about 60 days after cancel.

**Vercel / similar serverless hosts:** the filesystem is not durable. Use hosted Postgres (for example Neon) and change the Prisma datasource to `postgresql`. Shared **Bluehost** (PHP/WordPress “N sites”) will not run this Node app.

ESPN’s scoreboard is an unofficial public JSON feed. Cache lightly (this app already throttles sync) and keep the manual refresh button.

## Project map

| Path | Role |
| --- | --- |
| `app/` | Pages: picks, results, standings, admin, invite, login |
| `app/actions/` | Server actions (auth, picks, ESPN sync) |
| `lib/espn.ts` | Scoreboard fetch and week upsert |
| `lib/nfl.ts` | Kickoff lock, divisions, rivalries |
| `lib/scoring.ts` | Confidence math and standings |
| `prisma/schema.prisma` | SQLite schema |

## License

Use it for your own family’s poll. No warranty — ESPN’s feed can change, and this is a hobby project.
