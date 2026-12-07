# Iga's Makeover Studio App — Build Spec

Dec 7, 2026 · @Harikrishna B

## Overview

The studio app is a private, installable web app (PWA) for one admin to manage bookings for Iga's Makeover: a calendar of work, booking records with service combinations, client details, online agreements and manual payment records, with push notifications on her phone.

- **Users:** one admin (the artist). Clients never log in. They only open a one-time agreement link.
- **Services:** Makeup, Hair styling and Saree draping, sold alone or combined, each combination with a head count (for example, Makeup + Hair + Saree × 4).
- **Categories:** Bridal, Groom, Guest and Model shoot.
- **Payments:** recorded by hand (UPI, cash or bank transfer). There is no payment gateway. The advance is non-refundable, and the balance is due on the day of work.
- **Stack:** Next.js (App Router) with TypeScript for UI and API in one app, MongoDB, Docker, self-hosted on your own server. Web Push uses VAPID keys and a service worker.
- **Look:** the Iga's Makeover design system (tokens.json and tokens.css, README), dark and light themes.
- **Out of scope for now:** the public website, online payments and multiple staff accounts.

## Screens

The app has nine admin screens behind login, plus one public page for the client. Phones get a bottom tab bar (Calendar, Bookings, New, Clients, Settings), and desktop gets a left rail. Screens marked *designed* are in the Website & Studio App canvas; the rest still need designs.

| Screen | Route | Shows | Actions | Design |
| --- | --- | --- | --- | --- |
| Login | `/login` | Email and password, "keep me signed in" | Sign in, reset password by email | To do |
| Calendar | `/app` | Month grid with a status mark per booking (hollow dashed ring = Lead, half disc = Advance paid, solid disc = Confirmed, check = Completed); legend; the selected day's bookings below; bell with unread count | Change month, pick a day, open a booking, open notifications, new booking | Designed |
| Bookings list | `/app/bookings` | All bookings, newest event date first: client, date, category, persons, status, balance due | Filter by status, category or month; search by client name; open a booking | To do |
| New / edit booking | `/app/bookings/new`, `/app/bookings/[id]/edit` | Status; client (pick an existing one or add new); category; date; ready-by time; location and map link; service lines (Makeup / Hair / Saree toggles + head count); totals of persons and of each service; total amount, advance, payment mode, date and reference; balance (calculated); notes; "create agreement link" toggle | Add or remove service lines, save, cancel | Designed |
| Booking detail | `/app/bookings/[id]` | Header (client, category, persons, date, ready-by, location); status stepper; service lines and totals; payments list with balance; agreement card (not sent / link sent / signed); client contact; notes | Edit, change status, record a payment, create or copy the agreement link, download the signed PDF, cancel the booking | Designed |
| Clients list | `/app/clients` | Name, Instagram, email, number of bookings, next booking date | Search, add client, open client | To do |
| Client detail | `/app/clients/[id]` | Contact details, address, all bookings with status | Edit client, new booking for this client | To do |
| Notifications | `/app/notifications` | Newest first: agreement signed, upcoming work, balance due today, new lead logged | Mark all read, open the related booking | To do (designed as a drop-down on Calendar) |
| Settings | `/app/settings` | Studio name and address (used in the agreement), agreement clauses, reminder timings, push on or off for this device, theme, password | Save, test notification | To do |
| Client signing page | `/sign/[token]` (public) | Agreement for this booking: parties, booking details, service lines, fees, terms; typed name, signature pad, agree tick | Sign; afterwards only a thank-you message, no copy of the agreement | Designed |

## Data model

Six MongoDB collections hold everything. Service lines and payments are embedded in the booking, because they are always read with it. Money is stored as whole rupees (integers), and times as UTC with the studio time zone `Asia/Kolkata` for display.

**clients**

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId |  |
| `name` | string | Required |
| `phone` | string | Optional, admin-only, never shown publicly |
| `instagram` | string | Optional, without the @ |
| `email` | string | Optional |
| `address` | string | Used in the agreement |
| `notes` | string |  |
| `createdAt`, `updatedAt` | date |  |

