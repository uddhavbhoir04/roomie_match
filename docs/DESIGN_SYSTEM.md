# RoomieMatch — Design System

**Personality:** premium · modern · friendly · trustworthy · youthful.
Think "funded consumer startup", not "admin template". Warm cream canvas, one confident coral accent, a soft lavender supporting tone, lots of whitespace.

**Source of truth in code:** `apps/web/src/app/globals.css` (tokens) and `apps/web/src/components/ui/*` (shadcn primitives themed by those tokens). Never hard-code hex values in components — use the Tailwind utilities generated from tokens.

---

## 1. Colour

### 1.1 Brand palette

| Token (CSS var) | Tailwind utility | Hex | Role |
|---|---|---|---|
| `--rm-cream` | `bg-cream` | `#FFF9F4` | Primary page background |
| `--rm-sand` | `bg-sand` | `#F5F0EA` | Secondary background, tags, footer |
| `--rm-white` | `bg-card` / `bg-white` | `#FFFFFF` | Cards |
| `--rm-ink` | `text-ink` | `#20243A` | Primary text, dark sections |
| `--rm-ink-soft` | `text-ink-soft`, `text-muted-foreground` | `#646879` | Secondary/body-small text (AA) |
| `--rm-ink-subtle` | `text-ink-subtle` | `#73778A` | Brand secondary text — **large text & decoration only** |
| `--rm-coral` | `bg-coral`, `bg-primary` | `#FF7058` | Primary CTA fill, highlights |
| `--rm-coral-hover` | `bg-coral-hover` | `#FF5F45` | CTA hover |
| `--rm-coral-ink` | `text-coral-ink` | `#C9452F` | Coral used **as text** (eyebrows, links) |
| `--rm-coral-tint` | `bg-coral-tint` | `#FFE6E0` | Icon tiles, soft backgrounds |
| `--rm-lavender` | `bg-lavender` | `#B9A7F5` | Secondary accent fill |
| `--rm-lavender-ink` | `text-lavender-ink` | `#5B47C4` | Lavender used as text, focus ring |
| `--rm-lavender-tint` | `bg-lavender-tint` | `#EFEAFD` | Badges, info notices |
| `--rm-green` | `bg-green`, `bg-success` | `#279B72` | Success fill, check icons |
| `--rm-green-ink` | `text-green-ink` | `#1E7F5C` | Success text |
| `--rm-green-tint` | `bg-green-tint` | `#E3F4EC` | Success backgrounds |
| `--rm-line` | `border-border` | `#EBE4DC` | Hairline borders |

### 1.2 Semantic mapping (shadcn)

`--background → cream`, `--foreground → ink`, `--primary → coral`, `--primary-foreground → ink`, `--secondary/--muted → sand`, `--muted-foreground → ink-soft`, `--accent → lavender-tint`, `--ring → lavender-ink`, `--border → line`, `--card → white`.

### 1.3 Accessibility decisions (measured contrast)

| Pair | Ratio | Decision |
|---|---|---|
| White on coral `#FF7058` | 2.72 : 1 ❌ | **Not used.** Fails AA even for large text. |
| Ink `#20243A` on coral | 5.61 : 1 ✅ | **CTA text is ink on coral.** |
| `#73778A` on cream | 4.25 : 1 ⚠️ | Below AA for body text → reserved for large/decorative text. |
| `#646879` on cream / sand | 5.29 / 4.88 : 1 ✅ | Used for all secondary body text (`muted-foreground`). |
| `#C9452F` on cream | 4.60 : 1 ✅ | Coral-as-text variant. |
| `#279B72` on white | 3.49 : 1 ⚠️ | Icons/fills only; text uses `#1E7F5C` (4.95 : 1). |
| `#5B47C4` on white | 6.68 : 1 ✅ | Lavender-as-text, focus ring. |
| Ink on cream | 14.63 : 1 ✅ | Primary text. |

