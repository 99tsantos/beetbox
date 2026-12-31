# Decisions

Settled rules for beetbox: what was decided, why, and when. Open work lives in [TODO.md](TODO.md); the history of what shipped lives in git.

How to use this file:

- Check here before proposing an approach. If an idea contradicts a line below, say what changed instead of quietly re-deciding it.
- One line per decision, grouped by topic, newest date in brackets. Replace a line when a decision changes; don't stack contradicting lines.
- Grilling sessions end here: decisions go into this file, the resulting work goes into TODO.md.

## Product and scope

- **Name: beetbox**, always lowercase in branding and copy, even at the start of a sentence (was ItsAllFood): an English name, cute to match the Beet & Herb mascots, pointing at the pantry rather than prices. Store bundle IDs are `com.beetbox.app`. The Expo account is `beetbox` and the web app lives at `beet-box.vercel.app` (`beetbox.vercel.app` belongs to someone else). The Expo project slug, the Render URL (`onrender.com` subdomains cannot be renamed), the local database name and storage keys keep the old name, because they are infrastructure, not branding. If it goes public: a store title like "beetbox: Pantry & Recipes" and a domain such as beetbox.kitchen (beetbox.com/.app/.io are taken). [2026-12-08]

- **Positioning:** a personal/household tool and a portfolio piece, not a product competing with meal planners. Public sign-ups stay off; household members and the demo user are created by hand in Supabase. [2026-12-06]
- **Out of scope:** day-by-day calendar planning, expiry / "eat by" dates, Google account connections, the FotMob API, scraping supermarket prices, renaming the `Ingredient` model. [2026-12-06]
- **Ingredient is the hub of the schema.** Pantry, shopping lists, recipes, prices and expenses are different ways of joining against it. [2026-10]
- **"Product" in the UI, `ingredient` in code.** Ready-made food and household items are products, not ingredients. Prisma, API routes, `apis/`, `hooks/`, screens and components keep `ingredient` names. [2026-12-06]
- **Units live on the line, not the product:** `RecipeIngredient`, pantry and list entries carry the unit; `Ingredient` has none. [2026-10]
- **Shared kitchen = household,** not multi-pantry: everything belongs to a household; join by invite code, no email invites. [2026-12-06]
- **One household per user, no roles.** Any member can invite; nobody can remove anyone and there is no "leave" yet (manual SQL for the rare case). Rows are scoped by `householdId`; `createdById` (DB column `userId`) records who made a row and never filters. [2026-12-15]
- **Join only while your kitchen is empty,** so nothing is ever merged or dropped. Invite codes are 8 characters without look-alikes, single use, valid 48 h; joining is limited per user (1 try per 12 s, 20 a day). The demo user can't invite or join. Currency and theme stay per device. [2026-12-15]

## Products tab

- **List grouped by category,** groups A–Z with "Uncategorised" last; accordion state kept in memory only; a search hit opens its group. No product photos. [2026-12-06]
- **"Not food" categories** (`Category.isNonFood`) are excluded from recipe ingredient search and import auto-link; list, pantry, prices and expenses are unchanged. Uncategorised counts as food. [2026-12-06]

## Money and currency

- **Money is integer minor units with a per-row currency,** everywhere. `lib/parsePrice.ts` is the only string → minor-units parser and rejects more decimals than the currency's exponent (never guesses). [2026-10-29]
- **EUR and USD only for now:** `String` in the DB, Zod enum in validation (like `UNIT_LIST`), so widening is one line. The exponent table is generic. [2026-10-29]
- **Currency is snapshotted per observation,** so changing the setting never reinterprets history. [2026-10-29]
- **Never FX-convert.** Totals sum per currency; rows in other currencies are excluded and counted. [2026-11-07]
- **A list estimate picks its currency first** (the one that prices the most entries), then the cheapest price within it; prices in different currencies are never compared. The trip snapshot stores its currency (`ShoppingList.estimatedCurrency`). The price chart takes its currency from the selected range. [2026-12-07]
- **Currency setting is per device** (AsyncStorage, default from device locale). Cross-device would need a settings table, which the schema deliberately doesn't have. [2026-10-29]

## Prices