**bookings**

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId |  |
| `ref` | string | Human reference, e.g. IM-2612-014 (year-month-sequence) |
| `clientId` | ObjectId | → clients |
| `status` | enum | `lead`, `advance`, `confirmed`, `completed`, `cancelled` |
| `category` | enum | `bridal`, `groom`, `guest`, `model_shoot` |
| `eventDate` | date | Day of work |
| `readyBy` | string | Time of completion, "HH:mm" |
| `location` | string | Venue |
| `mapUrl` | string | Optional |
| `serviceLines` | array | `{makeup: bool, hair: bool, saree: bool, count: int ≥ 1}`, at least one service true per line |
| `persons` | int | Sum of line counts, calculated on save |
| `totalAmount` | int | ₹ |
| `payments` | array | `{kind: 'advance' \| 'balance' \| 'other', amount: int, mode: 'upi' \| 'cash' \| 'bank', paidOn: date, reference: string}` |
| `balanceDue` | int | `totalAmount` minus the sum of payments, calculated on save |
| `notes` | string |  |
| `cancelledReason` | string | Set when cancelled |
| `createdAt`, `updatedAt` | date |  |

**agreements**

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId |  |
| `bookingId` | ObjectId | → bookings, one active agreement per booking |
| `tokenHash` | string | SHA-256 of the link token; the raw token lives only in the link |
| `snapshot` | object | Frozen copy of parties, booking details, lines, fees and clause text at the moment the link is created |
| `status` | enum | `sent`, `signed`, `revoked` |
| `expiresAt` | date | Default 14 days after creation |
| `signedName` | string | Typed by the client |
| `signatureSvg` | string | Drawn signature as SVG path data |
| `signedAt`, `signerIp`, `signerUserAgent` | date, string, string | Audit trail |
| `pdfPath` | string | Stored PDF of the signed agreement |

**notifications**: `_id`, `type` (`agreement_signed`, `upcoming_work`, `balance_due`, `lead_created`), `bookingId`, `title`, `body`, `readAt`, `createdAt`.

**push\_subscriptions**: `_id`, `endpoint`, `keys.p256dh`, `keys.auth`, `deviceLabel`, `createdAt`, `lastSuccessAt`. Remove a subscription when the push service answers 404 or 410.

**settings** (a single document): `studioName`, `studioAddress`, `agreementClauses` (ordered list of text), `reminders` (`dayBeforeAt: "19:00"`, `morningOfAt: "05:00"`), `socialLinks` (for later use by the website), `theme`, `admin.email`, `admin.passwordHash`.

Indexes: `bookings.eventDate`, `bookings.status`, `bookings.clientId`, `agreements.tokenHash` (unique), `clients.name` (text), `notifications.createdAt`.

## Booking status flow

A booking moves forward on its own when money or a signature arrives. The admin can also set any status by hand, and can cancel from any stage before Completed.

&#91;embedded content: booking status flow · 5 states\]

| Change | Happens automatically when | Rule |
| --- | --- | --- |
| Lead → Advance paid | A payment of kind `advance` is recorded | Advance amount must be more than 0 |
| Advance paid → Confirmed | The client signs the agreement | Can also be set by hand (for a paper agreement) |
| Confirmed → Completed | A payment brings `balanceDue` to 0 on or after the event date | Admin can mark Completed by hand with a balance still due; it then shows a "balance due" flag |
| Any → Cancelled | Never automatic | Reason required; the advance stays recorded (non-refundable); any agreement link is revoked; reminders stop |

Calendar colours follow the design system's status tokens, and every status is shown as a mark plus its word, never colour alone. Cancelled bookings are hidden from the calendar by default and shown struck through when the filter includes them.

## Agreement

The client signs through a private link that works once and expires after 14 days. She then sees only a thank-you message. The studio is notified and downloads the PDF to share it with her manually.

1. **Create the link.** From Booking detail, the admin taps Create agreement link. The server freezes a snapshot of the booking (parties, date, ready-by, location, service lines, total, advance received, balance) and the current clause text from Settings. It then generates a 32-byte random token, stores only its SHA-256 hash, and shows the link `/sign/<token>` with a Copy button. The admin sends it over Instagram, WhatsApp or email herself.
2. **Client opens it.** No login is needed. The page renders the snapshot, not the live booking, so later edits never change what she signs. An expired, revoked or already-signed token shows a polite "this link is no longer active" message.
3. **Client signs.** She types her full name, draws a signature, and ticks "I have read and agree to the terms, including that the advance is non-refundable". The Sign button stays disabled until all three are done.
4. **On submit,** the server records the typed name, signature SVG, timestamp, IP and user agent, marks the agreement signed, moves the booking to Confirmed, generates the PDF, and creates an `agreement_signed` notification with a push. The client sees: "Thank you, \[first name\]. We've received your signed agreement."
5. **Admin downloads** the PDF from Booking detail and shares it with the client herself.