### 1.4 Usage rules
- **One coral moment per view.** Coral is for the primary action and a single highlight word — not decoration everywhere.
- Lavender supports (badges, info, icons); it never competes with coral for attention.
- Green only means "good / compatible / success".
- The single dark section (Trust & Safety, `bg-ink`) creates rhythm and signals seriousness.
- No gradients except a subtle image scrim on photo cards; no glassmorphism except the sticky header's light blur.

## 2. Typography

| Role | Font | Weight | Size (mobile → desktop) | Utility |
|---|---|---|---|---|
| Display (H1) | Plus Jakarta Sans | 800 | 40 → 60 px, leading 1.05 | `font-heading text-[2.5rem] lg:text-[3.75rem]` |
| Section title (H2) | Plus Jakarta Sans | 700 | 30 → 44 px, leading 1.1 | `text-3xl sm:text-4xl md:text-[2.75rem]` |
| Card title (H3) | Plus Jakarta Sans | 700 | 18–20 px | `text-lg` / `text-xl` |
| Eyebrow | Inter | 600, uppercase, tracking-wide | 14 px | `text-sm font-semibold uppercase text-coral-ink` |
| Lead | Inter | 400 | 18 → 20 px | `text-lg sm:text-xl text-muted-foreground` |
| Body | Inter | 400 | 16 px, leading 1.625 | `leading-relaxed` |
| Small / meta | Inter | 500 | 12–14 px | `text-xs` / `text-sm` |

- Fonts loaded with `next/font/google` (self-hosted, `display: swap`, no layout shift). CSS variables: `--font-jakarta` → `font-heading`, `--font-inter` → `font-sans`.
- Headings use `text-balance`; paragraphs use `text-wrap: pretty`.
- Never go below 12 px. Body copy never below 16 px on mobile.

## 3. Spacing & layout

- 4 px base grid (Tailwind default scale). Common steps: 4, 8, 12, 16, 20, 24, 32, 40, 56.
- **Container:** `container-page` utility → max-width 76 rem (1216 px), side padding 16 / 24 / 32 px (mobile / sm / lg).
- **Section rhythm:** `section-y` utility → 72 px vertical padding on mobile, 104 px from `md`.
- Section heading → content gap: 48–56 px (`mt-12` / `mt-14`).
- Grid gaps: 16–20 px for cards; 32–40 px for text columns.
- Breakpoints: Tailwind defaults (`sm 640`, `md 768`, `lg 1024`, `xl 1280`). Design at 375 px first.
- Sticky header height: `--header-height` (68 px); `scroll-padding-top` accounts for it so anchors aren't hidden.

## 4. Radius

| Token | Value | Use |
|---|---|---|
| `--radius` (`rounded-lg`) | 16 px | Inputs, small cards |
| `rounded-2xl` | 24 px | Icon tiles, tag groups |
| `rounded-3xl` | 32 px | Content cards |
| `rounded-[2rem]` | 32 px | Feature panels, CTA banner |
| `rounded-full` | pill | Buttons, badges, tags, avatars |

## 5. Elevation

| Token | Value | Use |
|---|---|---|
| `shadow-soft` | `0 1px 2px rgb(32 36 58/.04), 0 4px 16px rgb(32 36 58/.05)` | Resting cards, primary button |
| `shadow-lift` | `0 2px 4px rgb(32 36 58/.04), 0 16px 40px rgb(32 36 58/.09)` | Hover, feature panels, floating chips |

Cards combine `shadow-soft` with a 1 px `ring-ink/5` instead of borders → crisp edges with minimal lines.

## 6. Motion