- **Prices are append-only observations.** Writes are INSERT-only; the route skips an observation that repeats the latest one of the same UTC day for that ingredient + store + pack + brand (same price, currency and promo flag) and returns the existing row. Only the latest counts, so correcting a mistyped price back works. [2026-12-27]
- **"Current price" = latest observation per (ingredient, store, normalized pack, brand),** defined once in `backend/src/lib/prices.ts`. No second definition in any consumer. [2026-10-29]
- **Brand is an observable, not identity.** It lives only on the price observation and never affects recipes, pantry, list identity or totals. Exception: branded products that _are_ the food (Nutella, Coca-Cola) are their own ingredient. [2026-10-29]
- **Brand matching is null-aware:** `null` matches only `null`; empty string → `null` at the route boundary. No `brandKey` column. [2026-10-29]
- **Brand is secondary text,** never a chart series, filter, column or tab (it keeps the store comparison honest: the cheapest €/kg is usually a different own-brand per store). [2026-11-07]
- **Unit prices in two families only:** g/kg → €/kg, ml/L → €/L. Every other unit shows the absolute price; no density guesses. [2026-11-07]
- **Promo prices** render as hollow markers and stay out of the headline trend. [2026-11-07] The price form marks them ("On promo"), and the mark is prefilled with the price, so saving a promo again doesn't record it as the normal price. [2026-12-27]
- **Price chart:** dots + step lines, no smoothing; ranges 1M / 3M / 1Y / All, default 3M, no 1W. [2026-11-07]
- **Store comparison is a table** (latest €/kg per store with last-seen date), not overlaid lines. Overlay only once ≥2 stores each have ≥3 points in range. [2026-11-07]
- **Price history lives on the product page only;** the row sparkline was removed. [2026-11-13]

## Shopping lists and estimates

- **Estimate = cheapest current price per ingredient,** list store first, cheapest other store as fallback; whole packs needed × pack price. Known trade-off: loose produce priced per kg also rounds up. [2026-11-28]
- **Honest totals:** never show a total without "N of M priced". [2026-11-07]
- **Finishing a trip is one server transaction:** `completedAt`, the estimate snapshot, one `ESTIMATE` expense and the pantry merge. A list with nothing priced writes no expense. [2026-11-28]
- **The list's store pre-fills price capture,** and a prefill only ever comes from that store. [2026-11-30]
- **A finished trip is read-only.** Adding, editing, ticking or deleting entries, or changing the store, on a completed list returns 409. [2026-12-07]

## Expense ledger

- **Only `MANUAL` expenses can be edited or deleted;** `ESTIMATE` (and any other source) rows are locked so they never desync the list snapshot. [2026-11-09]
- **Off-list / impulse spending is the point** of the ledger: one-line add, amount + optional product or note. `spentAt` is stamped by the server (today). [2026-11-09]
- **Month-over-month view waits** for at least one month of real entries. [2026-11-09]

## Recipe import

- **Paste first, network last;** parsing never writes, and every import goes through a mandatory review screen. [2026-11-08]
- **Unknown units pass through as raw text,** never guessed. [2026-11-08]
- **URL fetch is locked down:** auth required, http(s) and standard ports only, DNS re-resolved per hop with private/loopback/link-local/CGNAT ranges blocked, ≤2 redirects, one 8 s deadline over the whole download, 2 MB cap, `text/html` only, no image fetches. [2026-11-29]
- **Import has its own per-user rate limits,** applied after auth: URL 1/30 s and 20/day, paste 1/3 s and 200/day. In memory, single instance. [2026-12-05]
- **Imported pages are hostile until parsed:** more than 500 open tags is refused before parsing, and page text is read with our own capped, single-pass walks in `backend/src/lib/recipeFeeders.ts`, not Cheerio's `.text()` / `.find()` / `.remove()` on many matches, whose cost explodes on crafted pages. [2026-12-27]
- **Pages are parsed with `htmlparser2`, not Cheerio's default `parse5`,** which compares every attribute with all earlier ones: one tag with 150,000 blocked the server for over a minute. [2026-12-27]
- **Repeated ingredients add up** within a unit group ("200 g butter" + "50 g butter" = 250 g); an amount that can't be added goes to the note. [2026-12-27]
- **No per-site support promise** in the copy: "works best on sites with structured recipe data; paste always works." [2026-11-08]

## Pantry and cooking