**Changing a booking after the link is sent:** the old link is revoked and a new one is created from the new snapshot. Editing a booking with a signed agreement shows a warning that the signed PDF reflects the old details.

**PDF:** generated server-side from an HTML template with headless Chromium (Playwright), A4, using the design system's fonts. It has the wordmark header, gold hairlines between sections, the clauses in body text, then the signature image, typed name and signed date and time. It carries no phone number. Store it on disk under a non-public folder and serve it only to the logged-in admin.

**Draft clauses** (editable in Settings; have a lawyer review them before use):

1. The Artist will provide the services listed above on the date and at the location stated.
2. The advance of ₹\[advance\] secures the date and is non-refundable, including if the Client cancels or postpones.
3. The balance of ₹\[balance\] is to be paid in full on the day of work.
4. Any change to the number of persons or services must be agreed with the Artist in advance and may change the total.
5. The Client will make sure everyone is available at the location on time, so the work can be finished by the ready-by time.

## Notifications

Every notification is saved in the app (bell and Notifications screen) and also sent as a push to each subscribed device. Reminder times come from Settings and use `Asia/Kolkata`.

| Event | When | Push text (example) | Opens |
| --- | --- | --- | --- |
| Agreement signed | Immediately on signing | "Anjali R. signed the agreement. Download the PDF." | Booking detail |
| Work tomorrow | Day before, at 19:00 | "Tomorrow: Anjali R., Bridal, 14 persons, ready by 6:30 AM, Guruvayur" | Booking detail |
| Work today | Morning of, at 05:00 | "Today: Anjali R., ready by 6:30 AM. Balance ₹60,000 to collect." | Booking detail |
| Balance still due | Day after the work, at 10:00, if `balanceDue` > 0 | "Balance ₹60,000 from Anjali R. not recorded yet" | Booking detail |
| Lead waiting | 3 days after a Lead is created with no advance | "Meera K. is still a lead for 8 Dec. Follow up?" | Booking detail |
| Agreement link expiring | 2 days before expiry, if unsigned | "Anjali R. hasn't signed yet. Link expires in 2 days." | Booking detail |

- **Reminders only for active bookings:** skip `cancelled` and `completed`, and skip leads for the day-before and morning-of reminders.
- **Scheduler:** a job runner inside the app container (e.g. node-cron, or Agenda backed by MongoDB) checks every 5 minutes for due reminders. A `sentReminders` key per booking (for example `dayBefore:2026-12-11`) prevents duplicates after restarts.
- **Push setup:** generate VAPID keys once and keep them in environment variables. The service worker handles `push` (show the notification) and `notificationclick` (focus the app and open the URL in the payload). On iPhone, push only works after the app is added to the Home Screen (iOS 16.4 or later), so Settings should show a short "Add to Home Screen first" hint on iOS.
- **Test button:** Settings has a "Send test notification" button to confirm each device works.

## API routes

