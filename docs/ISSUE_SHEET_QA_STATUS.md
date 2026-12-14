# Issues on WYA — QA tracking (Canva sheet)

**Source:** [Canva — Issue Sheet](https://www.canva.com/design/DAHFgOQCq6Q/uwEOmi-LXaQM3T19AND7cg/edit)

**Rule:** Column **F** (e.g. “13th–19th Sept” notes) is **not edited** — it stays the historical tester marking (`Not Done`, etc.).

**QA column:** Use **column H** (`QA / Dev — Dec 2025`) on the Canva table. Record **`Fixed`**, **`Partial`**, or **`Not fixed`** plus the date or build (e.g. `Fixed 2025-12-14`). Use the checklists below before upgrading **Partial** → **Fixed**.

---

## Summary table

| Row | Issue (summary) | Col F (leave as-is) | Col H — Dev status | Notes |
|-----|-----------------|---------------------|-------------------|--------|
| 3 | Sponsor logo linked to event | Not Done | Fixed | Admin attach + logos on event detail popup & `/events/:id` sponsors section. |
| 4 | Ibiza / venue mapping | Not Done | Partial | Pin resolver prefers map coords; Ibiza backfill in migration. See checklist §4. |
| 6 | Organizer input | Not Done | Fixed | Admin create-event organizer search. |
| 8 | Sponsor space | Not Done | Partial | `/sponsors` when signed in on web. See checklist §8. |
| 10 | Request event (attendee) | Not fully Done | Partial | `/request-event` 4-step flow. See checklist §10. |
| 11 | Discover → member profiles | Not Done | Fixed | Avatar / @username → `/users/:id` when signed in. |
| 12 | Crop when posting | Not Done | Fixed | Center crop 4:5 on story/post image upload. |
| 14 | Carousel motion | Not Done | Partial | Reduced-motion + slower default scroll. See checklist §14. |
| 16 | Event tag on create story | TBC | Fixed | Event picker on create story when not on event page. |
| 18 | Delete account | (open notes) | Partial | Deactivate vs delete copy. See checklist §18. |
| 20 | What to expect not showing | (blank) | Fixed | `what_to_expect` column + UI + backfill migration. |
| 21 | Ticket tiers not all showing | (blank) | Fixed | Tiers on event popup & event page. |
| 22 | Description repeats twice | (blank) | Partial | Dedupe on event page + popup; see checklist §22. |
| 23 | Chat illegible (light) | (blank) | Fixed | Message bubble contrast in light theme. |

---

## QA checklists (Partial rows only)

**How to use:** Run every step. **Pass** = matches expected. **Fail** = note browser/device, screenshot, URL. If all steps pass, set col **H** to `Fixed` and date. If any fail, leave `Partial` or `Not fixed` and paste failures into col **H** or **I** (notes).

### §4 — Row 4: Ibiza / venue mapping

| # | Steps | Pass? | Expected |
|---|--------|-------|----------|
| 4.1 | Admin → open an event whose location contains **Ibiza** → confirm map pin on Lavington Mall area (James Gichuru / Lavington). | ☐ | Pin matches real venue, not Westlands/other. |
| 4.2 | Consumer **Events** → open same event → **Show map** in detail popup → compare to Google Maps. | ☐ | Same pin as admin / real venue. |
| 4.3 | For **each** venue on QA’s “wrong map” list: repeat 4.1–4.2 with event name + URL. | ☐ | All listed venues correct **or** new bugs filed with event ID. |
| 4.4 | Create test event: pick location from venue search, **do not** move pin → publish → view map. | ☐ | Pin matches picker. |
| 4.5 | Edit test event: **drag pin** to new spot → save → view map. | ☐ | Pin uses saved coords (not overridden by wrong catalog). |

**Col H if all pass:** `Fixed` + date. **If 4.3 incomplete:** stay `Partial` until list is exhausted.

**QA deliverable for dev:** Table with columns `Event ID | Title | Location text | Expected area | Screenshot | Pass/Fail`.

---

### §8 — Row 8: Sponsor space

| # | Steps | Pass? | Expected |
|---|--------|-------|----------|
| 8.1 | Signed **out** → visit `https://www.wya254.org/sponsors` | ☐ | Login prompt or redirect to login (not broken 404). |
| 8.2 | Signed **in** (consumer account) → `/sponsors` | ☐ | Sponsor listing loads; no “app only” blocker. |
| 8.3 | Open a sponsor zone `/sponsors/:id` from an event’s “All sponsors” link | ☐ | Zone page loads with logo/branding. |
| 8.4 | Event with sponsors in admin → consumer event detail | ☐ | Sponsor logos visible; link to sponsor site works if set. |

**Col H if all pass:** `Fixed` + date.

---

### §10 — Row 10: Request event (attendee UX)

| # | Steps | Pass? | Expected |
|---|--------|-------|----------|
| 10.1 | Signed in → Nav → **Request event** (or `/request-event`) | ☐ | Lands on Step 1 of 4; dark + light theme readable. |
| 10.2 | Complete **Concept** (title, category, description) → **Next** | ☐ | Validation clear; no silent failure. |
| 10.3 | **Logistics** (date, location, attendees) → **Next** | ☐ | Date/location usable on mobile width. |
| 10.4 | **Collaboration** → **Next** → **Review** | ☐ | Review shows same data as entered. |
| 10.5 | Submit proposal | ☐ | Success message; not stuck on spinner. |
| 10.6 | Admin → proposals queue | ☐ | New proposal appears with correct title/contact. |
| 10.7 | Signed out → try submit | ☐ | Sensible login CTA (no cryptic error). |

**Col H if all pass:** `Fixed` + date. **On fail:** Record step # + what was confusing (wording for col I).

---

### §14 — Row 14: Carousel motion (home categories)

| # | Steps | Pass? | Expected |
|---|--------|-------|----------|
| 14.1 | **Desktop** → Home → “Browse by category” carousel | ☐ | Scroll/drag works; not nauseatingly fast; categories clickable. |
| 14.2 | **Mobile** (or narrow viewport) → same section | ☐ | Touch drag works; no stuck/jumpy loop. |
| 14.3 | Enable OS **Reduce motion** → reload Home | ☐ | Auto-spin minimized/stopped; still usable. |
| 14.4 | Click a category card | ☐ | Navigates to `/events?category=…` with filter applied. |

**Col H if all pass:** `Fixed` + date.

---

### §18 — Row 18: Delete / deactivate account

| # | Steps | Pass? | Expected |
|---|--------|-------|----------|
| 18.1 | **Settings** → Account deactivation section | ☐ | Copy states deactivate ≠ permanent delete; support path mentioned. |
| 18.2 | **Deactivate** → confirm | ☐ | Signed out; landing or home; no still-logged-in shell. |
| 18.3 | Try login with **same** account | ☐ | Reactivation prompt or normal login; not broken onboarding loop. |
| 18.4 | Login with **different** account (if available) | ☐ | Opens correct account, not previous session bleed. |
| 18.5 | Trigger **reauth / confirm identity** email (if exposed in product) | ☐ | Email arrives; link works **or** fail documented for Resend/Supabase. |
| 18.6 | Admin **hard delete** (if QA has admin) | ☐ | Documented as separate from user deactivate; only via admin/support. |

**Col H if 18.1–18.4 pass:** can mark `Partial → Fixed` for **consumer** scope. **18.5 fail:** keep `Partial`, note email in col I. Full **delete** for users may remain support-only by design.

---

### §22 — Row 22: Event description repeats twice

| # | Steps | Pass? | Expected |
|---|--------|-------|----------|
| 22.1 | Pick event QA reported as duplicate → `/events/:id` **About** section | ☐ | Description appears **once** (no back-to-back duplicate blocks). |
| 22.2 | Same event → **Events** browse → open **detail popup** → About | ☐ | Same single description. |
| 22.3 | Event with intentionally long multi-paragraph description | ☐ | All **distinct** paragraphs still show (dedupe only removes identical repeats). |

**Col H if all pass:** `Fixed` + date.

---

## Recording results on Canva

1. Do **not** edit column **F**.
2. Column **H:** status + date, e.g. `Fixed 2025-12-14` or `Partial — 4.3 pending venue list`.
3. Column **I** (optional): paste failed step IDs and screenshots links.

This file is the canonical checklist; mirror outcomes on the sheet so stakeholders see the same status.