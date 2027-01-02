# HeavenlyMatch — Project History & Handoff

Written 2026-12-22 so a new Claude account/session can continue development **without redoing or duplicating** earlier work.
Source of truth for "what exists" is the code + `git log`; this file explains the *why*, the conventions and what is still open.

## 1. Sessions that worked on this project

Only **one** Claude Code (cloud) session touched this repository:

| Session | Dates | Repo / branch |
|---|---|---|
| "Matrimony website tech strategy" (`session_01VhR2E6uKs57ivy3TRVCZVd`, started from the Android app) | 2026-12-03 → 2026-12-22 (ongoing, ~175 PRs) | `shafikcmt/heavenlymatch`, dev branch `ccr-0dad49ae-b2n6ev` |

Notes:
- That session was compacted several times (long context). Earlier history is visible only through `git log` (PR titles below), not chat.
- The owner's account has many *unrelated* Claude sessions (ERP, MoslaMart, portfolio, etc.). Ignore them for this project.
- One related, separate repo: `shafikcmt/facebook-page-manager` (session "Facebook পেজ ম্যানেজার প্রজেক্ট অডিট", 2026-12-14) — a guide for connecting the **HeavenlyMatch Facebook page** there. Not part of this codebase.
- Before 2026-12-03 the code was written by the owner locally (Jun–Aug 2026 commits: admin biodata field control, design tokens, membership plans, payment gateway admin, PWA, etc.).

## 2. Working agreement with the owner

- Owner speaks **Bangla / Banglish**; reply in Bangla. Requests mostly arrive as phone screenshots + short Bangla text.
- Mobile-first: always check at ~390px width.
- Workflow per request: implement → verify (`npx tsc --noEmit`, `npm run build`, `php -l`, Playwright at phone size) → commit + push to the dev branch → report in Bangla, say honestly what was *not* verified.
- **Ship to `master` ONLY when the owner writes exactly "Merge and push same".** That phrase also authorises creating the PR. Never open PRs otherwise.
- Ship routine:
  1. `git fetch -q origin master && git merge origin/master --no-edit`.
  2. Conflicts recur in `public/build/*` (fix: `rm -rf public/build && npm run build`), and sometimes `resources/js/components/profile/ProfileFilterBar.tsx` and `lang/{bn,en}/dashboard.php` (master holds earlier *squashed* versions of the same work → `git checkout --ours <file>`, then check `git diff origin/master --stat -- <file>` and that nothing was lost).
  3. `npx tsc --noEmit`, `npm run build`, `php -l lang/*/*.php routes/*.php config/*.php app/Http/Controllers/*/*.php`.
  4. Commit merge, `git push -q origin <dev-branch>`.
  5. Create PR via `gh api repos/shafikcmt/heavenlymatch/pulls --input /tmp/body.json` (title, head, base `master`, body), then squash-merge `gh api -X PUT .../pulls/N/merge -f merge_method=squash`. If it says "Base branch was modified", wait a few seconds and retry.
- Only `gh api` (REST) works for GitHub; no `gh pr`.
- Commit messages end with the attribution lines the harness gives; never put model names in repo files.
- Never send the owner's email or personal data to outside services.

## 3. Production & infrastructure

- Live: **https://heavenlymatch.net** on a VPS with Docker + Cloudflare Tunnel.
- `.github/workflows/deploy.yml`: on push to `master`, a self-hosted runner backs up the DB, builds, runs `php artisan migrate --force`, `schema:check`, and demo seeding (`demo:seed --once`, `demo:photos`). So **migrations run automatically on deploy**.
- `public/build` is tracked in git → rebuild before shipping.
- Local dev env of Claude's sandbox: mysqld and `php artisan serve` die often; restart with `pgrep mysqld >/dev/null || (setsid nohup mysqld_safe >/dev/null 2>&1 &)` then `php artisan serve --host=127.0.0.1 --port=8000`. Playwright: `NODE_PATH=$(npm root -g) node x.js`, use `devices['Pixel 5']`, wrap runs in `timeout`.
- Demo logins (local/staging seed): `demo.groom@heavenlymatch.test` (HM900001) / `demo.bride@heavenlymatch.test` (HM900002), password `password123`; admin `admin@heavenlymatch.test` via `/admin/login`; Islamic demo members HM910001–HM910006.

