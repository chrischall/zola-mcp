# zola-mcp

MCP server for Zola wedding planning — vendors, budget, guests, seating, events, registry, registry items, inquiries, wedding website (content + theme), and storefront discovery. Talks to Zola's mobile API (`mobile-api.zola.com`) over Bearer JWT. Stdio transport.

## Commands

```bash
npm run build        # tsc + mcp-utils-bundle → dist/index.js + dist/bundle.js
npm test             # vitest run
npm run test:watch   # vitest in watch mode
npm run dev          # node --env-file=.env dist/index.js (build first)
```

## Architecture

```
src/
  index.ts                MCP server entry — registers TOOL_REGISTRARS, starts stdio transport
  client.ts               ZolaClient — Bearer JWT auth, session refresh, context resolution
  auth.ts                 resolveRefreshToken() — env var / disk cache / fetchproxy fallback
  token-cache.ts          On-disk cache for the bootstrapped ~1-year refresh token
  types.ts                Shared types
  version.ts              SERVER_NAME + VERSION (release-please bumps it; never import package.json)
  tools/
    index.ts              TOOL_REGISTRARS — the one list of tool modules (packaging test reads it)
    vendors.ts            list/search/add/update/remove booked vendors
    budget.ts             get budget, update budget items
    guests.ts             list (with filters)/add/remove guest groups, add a partner, update a guest (email/phone/name) or address
    seating.ts            seating charts, seat assignment, unseated guests
    inquiries.ts          vendor inquiry conversations, mark read
    events.ts             events, RSVPs, update event, gift tracker, registry summary
    event-invitations.ts  set/invite/remove which guests are invited to which events, set RSVPs
    discover.ts           wedding dashboard, storefront search/details, favorites
    registry-items.ts     registry item CRUD
    invitations.ts        invitation/save-the-date "card" projects, suites, catalog, QR, RSVP page
    website.ts            wedding website settings
    website-content.ts    wedding website page content
    website-theme.ts      wedding website theme
```

All API calls go through `client.requestMobile()`, which hits `mobile-api.zola.com` with Bearer JWT auth and a per-process `x-zola-session-id` header (CloudFront WAF requirement). No web API, no CSRF.

Each tool file exports a `register*Tools(server, client)` function, listed once in `src/tools/index.ts` (`TOOL_REGISTRARS`). `tests/packaging.test.ts` (`checkManifestRoster`) asserts `manifest.json`'s `tools` names exactly the registered set — add a new tool there too or CI fails.

## Environment

```
ZOLA_REFRESH_TOKEN=<jwt>   # Primary credential. ~1-year refresh token (the `usr` cookie
                           #   from zola.com). When unset, the fetchproxy fallback
                           #   reads it from a signed-in zola.com browser tab.
ZOLA_ACCOUNT_ID=<number>   # Optional. Auto-resolved from GET /v3/users/me/context.
ZOLA_REGISTRY_ID=<string>  # Optional. Auto-resolved from same.
ZOLA_WEDDING_ID=<number>   # Optional. Auto-resolved from same. If all three are set,
                           #   the context API call is skipped entirely.
ZOLA_SESSION_TOKEN=<jwt>   # Optional. Short-lived (30 min) session token; skips initial
                           #   refresh on cold start. Auto-refresh still kicks in on 401.
ZOLA_DISABLE_FETCHPROXY=1  # Optional. Opts out of the fetchproxy fallback (headless / CI).
                           #   Without this and without ZOLA_REFRESH_TOKEN, refresh errors
                           #   out with the "set token or install extension" message.
                           #   Does NOT disable the token cache: the flag governs opening a
                           #   browser, and a cached token can still be read. No write guard
                           #   is needed — writes only happen on the path this flag disables.
ZOLA_TOKEN_CACHE=false     # Optional. Disables the on-disk refresh-token cache (default on).
                           #   Inert when ZOLA_REFRESH_TOKEN is set — there is no bootstrap
                           #   to skip, so nothing is written.
ZOLA_TOKEN_FILE=<path>     # Optional. Absolute path for the cache file. Defaults to
                           #   $MCP_DATA_DIR/.zola-mcp/refresh-token.json, else under $HOME.
                           #   Tests set it to keep writes out of the real home directory.
```

Blank, `undefined`, `null`, and unsubstituted `${FOO}` placeholders are treated as unset (defends against MCP hosts that pass `.mcp.json` env blocks through unexpanded).

## Auth resolution (four-path)

`src/auth.ts` exports `resolveRefreshToken()`, which `ZolaClient.refresh()` calls each time it needs to mint a new 30-min session token. Path priority:

1. **`ZOLA_REFRESH_TOKEN` env var** — returned directly. Legacy users are unchanged.
2. **disk cache** (`src/token-cache.ts`) — the refresh token a previous bootstrap lifted from the browser, under `$MCP_DATA_DIR` when the host provides one. Inert whenever the env var is set, so path 1 keeps precedence without being checked twice.
3. **fetchproxy fallback** — calls `@fetchproxy/bootstrap` which spins up a one-shot WebSocket bridge to the ContextMint Bridge Chrome/Safari extension and reads the HttpOnly `usr` cookie on zola.com via `chrome.cookies.get`. Returns once, and the result is written to the cache. All subsequent Zola API calls go direct to `mobile-api.zola.com` from Node — fetchproxy is NOT in the hot path.
4. **Error** — surface both fixes side-by-side ("set ZOLA_REFRESH_TOKEN, or install the ContextMint Bridge extension and sign into zola.com").

This is the canonical "browser-bootstrap + Node-direct" shape shared with ofw-mcp, resy-mcp, opentable-mcp, signupgenius-mcp, …

**Why the cache exists.** The `usr` cookie is valid for ~a year, but `refresh()` re-resolves it on every cold start and every 30-min session expiry. Hosted on mcp-host, where the machine scales to zero, that demanded an awake browser with a signed-in tab at nearly every cold start — for a credential good for a year. Caching collapses it to once. This is why the hosted registration must declare `state.dataDir: true`: without it the file lands on a per-boot directory and vanishes on the next idle-stop.

**Stale-cache recovery is the load-bearing part.** A cached token can be revoked or age out, and without recovery it would throw on every later call forever — the cache would turn a browser problem into a brick. So `ZolaClient.refresh()` discards it and re-resolves **once** when the API answers 4xx. A 5xx or network error says nothing about the credential and leaves it intact; destroying a valid token on a transient blip would force a needless re-bridge. Only a `source: 'cache'` token is retried — the env var would re-resolve to the same value, and a token just lifted from the browser is already as fresh as the bridge can make it.

## Response shape — minified, and a `view` parameter only for privacy or a brief view

`jsonResult` (`src/types.ts`) is `minifiedResult` from `@chrischall/mcp-utils`: every one of the 80 tool results is a single line of JSON with no indentation. Indentation is tokens the caller pays for and never reads; whitespace *inside* a value is untouched.

There is **no blanket `view: compact | full` parameter for size, and it was measured before being declined.** A `src/view.ts` was added by a fleet rollout, wired to nothing, and removed. Three findings, all from the captured fixtures in `tests/fixtures/`, and none of them matching the story that rollout told:

- **Most reads here are NOT projected.** `projectRegistryItem` (`src/registry-collection.ts` — top level, not under `src/tools/`), `projectGiftTracker` (`src/tools/events.ts`) and `flattenGiftTracker` (`src/tools/reconcile-registry.ts`) have one call site each; add the three hand-written literals in `get_budget`, `list_inquiries` and `list_unseated_guests` and it was 6 of 38 read tools when measured (`get_wedding_dashboard`, `list_pages` and `get_seating_chart` have been projected since). The rest are verbatim passthrough, many literally typed `MobileEnvelope<unknown>` — a type annotation that is itself proof no field knowledge exists.
- **`stripMediaUrls` barely fires on Zola's payloads.** Its key regex is anchored with no separator before the suffix (`^<noun>s?(?:link|uri|url)s?$`), built for camelCase; Zola's API is snake_case. `image_url`, `image_links`, `images_urls`, `plp_front_image_url`, `universal_photo_url`, `photo_preview` are all **kept**; only bare `images` / `thumbnail` / `avatar` drop. Its value rule needs an image extension ending the path, and Zola's CDN URLs are extension-less (`https://images.zola.com/<id>?fit=fill&w=640&h=640`). Measured: `gift-tracker.raw.json` 153,197 → 151,847 bytes (**0.9%**); registry items after `projectRegistryItem` 25,392 → 25,098 (**1.2%**), with the `image_url` still in the row. A tool description promising "compact strips image/avatar URLs" that then does not strip them is worse than no parameter.
- **Nine of the verbatim reads are a stationery catalog** (`get_card_suite`, `search_card_catalog`, `list_card_projects`, `list_favorite_card_suites`, …), plus `get_storefront`. Their product IS the picture. Blanket stripping empties those responses rather than shrinking them.

