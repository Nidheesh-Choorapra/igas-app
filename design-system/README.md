Iga's Makeover is a bridal makeup studio in Kerala offering makeup, hair styling and saree draping. The brand is **emerald and champagne gold**, taken straight from the emblem, set on near-black (dark theme) or ivory (light theme). It should feel like a couture invitation: quiet, generous with space, precise in detail. It should never feel like a generic salon template.

There are two surfaces, and both use this system:

- **The website** (public). Portfolio, services, testimonials, about, and contact through Instagram and email.
- **The studio app** (private, an installable PWA for one admin). Calendar, bookings, clients, agreements and payments.

## Content fundamentals

- **Voice.** Warm, assured and unhurried. The studio speaks as "we" and addresses the client as "you". Write the way a trusted artist talks to a bride, not the way an advert shouts.
- **Casing.** Headings are sentence case in `display` styles ("Your day, your way"). Eyebrows and buttons are UPPERCASE in `eyebrow` and `button`. The name is always written **Iga's Makeover**, with a straight or curly apostrophe and never "Igas".
- **No phone numbers, anywhere.** Not in the footer, the PDFs or the metadata. Contact means Instagram DM and email only.
- **No emoji** on either surface. No exclamation marks in headlines.
- **Services use the studio's own words.** Use *Makeup*, *Hair styling* and *Saree draping*. Combinations join with " + " ("Makeup + Hair + Saree"). Counts use "×" ("Makeup + Hair × 4").
- **Categories** are exactly *Bridal*, *Groom*, *Guest* and *Model shoot*.
- **Money** is rupees with Indian grouping: "₹1,25,000". In the app, always label the advance "non-refundable".
- Example copy: hero "Grace, made to last". Intro: "Every look begins with a conversation about you, your family and the light you'll be married in."

## Color

- `bg` is the page. `surface` is cards and sheets. `surface-raised` is hover and selected states. Divide with `line` hairlines rather than shadows.
- Put `ink` on all three grounds, and `ink-muted` for secondary text. Never use gold for paragraphs.
- **Emerald carries the brand.** Use `emerald-900` full-bleed bands with `on-emerald` text. Use `emerald-950` wherever the emblem image sits, because it matches the logo's own ground. `emerald` is for links and active navigation.
- **Gold is the jewellery: a little goes a long way.** Use `gold` for 1px rules, ornaments, the primary button in the dark theme and display text 24px or larger. Use `gold-text` for small gold labels and prices. Use `gold-soft` for selected chips.
- **Primary button:** `gold` fill with `on-gold` text in the dark theme, and `emerald-900` fill with `on-emerald` text in the light theme.
- **Booking status** (calendar, lists, badges) always shows a **shape plus a word**, never colour alone:

| Status | Token | Mark | Meaning |
|---|---|---|---|
| Lead | `status-lead` | hollow dashed ring | Enquiry logged, nothing paid |
| Advance paid | `status-advance` | half-filled disc | Non-refundable advance received, slot held |
| Confirmed | `status-confirmed` | solid disc | Agreement signed |
| Completed | `status-done` | check | Work done, balance settled |
| Cancelled | `status-cancelled` | cross | Cancelled; title struck through |

- Focus is a 2px solid `focus` ring with a 2px offset on every interactive element.

## Type

- **Cormorant Garamond** (`display`, Google Fonts, weights 300/400/500 plus italic) is for headlines, names and testimonials. Use `display-xl` for the hero only, `display-l` for section openers, `heading-1` and `heading-2` for titles, and `quote` for testimonials.
- **Cinzel** (`caps`, Google Fonts, weight 500) echoes the emblem's lettering. It is used only in `wordmark` and `eyebrow`. Never set a sentence in Cinzel.
- **Jost** (`sans`, Google Fonts, weights 300/400/500) is for running text and all app UI. Use `body-l` for website intros, `body` as the default, `ui` for app controls and tables, `label` for form labels and `button` for buttons.
- An eyebrow sits between two short `gold` hairlines (24px each, `space-3` gap), the way the tagline sits under the emblem.
- On phones, step display sizes down: `display-xl` becomes 52px and `display-l` becomes 40px.

## Space, shape and layout

- Spacing steps are `space-1` to `space-30`. Website sections breathe at `space-30` on desktop and `space-18` on phone. The side gutter is `space-4` on phone.
- Radii are tailored: `radius-sm` for controls, `radius-md` for cards, `radius-pill` only for badges and chips. Portfolio and portrait images use **arched frames** (`radius-arch` on the top corners only). This is the brand's signature shape.
- The website uses an asymmetric editorial grid: images overlap section edges, and text columns are 560px at most.
- The studio app is mobile-first. It has a bottom tab bar on phones (Calendar, Bookings, New, Clients, Settings), a left rail on desktop and sheets for detail views.

## Imagery and motion

- Use real work photography only, in warm natural light. Never use stock brides. Show full looks: makeup, hair and drape together.
- Overlays are flat `emerald-950` at 40–60% opacity. No coloured gradients.
- Motion is slow and graceful: 500–700ms ease-out fades and 12px rises as sections enter. No bounces, parallax gimmicks or auto-playing carousels. Respect `prefers-reduced-motion`.

## Iconography

- Use thin line icons with a 1.25px stroke and round caps, drawn in `ink-muted` or `gold`. *Substitute:* the studio has no icon set of its own, so Lucide-style outlines are used until one is drawn.
- The botanical sprig and the hair-line flourish belong to the emblem. Don't redraw them as decoration.
- Use the emblem image (Logos group) whole and on `emerald-950`. In the nav bar and app header, use `wordmark` type instead of the emblem.

## The agreement

- The agreement is written between **Iga's Makeover** (the artist) and the named client. It covers the event date, location, services, total, the non-refundable advance received and the balance due on the day of work.
- The client signs online with their typed name and a drawn signature. They see only a thank-you message afterwards. The studio gets notified and downloads the PDF to share manually.
- The PDF uses `wordmark` in its header, `body` for clauses and gold hairlines between sections. Like everything else, it carries no phone number.
