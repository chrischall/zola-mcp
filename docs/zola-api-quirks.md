# Zola API quirks

Empirical findings from live testing of two Zola API surfaces (May 2026):

- **mobile-api** — `mobile-api.zola.com` — the endpoint this MCP server talks
  to. Bearer JWT auth. Used by the Zola iOS/iPad apps.
- **web-api** — `www.zola.com/web-api/v1` — distinct surface used by the
  zola.com web UI. Cookie + CSRF auth. **Not currently used by this MCP.**

The two surfaces share auth credentials (the long-lived `usr` refresh JWT in
the web app's cookie is the same value as `ZOLA_REFRESH_TOKEN`) but use
completely different request and response shapes.

Each quirk below has a defence in `updateWebsiteCustomization`
(`src/tools/website-theme.ts`) and at least one regression test in
`tests/website-theme.test.ts`.

---

## 1. Partial-update wipe bug (mobile-api)

**Behaviour.** On `POST /v3/websites/website-customizations/context`, when the
body contains `header_font` (i.e. `header_font_family_id` is being changed)
but omits other customization fields, the server resets every other active
customization to `null`:

- `body.color` (body text color)
- `navigation_customization.background_color`
- `accent_color`
- `background_color`

This happens even though the endpoint is otherwise a partial update — every
other field type round-trips fine on its own. Only the header-font path
triggers the wipe.

**Workaround.** Before sending `header_font_family_id`, GET the current
customization state and re-include every other active field in the same POST.
The wrapper does a `GET /v3/websites/website-customizations/context` first
and bundles non-null values from `current_style_customizations` into the POST.

**Note on read-vs-write naming.** The read response nests body color under
`current_style_customizations.body.color` (singular `body`), while the write
body uses `body_font: { color }`. The wrapper bridges this asymmetry. See
section 4 for the full shape.

**Test.** `updateWebsiteCustomization: regression — wipe bug is neutralised by
the wrapper`.

---

## 2. `body_font_family_id` is restricted to two values

**Behaviour.** Despite the catalog exposing 200+ font families (any of which
can be used as `header_font_family_id`), the body font accepts only two:

| `font_family_id` | Font name           | Style       |
|------------------|---------------------|-------------|
| `68`             | Libre Baskerville   | Serif       |
| `198`            | Circular            | Sans-serif  |

This is enforced both at the API layer (sending any other ID returns a generic
`"tool execution failed"` error with no detail) and in the UI — the Zola web
app only exposes those two choices in the body-font dropdown.

**Workaround.** The wrapper validates against `[68, 198]` before making any
HTTP call and throws a clear error.

**Test.** `updateWebsiteCustomization: rejects body_font_family_id outside the
allowed set [68, 198]` plus the two accept-cases for 68 and 198.

---

## 3. `header_color` and `nav_font_color` — writable on web-api, NOT mobile-api

**Behaviour.** These fields appear in read responses:

- `current_style_customizations.header.color`
- `current_style_customizations.navigation_customization.font_color`

…but the mobile-api `POST /v3/websites/website-customizations/context` write
schema has no corresponding parameters. The Zola web UI changes them via a
completely different endpoint:

```
POST https://www.zola.com/web-api/v1/websiteCustomization/update
Auth: cookie (`us` session JWT, `usr` refresh JWT) + `x-csrf-token` header
Body (always full state, never partial):
{
  "header_font":   { "font_family_id": <n>, "color": "<HEX>" },
  "body_font":     { "font_family_id": <n>, "color": "<HEX>" },
  "background_color": "<HEX>",
  "accent_color":     "<HEX>",
  "navigation_customization": {
    "background_color": "<HEX>",
    "font_color":       "<HEX>"
  }
}
```

The same refresh token (`ZOLA_REFRESH_TOKEN`) authenticates both surfaces, but
the web-api needs cookie-based session handling and CSRF token capture, which
this MCP server does not yet implement.

**Workaround.** `updateWebsiteCustomization` accepts `header_color` and
`nav_font_color` only so it can throw an actionable error directing callers
to the Zola web UI (until web-api support is added). Nothing is sent over
the wire.

**Test.** `updateWebsiteCustomization: rejects header_color (web-api only)`
and the matching `nav_font_color` test.

---

## 4. Read-side vs write-side shape (mobile-api)

The mobile-api uses different field names for reading vs writing
customization state. Both shapes coexist in the same endpoint.

### Write body (POST)

```jsonc
{
  "header_font":   { "font_family_id": <n>, "color": "<HEX>" },  // optional
  "body_font":     { "font_family_id": <n>, "color": "<HEX>" },  // optional
  "background_color": "<HEX>",                                    // optional
  "accent_color":     "<HEX>",                                    // optional
  "navigation_customization": {
    "background_color": "<HEX>"                                   // optional
    // no font_color on mobile-api — see quirk #3
  }
}
```

### Read response (GET or POST `{}`)

```jsonc
"current_style_customizations": {
  "header": { "color": "<HEX>", "id": <n>, /* etc. */ } | null,
  "body":   { "color": "<HEX>", "id": <n>, /* etc. */ } | null,
  "navigation_customization": {
    "background_color": "<HEX>",
    "font_color": "<HEX>"           // present on web-api; observed null/absent on mobile-api
  } | null,
  "background_color": "<HEX>" | null,
  "accent_color":     "<HEX>" | null,
  "background_color_customizable": true,
  "accent_color_customizable": true
}
```

**Key gotchas:**
- Read uses `header` / `body`; write uses `header_font` / `body_font`.
- Read exposes the font family ID as `.id`; write expects `.font_family_id`.
- Null-or-absent nested objects (`body: null`) coexist with `*_customizable`
  booleans at the top level — meaning the field is allowed to be set, just
  currently isn't.

The wrapper handles all this; callers see the flat write-side argument names
(`body_font_color`, `header_font_family_id`, etc.).

---

## 5. Event invitations (mobile-api)

**Verified by iOS-app proxy capture, June 2026.** Used by
`src/tools/event-invitations.ts`.

Event invitations are tracked **per guest**, embedded in the guest object the
guest-list directory returns. Each element:

```jsonc
{
  "id": 697189995,          // server-assigned; null when creating a new one
  "event_id": 2000001,      // == event_entity_id from list_events
  "meal_option_id": null,
  "rsvp_type": "NO_RESPONSE",// inviting does NOT set an RSVP
  "rsvp_at": null
}
```

**Read.** `POST /v3/guestlists/directory/wedding-accounts/{acct}` (body
`{ "sort_by_name_asc": true }`) returns `data.guest_groups[].guests[]` with a
**flat** guest shape — fields directly on the guest object (`guest_id`,
`first_name`, …, `event_invitations`, `tags`), NOT nested under a `guest` key.

**Write.** `PUT /v3/guestlists/groups/wedding-accounts/{acct}/bulk/directory`:

```jsonc
{ "updated_guest_groups": [ { /* full group, full guests, full event_invitations */ } ] }
```

- Full-state **read-modify-write** per guest: send the complete desired
  `event_invitations` array, not a delta. Accepts several groups in one call.
- **Add** an invitation → append `{ "event_id": <id>, "id": null, "rsvp_type": "NO_RESPONSE" }`.
- **Remove** → drop that element. **Keep** → include it with its existing `id`.
- Counts (`num_guests_not_responded` etc.) are **recomputed server-side** from
  invitations — the iOS app also fires a companion `PUT /v3/websites/events/{id}`,
  but its client-sent counts are ignored, so this MCP does **not** replicate it.

**RSVPs (`set_event_rsvps`).** The same PUT persists `rsvp_type` on an existing
invitation: `ATTENDING`, `DECLINED` and `NO_RESPONSE` all read back (live, Jan
2027, on a throwaway household). Zola stamps `rsvp_at` itself, but going back to
`NO_RESPONSE` leaves the last timestamp in place, so `rsvp_at` does not mean
"has replied". The guest's top-level `rsvp` stayed `NO_RESPONSE` throughout:
read `event_invitations[].rsvp_type`.

**Adding a guest to a household (`add_partner`).** A guest sent in the PUT
without a `guest_id` is created in that household. Tested live (Jan 2027) with
one `PARTNER`, with an invitation; `envelope_recipient` was recomputed to name
both. Adding a `CHILD` this way is untested. In both tests no other household
changed.

**Partial-update wipe risk (same family as §1).** Because the write replaces a
guest's whole `event_invitations` array, any guest-group write that sends
`event_invitations: []` will **wipe** that group's invitations.
`event-invitations.ts`, `update_guest_address` and `update_guest`
(`src/tools/guests.ts`) defend against this by re-fetching the directory and
preserving each guest's existing `event_invitations` (read-modify-write) before
writing back through `bulk/directory`. `add_guest` sets `event_invitations`
outright (from its `event_ids`, `[]` when none) because it *creates* brand-new
guests (nothing to preserve). Note the directory read returns the **flat** guest
shape above — not a `{ guest: {...} }` wrapper.

**Contact details (`update_guest`).** Directory guests carry `email_address`,
`mobile_phone` and `home_phone`, null when unset. Tested live (Jan 2027) on three
households, restoring each and comparing the whole directory after every write:

- **PRIMARY guest:** the PUT persists `email_address`, `mobile_phone`,
  `first_name` and `family_name`. Email and phone are stored verbatim: no
  reformatting of `(555) 555-0142`.
- **PARTNER and CHILD guests:** the PUT persists `first_name` and `family_name`, but it
  answers 2xx and silently drops `email_address` and
  `mobile_phone`; both read back null. `update_guest` refuses them before
  writing.
- **Clearing:** sending `email_address: null` on the PRIMARY guest clears it.
  `update_guest` does not expose this.
- **`envelope_recipient` is server-controlled here:** a different value sent in
  this PUT was ignored. Where the envelope had Zola's own wording (`A and B
  Surname`), renaming the PRIMARY or PARTNER guest made Zola recompute it. Where
  it looked hand-edited (`A Surname & …`, one household), renaming the PRIMARY
  guest left it alone, so it kept the old name. Renaming that household's CHILD,
  who is not named on it, left it alone too.
- Nothing else in the directory changed: every `event_invitations` entry, with
  its `id`, read back identical, as did every other household.

**Tags.** A guest's `tags` are the seating chart's "guest categories" in the iOS
app (chart settings → Edit guest categories), set from a seated guest's "Add a
tag". Nothing on zola.com's guest list shows them. Each element is
`{ "uuid", "name", "color" }`, all strings. Tested live (Jan 2027): an
`update_guest` email change on a tagged PRIMARY guest left the tag as it was.

`update_guest` re-reads the directory after the PUT and throws if a requested
value is not there, so an unsupported write fails instead of looking like a
success.

---

## 6. Creating a guest group rejects empty-string name parts (mobile-api)

`POST /v3/guestlists/groups` answers a bare `400 {"message":"Bad Request"}` —
no field named — when a guest carries `prefix: ""`, `middle_name: ""` or
`suffix: ""`. Bisected live (Nov 2026): the identical body minus those three
keys succeeds. Empty `email_address` / `mobile_phone` / `home_phone` are fine.
`add_guest` omits every unset optional field. The endpoint has also answered a
**200** carrying `{"code":500,"status":"error",…}` and created nothing (a body
with no `source` / `event_invitations` / `tags`), so `add_guest` treats any
response without `data.guest_group_id` as a failure.

---

## 7. Seating data is only on the seating chart (mobile-api)

Guests in the directory (`POST /v3/guestlists/directory/wedding-accounts/{id}`)
have no `uuid` and no `seating_chart_seat`. Seating a guest changes nothing in
that response (live, Jan 2027), so it cannot answer "who is unseated".

`GET /v3/seating-charts/{uuid}` can. Its `data.guest_list.guest_groups[].guests[]`
lists every guest on the chart, each with `seat_uuid`, `table_uuid`, `rsvp_type`
and a nested `guest` that holds the `uuid` `PUT /v3/seating-charts/seats` takes.

- Read RSVPs from `rsvp_type`. The nested `guest.rsvp` said `NO_RESPONSE` for
  guests who had replied.
- The nested `guest` also holds `email_address` and `phone_number`, so the tools
  drop it unless asked for `view: "full"`.
- The chart can hold fewer guests than the directory: it covers one event.

---

## 8. Event times are local times marked as UTC (mobile-api)

An event's `start_at` and `end_at` (and `event_start_date` in track-rsvps) end
in `Z` but hold the wall-clock time at the venue. Checked against the iOS app
(Jan 2027): `19:00:00Z` shows as 7 PM and `16:30:00Z` as 4:30 PM, on events whose
`timezone` is `America/New_York`. Do not convert them, and write them the same way.

`timezone` is no guide to the venue either: it was `America/New_York` on every
event, including ones in other time zones.

---

## Adding web-api support (future work)

To make `header_color` and `nav_font_color` writable through this MCP:

1. Extend `ZolaClient` with a parallel `requestWeb()` path that:
   - Sends the `usr` refresh JWT as a cookie instead of a Bearer header.
   - Fetches a CSRF token (likely via a GET that sets the `CSRF-TOKEN`
     cookie) and mirrors it into `x-csrf-token` on state-changing requests.
   - Maintains a cookie jar across requests in the same process.
2. Add a `update_website_customization_full` tool that wraps `POST
   /web-api/v1/websiteCustomization/update`, always sending the full state.
3. Either fold `header_color` / `nav_font_color` into the existing
   `update_website_customization` (preferred — single tool, smart routing) or
   keep them on a separate tool.

The web-api uses `us` (short JWT) and `usr` (long refresh JWT) cookies — both
issued by the same `mobile-api/v3/sessions/refresh` flow this MCP already
uses, so no new refresh logic is required.