- **Never guess quantities across units.** Deducting or merging only happens when both rows are tracked and share a unit group (`1 kg − 250 g = 750 g`); untracked, "q.b." or cross-group rows are left alone. [2026-11]

## Design system

- **Herb & beet:** all colours, fonts, spacing and radii come from `theme/tokens.ts`. [2026-12]
- **Two strengths of beet:** solid only for the one main action per screen, price drops and errors; tint (`accentTint` + `accentText`) for decoration such as counts, pills and markers, never for something you press. [2026-12-06]
- **Mascots Beet & Herb:** cartoon sticker style (white outline, big anime eyes, blush), one character per screen, never on screens where you type or scan a list. The app icon is "Peekaboo + secret Herb"; its SVG sources live in `assets/brand/` and the PNGs in `assets/` are exported from them. [2026-12-08]
- **Where mascots may appear:** splash, intro, tip cards, empty states (only while the list is empty), celebrations, toasts and the waking-up screen. Never on sign-in, other forms or next to list rows; search with no results stays plain text. Every mascot state is one mascot, one line, at most one button. [2026-12-09]
- **Who goes where:** Herb (the chef and planner) on Recipes, Shopping list, Expenses and the Plan/Cook intro pages; Beet (the eater) on Pantry, Products, the error state (teary face, unplugged cable; the shock face is for prices) and the "Cooked it" celebration; both on splash and the Welcome page. [2026-12-25]
- **Mascots are code, not images:** `<Beet>` and `<Herb>` `react-native-svg` components with `face` and `pose` props; the sticker outline is the same shapes drawn first as a white silhouette (`Sticker` in `components/mascots/shapes.tsx`), because react-native-svg doesn't implement the outline filter; motion uses Reanimated and respects Reduce Motion. Drawings carry no currency sign. [2026-12-25]
- **Nothing to show vs. stale:** a failed load with no data fills the screen (`ErrorState`, with Beet); a failed refresh over existing data only adds `ErrorBanner` above it. An error is never shown together with an empty state. On an empty screen that has a search field, the button focuses it. [2026-12-25]
- **Names in every language:** `beetbox`, Beet and Herb are never translated; all other copy exists in en, es and pt. [2026-12-09]

## First run

- **Splash:** native splash on phones (icon on herb green, `expo-splash-screen`), then a JS brand moment (best buds + lowercase wordmark), the only part web shows. Cold start only, at most ~1.2 s, tap to skip, static under Reduce Motion. If the server hasn't answered after 3 s the same screen says "waking up the server…". [2026-12-09]
- **Intro is the signed-out entry:** three swipeable pages (Welcome; Plan: pantry and lists; Cook: recipes, import, "Cooked it", prices as one secondary line). The last page has Try the demo and Sign in; the sign-in form is its own screen, whose back button reopens the intro. A device that has seen it goes straight to sign-in. A household page is added only once Household ships. [2026-12-09]
- **Language follows the device** (en/es/pt, fallback en) with a switch on the first intro page; the choice is saved. [2026-12-09]
- **Walkthrough = one tip per tab, card and spotlight in one step,** no tour and no coach marks. On a tab's first visit the screen dims except its main action, with a mascot card beside it: tapping the bright spot does the action, anywhere else (or "Got it") closes the tip. If the action isn't on screen, the card shows alone. An empty state's own mascot stays visible, dimmed, behind the card: the one exception to one character per screen (2026-12-27). A tip counts as seen when it's closed, and only appears once the tab's data has loaded. It's a plain view over the app, not a `Modal`, so the tapped field can take focus. Must work on web. [2026-12-25]
- **"Seen" flags live on the device:** intro per device, tips per device per user (no settings table). Settings has "Replay intro & tips". Recruiters on a fresh browser always get the guided version. [2026-12-09]
- **Idle peek:** after 5 min without a touch a sleepy mascot slides in from the edge; tap sends it away. At most once per app session, main tabs only (never forms, sheets, recipe detail, cook mode or the intro). [2026-12-09]
- **Celebrations, first version:** mascot toast with a small hop on "Finish trip" (Herb) and "Cooked it" (Beet). Full-screen animations are later. [2026-12-09]

## Engineering

