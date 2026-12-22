# HeavenlyMatch — Claude Working Guide

## Project Overview
HeavenlyMatch is a premium matrimonial platform built with Laravel 11, Inertia.js, React, TypeScript, Tailwind CSS, Vite, and MySQL.

## Main Goals
- Production-ready matrimonial platform for Bangladesh users.
- Clean biodata completion flow.
- Strong admin approval and moderation system.
- Mobile-first profile browsing UI.
- Bangla/English multilingual support.
- Safe shared-hosting deployment with cPanel Git deploy.

## Environment
- PHP 8.2+
- Laravel 11
- MySQL
- Node.js + npm
- Vite
- Windows local development preferred
- No Docker/WSL required unless explicitly asked

## Common Commands

### Local setup
```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
php artisan migrate
npm run dev
php artisan serve
```

## START HERE (handoff for any new Claude session/account)
Before doing any work, **read `docs/PROJECT_HISTORY.md`** (history of all sessions, architecture map, rules, decisions, open items), then run:
```bash
git fetch origin && git log --oneline origin/master | head -30   # what shipped recently
```
Rules that always apply:
- **Never duplicate**: grep the code and `docs/PROJECT_HISTORY.md` for the feature first; extend existing components (`ProfileFilterBar`, `MobileProfileCard`, `CouponService`, `Wizard.tsx`, …) instead of creating parallel ones.
- Owner writes Bangla/Banglish; reply in Bangla. Requests come as phone screenshots — check at 390px width.
- Work on the dev branch only. Ship to `master` **only** when the owner writes exactly "Merge and push same" (that also authorises the PR). Ship routine and conflict fixes are in `docs/PROJECT_HISTORY.md` §2.
- Verify before reporting: `npx tsc --noEmit`, `npm run build`, `php -l` on changed PHP; say honestly what was not verified.
- Add every new text to **both** `lang/bn` and `lang/en`.
- `public/build` is tracked: rebuild (`rm -rf public/build && npm run build`) when it conflicts.
- Production deploys on push to `master` and runs `migrate --force` automatically (https://heavenlymatch.net, Docker + Cloudflare Tunnel).
- Keep the owner's email/personal data out of external requests; no model names in repo files.
- After finishing a feature, append one line to the timeline in `docs/PROJECT_HISTORY.md` so the history stays current.