## 4. Architecture quick map (check here BEFORE building anything)

- Laravel 11 + Inertia v2 + React 18/TS + Tailwind + MySQL. Pages `resources/js/pages/*`, shared components `resources/js/components/*`.
- i18n: `lang/{bn,en}/<ns>.php`; namespaces shared to Inertia via `HandleInertiaRequests::NAMESPACES`; use `t('ns','key')` from `useTranslation()`. Always add keys to **both** languages. Bangla digits via `toBnDigits`.
- Brand colour Deep Royal Blue `#02359E` (primary scale); `love` scale pink/magenta in `tailwind.config.js`.
- Services (`app/Services`): `BiodataFieldService`, `ContactState`, `CouponService`, `EmailOtpService`, `MatchingEngine`, `MembershipService`, `PhoneOtpService`, `PhotoPrivacyService`, `ProfileCompletionService`, `ReferralService`, `UserAccessService`.
- Settings: `SystemSetting` (cached key/value) — pricing, referral, branding/logo.
- Middleware: `CheckBiodataCompletion` (soft block when <30%), `TouchLastActive` (writes `biodatas.last_active_at` at most every 2 min).
- Modes: every member is **General** or **Islamic** (`platform_mode`); Islamic members only browse Islamic. Listings: `/search` (default), `/search/general`, `/search/islamic`, `/search/premium`, plus Matches (`MatchController`). `SearchController::listingQuery()` builds the filtered query; `count()` powers the live "N জন দেখুন" count.
- Money rules (`CouponService`): **Chat pass ৳100 per target** (sender buys; the receiver can read but must buy ৳100 to reply — `chatRequired`, banner `coupon_reply_msg`); **contact credit ৳200**; gifts bought in the compose box (`ComposeModal`, owned gifts show "জমা আছে N টি").
- Referral programme (PR #163): codes at Register, `/referral` page, commissions in `ReferralCommission`.
- Biodata wizard: `resources/js/pages/Biodata/Wizard.tsx` + `BiodataWizardController`; admin can control fields (`BiodataField*`). Display: `Profile/Show.tsx`, `Dashboard/Profile.tsx`, `LabeledNotes.tsx` (hobbies: শখ, পছন্দ-অপছন্দ, রুচিবোধ, স্বপ্ন — stored as "Key: answer" lines).
- Filter sheet: `components/profile/ProfileFilterBar.tsx` (full-screen on mobile; list-style rows; pickers open **in place inside the sheet**; header badge shows Islamic/General/All).
- Cards: `components/mobile/MobileProfileCard.tsx` (compact), `ProfileCard.tsx`, `ProfileCard3D.tsx`.
- `resources/views/app.blade.php` has `translate="no"` + notranslate meta (Chrome auto-translate was breaking the UI).

## 5. Timeline (from `git log`, PR numbers in parentheses)

**Before the Claude session (Jun–Aug 2026, owner):** registration with email OTP + duplicate check; admin users overhaul; biodata review list; completion gating; admin Biodata Field Control; conditional education; address workflow; AI "Rewrite my text"; mode badges; home redesign; admin payment-gateway + membership plans CRUD; design tokens; legacy cleanup; PWA/device checker; mobile fixes.

**Dec 3–4:** account settings menu, single-page profile view, mobile drawer/hamburger removal, photo slider, signup/delete-account 500 fixes (#1–#18).

**Dec 5:** General/Islamic category tabs, "New" badge, multi-photo upload + slideshow, ID/keyword search tab, language switcher, favorites tab, message composer with gift emoji, branded error pages, profile page restyle (trust/safety cards, share icon, contact details gated by plan, contact history tabs) (#19–#54).

**Dec 6:** Play Store prep (PWA, Privacy/Terms, delete-account page, assetlinks), app-feel polish (haptics, splash, skeletons), education overhaul (multiple systems, GPA/point rules, popup selects above keyboard) (#55–#73).

**Dec 7:** siblings details cards, family step reorder, merged wizard steps, profile header progress bar, wizard submit/error feedback (#74–#95).

**Dec 8:** islamic demo seeder, profile type switch with review alert, profile banners (Islamic arch / General ribbon), contact step (profile manager vs guardian, preference self/guardian/both), contact packs/carry-over, dashboard fixes (#96–#112).

**Dec 9:** contact requests/approval, viewed contacts stay unlocked, partner location/complexion multi-select, hobbies as guided questions, courses & training, wizard scroll-to-error, photo-visibility must be chosen, many keyboard-safe pickers (#113–#136).

**Dec 10:** hobbies single block, education tweaks (GPA validation messages, course result, other education), father-profession details, occupation picker & AI suggestions, admin-managed logo, HeavenlyMatch logos site-wide, Analytics & SEO admin page, logo-palette retheme, slimmer profile header, Islamic banner restored (#137–#160).

**Dec 13:** profile education/occupation, daily match banner, interest reminders, chat/contact coupons (#161).

**Dec 18:** membership card + referral promo, remind button, referral programme, premium members list, new-member badges, app icons (#162–#163).

**Dec 20:** Premium tab, card actions redesign, "contacted" state, serial numbers, plan crown in menu, hobby/likes/dislikes boxes, courses reorder (#164–#165).

**Dec 21 (this stretch):**
- #166 sibling `children_count` is free text (Bangla keyboard); new "friend" option for profile-created-for (migration `2026_12_21_000001`).
- #167 hobbies: 4 form boxes, combined blue-labelled display.
- #168 chat-reply coupon notice, tappable gift cards with stock, first filter-sheet redesign.
- #169 live result count, multi-value filters (division, district, complexion, family type…), `with_photo`, `hide_contacted`, compose order (textarea → suggestions → gifts), last-active on shortlist.
- #170 `TouchLastActive` middleware, "N মিনিট/ঘণ্টা/দিন আগে" labels, list-style filter rows with "More" section.
- #171 pickers apply instantly, Bangla place names, last-active fallback (`last_active_at → last_login_at → updated_at`).
- #172 picker commits once on close; browser auto-translate disabled.
- #173 pickers open in place inside the sheet (no stacked overlay).
- #174 filter-sheet header badge (Islamic / General / All).
- #175 premium list: mode tag ("জেনারেল"/"ইসলামিক") sits next to the member ID, not over the photo.
- Flutter app (`mobile/`, UI only, data from Laravel API): website-style mobile layout; biodata wizard follows the website incl. education-system-aware levels/groups/boards/results (`assets/data/education.json` generated from `eduOptions.ts`/`education.ts`); profile view is one continuous scroll with scroll-spy section tabs. APK v1.0.3+4. Wizard steps 1–10 now match the website (gender/mode-conditional fields, siblings, courses, marital sub-sections, partner location, contact preference, declarations); v1.0.4+5.
- Mobile app API phase 1: `Api\V1\MobileController` (`GET /api/v1/browse/{all|general|islamic|premium}`, `GET /api/v1/profile/{id}`) reuses the website's SearchController/ProfileViewController props (same privacy rules) behind Sanctum; Flutter app now uses real login (token in secure storage), live home/search lists and live profile view. Not yet live: interests, shortlist, chat, payments, wizard save. APK v1.0.5+6 (talks to https://heavenlymatch.net/api; override with `--dart-define=API_BASE=`).
- Mobile API phase 2: `/api/v1/interests/{received|sent}`, `POST /interests`, `/interests/{id}/respond`, `DELETE /interests/{id}`, `/interests/remind`, `GET /shortlist`, `POST /shortlist/toggle` (reuse website controllers; responses whitelisted — website props include full Registration models, see §7). App: interests screen (Me → Interests), interest/shortlist buttons on profile, live shortlist tab. APK v1.0.6+7.
- Mobile API phase 3: `/api/v1/conversations` (list), `/conversations/{id}` (thread, marks read), `POST /conversations/{id}/messages` (402 + offer when a chat coupon is needed), `/conversations/{id}/poll/{afterId}`; app inbox + chat are live (5s polling; gifts/buying chat pass not yet in app). APK v1.0.7+8.
- Mobile API phase 4: `/api/v1/notifications` (list + unread_count), `POST /notifications/{id}/read`, `/notifications/read-all` (reuse NotificationController). App: live notifications screen with deep links, bell badge from real unread count, favorites screen now the real shortlist. APK v1.0.8+9.
- Mobile API phase 5: `POST /api/v1/profile/{id}/contact` (website ContactController::reveal — quota/credits/private-profile approval, 402 when plan needed), `GET /contacts/{mine|viewers}`, `GET /contact-requests`, `POST /contact-requests/{id}/respond`; notifications expose a safe `action_url`. App: contact sheet on profile, live contact history, contact-requests screen. Plan/coupon purchase still web-only. APK v1.0.9+10.
- Mobile API phase 6: `GET/POST /api/v1/biodata/wizard/{step}` (reuses BiodataWizardController::show/save — same validation, admin required-field overlay, approval workflow; `save_draft=1` = lenient), `POST /biodata/gender|mode`. App wizard loads and saves the member's real biodata (`mobile/lib/data/wizard_sync.dart` maps local ids/keys ⇄ server names/columns; round-trip test `test/wizard_sync_test.dart`). Step 7 is saved leniently because the website validates 7+8 together. Photo upload and per-field error highlighting not yet in app. APK v1.1.0+11.
- Mobile phase 7: profile view rebuilt to mirror the website (row set/order, option labels via bundled lang.json, ft/in height, separate addresses, education/sibling cards, course list) + photo upload API/screen (APK 1.1.2+13); Islamic/General profile header card with biodata title + share (copy link) (1.1.3+14); membership screen now live read-only (plan, credits, latest payment, plan list; purchase on website per Play policy) via GET /api/v1/membership (1.1.4+15); settings live: hide profile, block/ignore lists + remove, change password, delete account via /api/v1/settings* (1.2.0+16); search filter sheet now real (all website filters, GET /api/v1/browse-count live count), Play release signing via key.properties + PLAY_STORE.md, privacy/terms links (1.2.1+17); home membership card shows contacts used/remaining + real referral code; referral screen live via GET /api/v1/referral; /auth/me carries contact quota (1.2.2+18); wizard per-field error highlighting (server errors map → red field + message), native share sheet via share_plus for referral/profile (1.2.3+19); browse list now paginates (infinite scroll, page 12/24 per server) (1.2.4+20); website profile now translates stored codes (hsc, graduation…) and division/district names to Bangla; app profile line-height matched to web (1.2.5+21); app search box is now "search by category" like the website (ID/name search moved to a badge button) and the membership card redesigned (1.2.6+22); membership card simplified to a calm white style (1.2.7+23); app polish pass (calmer header/tabs/nav, card style), real card actions (interest, shortlist, favourite via /v1/favorites/toggle), who-viewed screen, status banners + real completion %, real name/ID in Me, inbox badge, help links; web who-viewed 500 fixed (viewed_at) (1.3.0+24); chat gift button sends owned gifts via /v1/compose/send, buying stays on the website (1.3.1+25); religion filter accepts several values and treats Hindu/Hinduism as one (SearchController).

**Dec 26:** API security: removed the unused legacy endpoints `GET /api/profile/{id}` (leaked WhatsApp/address/admin note without login), `GET|PUT /api/biodata/me` (bypassed the wizard and approval) and `POST /api/auth/register` (skipped OTP) — do not re-add, use `/api/v1/*`; API login limited to 5 failures/min per email+IP and closed to suspended members; only `X-Forwarded-For/Proto` are trusted; Composer packages updated (Laravel 11.57.2). Tests: `tests/Feature/ApiSecurityTest.php`, run `vendor/bin/pest` with a MySQL database named `heavenlymatch_test` (tests refuse any database not ending in `_test`).

## 6. Decisions / do-not-redo list

- Hobbies: **4** form boxes (শখ, পছন্দ-অপছন্দ combined, রুচিবোধ, স্বপ্ন); display merges likes+dislikes. Earlier 5-box and single-block versions were rejected.
- Filter design: competitor screenshots the owner sent (purple = a Bangladeshi matrimony app, green = Half-Din) are **not** our UI; always read the real component first.
- Shortlist = the *compact profile cards* (message box with "last active"), not the shortlist page (a message button was also added there; remove if owner dislikes).
- Sibling children count: text, not numeric.
- Sect filter intentionally not applied in backend (existing behaviour).
- Platform filter is only applied when the viewer is not Islamic and no forced list mode.
- Don't add model/AI names to repo files.

## 7. Open items / unverified
- Laravel 11 no longer gets security fixes; the remaining `composer audit` advisories need Laravel 12.
- Banning/suspending a member does not end their existing app token or web session.
- Renewing a membership early drops the days left (`MembershipService::activate`); `/api/auth/me` `hidden` is always false (compares with `hidden`, the column stores `inactive`).
- **Security (web) — FIXED (dev branch):** `InterestController@received/sent` now eager-load only the needed Registration/Biodata columns, and `ProfileViewController` strips moderation fields (`admin_note`, `approved_by`, …) for non-owners. Mobile API still whitelists independently.

- **Unconfirmed bug:** owner reported duplicate "জেলা" rows accumulating in the filter sheet on their Android phone (Xiaomi, Bangla). Could not reproduce locally; fixes #171–#173 were shipped but the owner has **not yet confirmed**. Ask for a screenshot + browser name if it returns.
- "Last active" fallback times are approximate (login/updated_at) when real activity is missing.
- Live result count exists on Search only, not Matches.
- Not visually verified on a device: chat-offer banner, gift tap area, referral page, Register referral field, premium-card mode tag (no premium members in local demo data).
- Earlier infra to-dos: set `APP_URL=https://heavenlymatch.net`, Cloudflare www→non-www redirect, remove any uploaded admin logo if unwanted, optional Bangladeshi demo photos via `database/demo-photos`, analytics setup sequence GA4 → Microsoft Clarity → Facebook Pixel.

## 8. How a new session should start

1. Read `CLAUDE.md` and this file.
2. `git fetch origin && git log --oneline origin/master | head -30` — see what shipped since 2026-12-22.
3. Grep the code for any feature before building it (`rg -n "<keyword>" app resources lang`).
4. Work on a dev branch; ship only on the "Merge and push same" phrase.
- 2026-12-22: Mobile app (Flutter, mobile/) UI rebuilt to mirror the website's mobile layout (header, blue tab bar, cards, profile, inbox, plans); heart-only launcher icon; Remember-me login via secure storage.

- Mobile 1.9.0–1.12.0 (dev branch): nearby list matches either address by district/division with spelling-insensitive keys (SearchController::placeKey); Bengali digits drawn from a Noto Sans Bengali subset (BnDigits font fallback); home: referral card + compact plan button, "Heavenly Services" advert grid replaces "Todays match"; compose sheet send button in the box corner + read receipt (GET /v1/compose/status/{target}); card interest box shows declined (interest_status) and taps send a reminder (remind() re-opens a declined interest); Me menu has one "Contact info" entry; Upgrade page redesigned (hero, duration switch, swipeable plan cards).
- Mobile 1.12.2: own profile header is built from the real profile (was showing a sample member); own profile shows an "Edit biodata" button and the separate Me-menu entry was removed.
- Mobile 1.12.3: list card shows the membership label above the name with a small gap (it overlapped the name); last-active text in the message box smaller and grey (green only while online). Profile page keeps contact details open when `contactViewed` (never auto-load for accepted-interest-only profiles: that would spend a contact view); heights no longer show 4'12".
- Message read status + reactions (app 1.13.0, website): `messages.reaction/reacted_at`, `App\Services\MessageStatus` (keys, `between()`), POST `/v1/messages/{id}/react` and `/inbox/messages/{id}/react` (receiver only, free, one notification per message); `messageStatus` prop on the profile page shows sent/read/reaction or decline reason; chat poll takes `?states=1`. Unread received text is withheld on the profile.
- Interest reminder (app 1.13.1, website): after "send interest" the card button reads "remind interest" (no more "interest sent"); a note under the button says which reminder was sent and the hours left (`interest_cooldown` on list cards, `InterestController::reminderNotice/reminderCooldowns`); after the 5th it says to message or contact directly. Interests > Sent uses the card's own button (separate Remind button removed).
- WhatsApp-style ticks (app 1.14.0, website): one tick sent, two grey delivered (receiver active since the message, `MessageStatus::delivered`), two blue read; in chat, inbox list, profile card and the compose window, which now stays open after sending and refreshes the ticks (web `compose.status`). `TouchLastActive` now also runs for the API: app users never updated "last active" before. 1.14.1: chat "react" link small and grey; bigger gift icon labelled "send a gift" beside a slimmer message box.
- Cards and message state (app 1.15.0, website): the interest/remind button carries the last-active time; the message box says sent / waiting (delivered, unread) / read / declined with a matching tick, drawn inside a speech-bubble shaped button (`message_state` on list cards, `MessageStatus::state(s)`); the remind note is one line, shown only after a tap and dropped when the card leaves the screen; the profile shows one message-status line that opens the chat (replaces the detailed card); new decline reason `declined_profile`. App: search box and count slide away on scroll, gap above Heavenly Services tiles removed, completeness on a profile opened from the inbox no longer 0%.
- App 1.15.1: the compose window opens full screen (root navigator, above the tab bar) with a slightly shorter text box, so the gift grid is visible without scrolling.
- App 1.16.0: the membership page follows the website's `Upgrade/Plans.tsx` (banners, duration tabs, selectable plan cards, comparison table, packs); `pricing.*` texts added to the app's lang.json; an unfinished payment can be completed from its banner; `/v1/membership` returns `carryover`. Prices no longer show "6900.0" (app) or "6900.00" (website). Compose text box back to five lines.
- App 1.16.1 + website: names on app cards stay on one line (slightly smaller, then "…") so photos keep one height; "সক্রিয়/Active" before the last-active time on cards; remind button teal instead of brown (red is only for a declined interest); no empty strip above the profile tabs in the app.
- App 1.16.2 + website: colon after "সক্রিয়/Active" in the last-active label.
- App 1.16.3 + website: the card's interest, star and heart boxes are as slim as the message bubble's body; only its tail hangs below.
- App 1.16.4: the card's message state no longer depends on the server sending `message_state` (falls back to `/v1/conversations` + `/v1/compose/status`), updates at once after the compose window or profile, and opening a chat no longer wipes the card's stored data.
- App 1.17.0: one name size on all cards, one label size on the card buttons, contacted tick on the corner; referral text blue; home strip "আমাদের সফল কার্যক্রম" (`showcase_card.dart`) moving right to left, pictures from `GET /v1/showcase`.
- App 1.17.1 + admin: Admin → Moving pictures (`AdminShowcaseController`, list in `system_settings` key `app.showcase`; add, replace, rename, hide, reorder, delete; five drawn pictures by default, also bundled in the app). Admin → Member activity (`AdminActivityController`): last active, days active (`biodatas.active_days`, counted from this update), away 1/2/3+ months, call/WhatsApp/email, contact note (`inactivity_contacts`), close/reopen through biodata hide/unhide, CSV download.
- App 1.17.2: compose window: "previous chat" link moved under the message box, box a little shorter, smaller sent/read line (website too).