- **Errors reach the user.** A global `MutationCache.onError` toasts every failed mutation; mutations that show their own message set `meta: { handlesOwnError: true }`. [2026-11-30]
- **Only a rejected session signs the user out.** A session that couldn't be checked (offline, Supabase down) throws and reads as a network error; at startup it shows a retry screen, never sign-in. [2026-12-27]
- **Messages inside sheets:** a native `Modal` covers the toast, so `EntrySheet` and `IngredientModal` also show it themselves (`hooks/useSheetNotice.ts`). New sheets need the same. [2026-12-27]
- **Sheets and the keyboard:** Android draws edge-to-edge, so nothing moves for the keyboard by itself. Screens with a text field use `KeyboardSafeView`; sheets use a full-window `KeyboardAvoidingView` with `behavior="padding"` (never `"height"`, which shrinks a bottom sheet behind the keyboard). Sheets close by dragging down (`hooks/useSheetMotion.ts`). [2026-12-31]
- **Edit forms open only once their data is in them,** filled once from a finished fetch: saving replaces the whole recipe, and a background refetch must not overwrite typing. [2026-12-27]
- **Offline loads fail, they don't pause.** Queries run with `networkMode: "always"` (`lib/queryClient.ts`), because a paused query has no data and no error and looks like an empty list. `refetchOnReconnect` is set by hand, since that mode turns it off. [2026-12-25]
- **Waiting for a sleeping server:** until the API has answered in the last 14 min, requests share one wait of up to 75 s instead of 10 s (`apis/client.ts`), and `LoadingState` says "waking up the server" after 4 s. [2026-12-27]
- **Import icons and fonts one by one** (`@expo/vector-icons/MaterialCommunityIcons`, `@expo-google-fonts/schibsted-grotesk/700Bold`): the package index bundles every set, 3.5 MB of unused files. [2026-12-27]
- **Ticking a list row doesn't refetch the estimate:** it prices the whole list, ticked or not. [2026-12-27]
- **The last lists are saved on the device** (`lib/savedCache.ts`) so the app opens with them while the server wakes; a line above the tabs says so. One user's copy at a time, deleted on sign-out or a change of user, ignored after 7 days. Household data (invite codes) and the email are never saved. **When a saved response changes shape, raise `SHAPE_VERSION`,** or the new app opens with old-shaped data. Built on React Query's own `dehydrate`/`hydrate`, no extra package. [2026-12-27]
- **Rate limits count people, not addresses:** signed-in requests per user, rejected logins per visitor (`CF-Connecting-IP`), because behind Render's proxy requests seem to come from 127.0.0.1. That header is for counting only, never for access. [2026-12-27]
- **`start:all` never migrates a hosted database,** only one on this machine; `npm run db:setup` does it on purpose. [2026-12-27]
- **Server error text is never shown raw.** Known statuses map to i18n keys at the call site, so es/pt users never see English server text. [2026-11-30]
- **Every UI string exists in en, es and pt;** es/pt are typed against `en` so a missing key fails `tsc`. [2026-11-30]
- **Tests use Jest** (chosen over Vitest for real-world practice). Pure logic first, no UI/DB tests at the start, no coverage targets. [2026-11-29]
- **CI** runs on push to master and on PRs: Biome + `tsc` for the frontend, `tsc` for the backend, and nothing is allowed to fail. The pre-commit hook runs `biome check --staged --write`. [2026-11-30]
- **Big refactors go on their own branch, structure only:** one screen per commit (`refactor(<screen>): …`); a shared component gets its own commit first; every commit passes `tsc` and Biome; bugs found along the way get a separate `fix:` commit afterwards; device pass per screen; merge without squashing. [2026-11-29]
- **Repo hygiene:** `.claude` stays gitignored, `.github` is tracked. Old history (a localhost-only `backend/.env`, `backend/node_modules`) is not worth a rewrite. [2026-11-30]
- **Hosting stays on Render's free plan,** CV link included; pay only if the app is published to a store with real users. A cron-job.org ping on `/health` every 14 min, 08:00–24:00 Lisbon time, keeps the backend awake while staying well inside the 750 free instance hours a month (running out suspends every free service until the next month). Nights fall back to the waking-up screen. No front-end JSON demo. [2026-12-09]
- **Analytics:** Vercel Web Analytics can only ever cover the web build; native would need a separate product (PostHog/Mixpanel). Not added yet. [2026-11]