All routes live under `/api` as Next.js route handlers and return JSON. Everything except the `/api/sign` and `/api/auth/login` routes requires the admin session. Validate every body with a shared schema (e.g. Zod) used by both the forms and the server.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login` | Sign in; sets an httpOnly session cookie |
| POST | `/api/auth/logout` | Sign out |
| POST | `/api/auth/password` | Change password |
| GET | `/api/calendar?month=2026-12` | Bookings in the month, slimmed for the grid (date, client name, status, readyBy) |
| GET | `/api/bookings?status=&category=&from=&to=&q=` | Bookings list with filters and paging |
| POST | `/api/bookings` | Create a booking (and a new client inline if needed) |
| GET | `/api/bookings/[id]` | Booking detail with client, payments and agreement state |
| PATCH | `/api/bookings/[id]` | Edit fields; recalculates `persons` and `balanceDue` |
| POST | `/api/bookings/[id]/status` | Change status (rules in Booking status flow) |
| POST | `/api/bookings/[id]/payments` | Record a payment |
| DELETE | `/api/bookings/[id]/payments/[paymentId]` | Remove a wrongly entered payment |
| POST | `/api/bookings/[id]/agreement` | Create (or replace) the agreement link; returns the URL once |
| DELETE | `/api/bookings/[id]/agreement` | Revoke the active link |
| GET | `/api/bookings/[id]/agreement/pdf` | Download the signed PDF |
| GET / POST | `/api/clients` | List and search, or create a client |
| GET / PATCH | `/api/clients/[id]` | Client detail with bookings, or edit |
| GET | `/api/notifications` | List, newest first, with unread count |
| POST | `/api/notifications/read` | Mark one or all as read |
| POST / DELETE | `/api/push/subscribe` | Save or remove this device's push subscription |
| POST | `/api/push/test` | Send a test push to all devices |
| GET / PATCH | `/api/settings` | Read or update settings |
| GET | `/api/sign/[token]` | Public: the agreement snapshot, or "not active" |
| POST | `/api/sign/[token]` | Public: submit name, signature and agreement; rate-limited |

## Auth, security and deployment

One admin account, a hardened public signing page, and a two-container Docker setup behind HTTPS cover it.

**Auth**

- One admin user, seeded from environment variables on first run. Password hashed with argon2id (or bcrypt, cost 12).
- Session: a signed, httpOnly, Secure, SameSite=Lax cookie (e.g. iron-session or Auth.js credentials) lasting 30 days, so the installed app stays signed in.
- Login rate limit: 5 attempts per 15 minutes per IP. Password reset by an emailed one-time link (needs an SMTP provider), or by a CLI script on the server if you'd rather skip email.

**Security**

- Next.js middleware protects every `/app` page and `/api` route except login and sign.
- Signing tokens: 32 random bytes, stored only as a SHA-256 hash, single use, 14-day expiry, revocable. `/api/sign` is rate-limited and replies the same way for wrong and expired tokens.
- Set `noindex` on all pages, and `Referrer-Policy: no-referrer` on the signing page so the token never leaks.
- Security headers: CSP, HSTS, X-Frame-Options DENY.
- PDFs and signatures are stored outside the public folder and served only through authenticated routes.
- Client data is personal data: keep it on your server, back it up encrypted, and don't log request bodies.

**Deployment**

- `docker-compose.yml` with two services: `app` (Next.js standalone build, Node 22, Chromium for PDFs) and `mongo` (MongoDB 7 with a named volume and auth enabled).
- A reverse proxy (Caddy or Nginx) provides HTTPS with Let's Encrypt. HTTPS is required for both the PWA install and Web Push.
- Environment variables: `MONGODB_URI`, `SESSION_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (first run only), `APP_URL`, `TZ=Asia/Kolkata`, SMTP settings if email is used.
- PWA: `manifest.webmanifest` (name "Iga's Makeover Studio", theme colour `#0f3b30`, background `#0a0d0c`, standalone display, icons at 192 and 512 px from the emblem, plus a maskable icon). The service worker caches the app shell for fast start and shows an "offline" screen when there's no connection. Data always comes from the server, with no offline editing.
- Backups: a nightly `mongodump` plus the PDF folder, compressed and encrypted, copied off the server (e.g. to S3), kept 30 days. Test a restore once before going live.

## Open decisions and milestones

Six decisions are still open; none blocks milestone 1.

- [ ] Final agreement clauses and studio address, reviewed by a lawyer
- [ ] Domain name and server (your AWS account or an on-prem box)
- [ ] Admin login email, and whether to set up email for password resets
- [ ] Keep the client phone field (admin-only) or drop it
- [ ] Reminder times: 19:00 the day before and 05:00 on the day, or others
- [ ] Designs for Login, Bookings list, Clients, Notifications and Settings

**Build milestones**, each one usable on its own:

1. **Foundation:** Next.js project, design tokens wired in, dark and light themes, login, MongoDB models, Docker compose, HTTPS deployment.
2. **Bookings core:** clients, new and edit booking with service lines, booking detail, bookings list, manual payments with balance, status changes.
3. **Calendar:** month view with status marks, legend and day list.
4. **Agreement:** link creation, public signing page, snapshot, PDF generation, revoke and replace.
5. **Notifications:** in-app list, Web Push subscription, service worker, the scheduler and its reminders, test button.
6. **PWA polish and launch:** manifest and icons, offline screen, iOS install hint, backups and a tested restore, then real data entry.