- Library: **Motion** (`motion/react`, Framer Motion's successor package).
- One shared entrance: `components/motion/fade-in.tsx` — fade + 16 px rise, 500 ms, `ease [0.22, 1, 0.36, 1]`, once per element, small stagger (≤ 60 ms) between siblings.
- Hero visual: one-time staggered entrance (≤ 700 ms). No looping animations.
- Hover: 200–300 ms colour/shadow transitions; cards lift 4 px.
- **`prefers-reduced-motion`** disables entrance animations and smooth scrolling.

## 7. Iconography

- **Lucide** icons, 16–20 px, 2 px stroke, `aria-hidden` when decorative.
- Placed in 44 px rounded-2xl tiles with tinted backgrounds (`bg-coral-tint text-coral-ink`, `bg-lavender-tint text-lavender-ink`).
- Brand glyphs (Instagram, LinkedIn) are local SVG components in `components/layout/social-icons.tsx` (Lucide no longer ships brand icons).

## 8. Components

| Component | Location | Notes |
|---|---|---|
| Button | `ui/button.tsx` | Pill shape. Variants: `default` (coral + ink text), `dark` (ink), `outline`, `secondary`, `ghost`, `link`. Sizes: `sm`, `default`, `lg` (44 px), `xl` (52 px — primary CTAs), `icon-*`. |
| Badge | `ui/badge.tsx` | Added brand variants: `coral`, `lavender`, `success`, `sand`. "Demo profile" and "Planned" labels use badges. |
| Accordion | `ui/accordion.tsx` | FAQ. Single-open, collapsible, keyboard accessible (Radix). |
| Sheet | `ui/sheet.tsx` | Mobile navigation drawer (focus-trapped, Esc to close). |
| Card, Separator | `ui/` | Available for app screens (Phase 2+). |
| SectionHeading | `landing/section-heading.tsx` | Eyebrow + H2 + lead, centred or left. |
| RoommateCard | `roommate/roommate-card.tsx` | Avatar, demo badge, name/age, occupation, compatibility ring, area, budget, sleep, cleaning, tags. Typed by `DemoRoommateProfile`. |
| CompatibilityRing | `roommate/compatibility-ring.tsx` | SVG ring; green ≥ 85, coral ≥ 75, lavender below. Has `role="img"` + label. |
| LifestyleTag | `roommate/lifestyle-tag.tsx` | Sand pill, 12 px. |
| SiteHeader / MobileNav / SiteFooter / Logo | `layout/` | Shared chrome. |
| SimplePage / ComingSoon | `layout/` | Secondary pages and honest "coming soon" states. |
| FadeIn | `motion/fade-in.tsx` | The only animation wrapper. |

## 9. Content & voice

- Speak like a helpful friend who has lived in Mumbai flats: warm, direct, a little witty. "Ten guests. On a weeknight. Again."
- Indian context: ₹, "11-month agreement", "flatmate", locality names, vegetarian/eggetarian.
- **Honesty rules:** never imply demo profiles are real users; label unbuilt features "Planned" / "Coming soon"; never claim verification, safety or matching guarantees that don't exist.
- Numbers: `₹18k – ₹22k` in compact UI, `₹18,000` in forms (`lib/format.ts`).

## 10. Accessibility checklist

- Semantic landmarks: `header`, `nav[aria-label]`, `main#main`, `footer`; one `h1` per page; sections labelled by their `h2`.
- "Skip to content" link as the first focusable element.
- Visible focus rings (`ring-3 ring-ring/50`, lavender-ink).
- Touch targets ≥ 44 px for primary actions.
- Decorative visuals `aria-hidden`; the hero preview has a descriptive `role="img"` label.
- External links announce "opens in a new tab".
- Colour is never the only signal (importance levels have labels; compatibility ring has a number).

## 11. Do / Don't

| Do | Don't |
|---|---|
| Use tokens and utilities (`bg-coral`, `text-ink-soft`) | Hard-code hex values in components |
| Keep one primary CTA per viewport | Stack multiple coral buttons side by side |
| Use whitespace to separate sections | Add borders and dividers everywhere |
| Use real UI (cards, chips) as illustration | Use generic stock photos of "happy roommates" |
| Animate once, subtly | Loop, bounce or parallax |
| Write honest, specific microcopy | Promise "100% verified" or "perfect match" |