**`view` appears on six tools, and only `list_pages` has it for size** (see below). On `list_guests` it is for privacy. Its default `compact` rung keeps ids, names, tier, invited/RSVP state and per-event invitations and drops every guest's street address, email and phone; `view: "full"` returns the directory records untouched. The directory is the whole third-party guest list, and "who has not RSVP'd" must not put it in the transcript. `get_seating_chart` has the same two rungs for the same reason: the chart carries the email and phone of every guest on it.

On `list_events`, `list_inquiries` and `get_budget` it is `view: "full" | "brief"`, the mcp-host context-groups brief view. `full` (the default) is the usual JSON, unchanged. `brief` is one line per item, `title — <YYYY-MM-DD | no date> — <status>`, at most 120 chars, built with the shared `briefLine` / `briefDate` / `briefResult` from `@chrischall/mcp-utils` (the cut, escaping and note rules are the library's). Every brief answer comes inside the fleet's untrusted-data envelope, minified `{ untrusted_content, note, data: string[] }`; inquiry lines name their author (`Vendor names are written by the vendors.`). An empty read answers the single note `-- none`. An event line's date is the start's calendar day as written, because Zola stores local time with a `Z` (docs/zola-api-quirks.md §8), and its status is its RSVP counts, kept after the event closes its RSVPs. An inquiry line is the vendor (and its type), the last update's day in the user's zone (`MCP_USER_TZ`), and read/unread (plus booked). `get_budget`'s brief view has one line per scheduled payment rather than per budget item, because a payment is what falls due. Its date is the due day read in UTC (Zola stores a day), its status is paid or due, and items with no payment scheduled are left out. These three are the tools whose `_meta.mint` hint (`familyMeta` in `src/tools/hints.ts`, `mintMeta('family')`) sets `canonical: true`, so they are the reads the host's intent tools call. A brief view is a summary of a read that is already small. It is not a way to strip fields from a large one.

`list_events` and `get_budget` are **ranged**: optional inclusive `start` / `end` days (`briefWindowParams`), named in the hint's `when`. Neither endpoint has a known date parameter and both answer in one page, so the range is applied here, on the day the brief line prints. What a range would hide is counted in a note: undated events, unpaid payments with no due date, and unpaid payments due before `start` (they may be overdue). The full `list_events` keeps undated events; the full `get_budget` has no due dates, so it returns the whole budget plus a `range_note`. A reversed range is an error. `list_inquiries` is **standing** (unread or latest, no `when`). `expectCanonicalReadContract` in `tests/mint-hints.test.ts` records all three decisions.

If response size is worth attacking here, the lever is projecting from a captured payload, and it is 10-100× larger: `projectDashboard` takes the dashboard from ~163 KB to ~3 KB (it embedded the whole website), `list_pages` goes from ~145 KB to ~4 KB, and `projectGiftTracker` removed `THANK_YOU_CARDS_PROMO` modules worth ~26 KB per order — *not* the image links. The tracker still grows with real gifts (~96 KB at 56 orders). `list_pages` keeps a `view: "full"` because no other tool returns photos or the wedding party. The catalog searches keep their rows whole and default to 10 of them (~6 KB each) instead. `get_storefront` / `search_storefronts` have not been done. A subtractive rule that measurably does nothing is not worth adding.

## Testing

Tests in `tests/`. Run with `npm test`. No real network — `client.requestMobile` is stubbed via `vi.spyOn`, and `client.getContext` is mocked the same way. Shared fixtures live in `tests/_fixtures.ts`. `vitest.config.ts` is the fleet preset (`defineFleetConfig`) with v8 coverage and no enforced threshold. `npm run typecheck` uses `tsconfig.test.json`, so tests are typechecked too.

`tests/fixtures.leak.test.ts` guards this public repo against live-account data. All its checks scan every tracked text file (`git ls-files`, lockfile excepted). Its email and phone checks are committed — phone numbers must use a `555` placeholder (`555-01xx`); the list of real identifiers (names, the wedding slug and hashtag, the live wedding/account ids) is **not**, in any form — a salted digest of a name is dictionary-recoverable. Keep that list in the gitignored `tests/leak-denylist.local.txt` (one entry per line, `=` prefix for a case-sensitive match) or `ZOLA_LEAK_DENYLIST`. Ids in tests and docs are synthetic: `wedding_account_id` 1000001, events 2000001/2000002, guest groups 3000001…, `wedding_id` 7000001, `account_id` 7000002.

Confirm-gated writes (`src/tools/_confirm.ts`) are exercised end-to-end in `tests/confirm-gates.test.ts`; unit tests drive a gated function through both phases with `confirmed()` from `tests/_confirm-helpers.ts`. Packaging, annotation, `_meta.mint` and boot invariants use the shared `@chrischall/mcp-utils/test` kit (`tests/packaging.test.ts`, `tests/tool-annotations.test.ts`, `tests/mint-hints.test.ts`, `tests/server-boot.test.ts`).

`tests/version-sync.test.ts` is an invariant test (shared `versionSyncTest` from `@chrischall/mcp-utils/test`): every `// x-release-please-version` constant in `src/` must match `package.json`'s `version`, or CI fails. Tag any new version-bearing constant with that marker so release-please bumps it and the test asserts it.

## Plugin / Marketplace

```
.claude-plugin/
  plugin.json       Claude Code plugin manifest (skill + mcp pointers)
  marketplace.json  Marketplace catalog entry
skills/             Claude Code skill directory referenced by plugin.json (skills/<name>/SKILL.md, plugin-auto-discovered)
manifest.json       mcpb bundle manifest (built into .mcpb by Release workflow)
.mcp.json           MCP server entry for the Claude Code plugin (`npx -y zola-mcp` — a git-source install has no dist/)
server.json         MCP Registry submission
mint.yaml           mcp-host hosting manifest (env / egress / state for registration)
```

The top-level `plugin.json` is a stub (`0.1.0`); the live plugin manifest is `.claude-plugin/plugin.json`.

## Publishing and versioning

Registry limits (the 100-char `server.json` description), the version-carrying files, and the release-please flow (never hand-bump a version or create a tag) are fleet conventions: see `docs/fleet-conventions.md` in [`chrischall/workflows`](https://github.com/chrischall/workflows). `tests/packaging.test.ts` checks them here.

<!-- pr-workflow:v3 -->
## Pull requests & release notes

Fleet policy — Conventional-Commit PR titles, labels, the auto-review /
auto-merge ladder, auto-review follow-up issues, PR timing, and release PRs —
lives in `~/.claude/CLAUDE.md`. Don't restate it here; the copies drifted.

Shared technical conventions (publishing, bundling, versioning guards,
write-verification, transport archetypes, testing traps) live in
[`chrischall/workflows`](https://github.com/chrischall/workflows):
`docs/fleet-conventions.md`, plus `README.md` for the CI pipeline contract.

## Gotchas

- **ESM + NodeNext**: imports must use `.js` extensions even for `.ts` source files (e.g. `import { client } from './client.js'`).
- **Build before run**: `dist/` must exist before launching the server — `tsc` produces `dist/index.js` (the `bin`) and `mcp-utils-bundle` (esbuild) bundles to `dist/bundle.js` (the MCPB entry point). `npm run build` does both.
- **Mobile API envelope**: most mobile API responses wrap data in `{ data: ... }`. Type the fetch result accordingly.
- **WAF header**: every `mobile-api.zola.com` request must carry `x-zola-session-id` (a per-process UUID set in `ZolaClient`). Drop it and CloudFront returns 403.
  The value must be an **UPPERCASE** UUID — the WAF matches the uppercase-hex shape Apple's `NSUUID.uuidString` emits in the iPhone app this API serves. `crypto.randomUUID()` is lowercase, so `ZolaClient` calls `.toUpperCase()`; removing it returns an opaque HTML 403 ("Request blocked") on every call, refresh included, which looks exactly like a revoked token. Guarded by two tests in `tests/client.test.ts`.
- **Auth retry**: `doRequest` retries once on 401 (refresh + replay) and once on 429 (2 s sleep + replay). Further failures throw.
- **Timeouts + cancellation**: every upstream fetch carries `AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS)` (30 s). API requests and the registry-page fetch also abort with the MCP call (`withAmbientCancellation`); the session mint deliberately does not, because it is single-flight and one caller cancelling must not fail the others queued on it.
- **Context caching**: `client.getContext()` calls `/v3/users/me/context` once per process and caches. Env vars override individual fields; setting all three (`ZOLA_ACCOUNT_ID`, `ZOLA_REGISTRY_ID`, `ZOLA_WEDDING_ID`) skips the call entirely.
- **stdio transport**: stdout is reserved for JSON-RPC. `dotenv` is loaded with `quiet: true` and wrapped in try/catch so bundled mode (no `dotenv` resolvable) silently falls back to `process.env`.
- **Plugin distribution files**: `.claude-plugin/`, `skills/`, `manifest.json`, `server.json`, and `.mcp.json` are for Claude Code / MCPB / MCP-Registry distribution — none are part of the runtime.
