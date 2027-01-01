# TEAM REXO

Website of **TEAM REXO**, a Free Fire guild from Idukki, Kerala. Founded by Rx Flash.

**Live site:** https://team-rexo.vercel.app/

## On the site

- About the guild, its rules and joining requirements
- Leaders, officers and players
- Redeem code giveaways
- Online application form with consent and Terms & Privacy
- Festival themes, managed from a private admin dashboard

The main site content is in Malayalam.

## Project layout

| File | Purpose |
|---|---|
| `server.js` | Node server: pages, API, SEO files |
| `index.html` | Public website |
| `about.html`, `founder.html` | About and founder pages |
| `giveaway.html`, `giveaway.js` | Giveaways, news, name maker |
| `admin.html` | Admin dashboard (marked noindex) |
| `themes.js` | Festival themes and effects |
| `config.js` | Default site content |
| `vercel.json` | Vercel build and routing |

## Running and deployment

Requires Node.js 18 or later. There are no npm dependencies.

```bash
npm start
```

The server needs these environment variables. Set them in your hosting provider and never commit their values:

- `FF_API_KEY` (optional, Games Kinbo key for in-game name lookup)
- `ADMIN_USER`
- `ADMIN_PASS` (at least 10 characters)
- `ADMIN_TOTP` (optional, turns on two-factor login)
- `SERVICE_ACCOUNT` (Firebase service account for Firestore; required on Vercel and Render)

## Credits

Designed and developed by [Rexo International](https://rexointernational.dpdns.org).

TEAM REXO is a player guild and is not affiliated with Garena.

## Pages
- `/giveaway` — banner, redeem code giveaways
- `/names` — name maker, names list (reserve, copy)
- `/tournaments` — admin panel > Zone > type "Tournament"
- Home page updates: admin panel > Zone > Update / Upcoming (photo optional)

## Tournament registration
- Admin panel > Cup tab: tournament ഉണ്ടാക്കാം / edit ചെയ്യാം; registrations കാണാം, CSV
- `/register?t=<id>` form, `/registration` status + invoice (`invoice.docx` template)
- Fee ഉള്ളതിന് `FAMGATEWAY_API_KEY` env var വേണം (repo-യിൽ ഇടരുത്). Payment server-side verify ചെയ്യും
- Fee ഉള്ള tournament-ൽ prize അനുവദിക്കില്ല (Online Gaming Act 2025)
