# RoomieMatch — Product Requirements Document

| | |
|---|---|
| **Product** | RoomieMatch |
| **Tagline** | Find your space. Match your lifestyle. |
| **Launch market** | Mumbai, India (Andheri, Powai, Bandra, Thane, Navi Mumbai) |
| **Document owner** | Product |
| **Status** | Phase 1 — Foundation (v0.1) |
| **Last updated** | 30 Nov 2026 |

---

## 1. Product vision

Make sharing a home in India feel comfortable by matching people on **how they live**, not just on rent and location.

In three years RoomieMatch should be the default way young professionals and students in Indian metros find a flatmate: a trusted, verified, lifestyle-first platform where a "match" means you can actually live together for an 11-month agreement and beyond.

## 2. Problem statement

People in Indian metros sign **11-month rental agreements** with flatmates they barely know. Roommate searches happen in WhatsApp groups, Facebook groups, brokers and listing portals that only capture rent, location and gender. The things that actually cause conflict surface after move-in:

| Conflict | Example |
|---|---|
| Sleep schedules | One sleeps at 11 PM, the other games until 2 AM. |
| Cleanliness | One cleans daily, the other leaves dishes for days. |
| Smoking / drinking | A non-smoker moves in with a balcony smoker. |
| Guests & parties | Unannounced weeknight parties vs. a quiet-home person. |
| Privacy | Frequent overnight guests vs. someone who values privacy. |
| Budgets | Disagreements over the cook, maid, Wi-Fi and AC bills. |
| Food | Vegetarian kitchen expectations vs. non-veg cooking. |

**Consequences:** stress, broken friendships, lost deposits, people moving out mid-agreement and repeating an expensive, exhausting search.

## 3. Proposed solution

A **lifestyle-based roommate matching platform** with a familiar like/pass discovery experience:

1. Users build a profile with basics (budget, areas, move-in date, occupation).
2. Users describe **their own lifestyle** (sleep/wake times, cleaning, smoking, drinking, diet, pets, guests, parties, work schedule, privacy, noise, hobbies).
3. Users state **what they want in a roommate**, marking each preference as **Flexible**, **Important** or **Non-negotiable**.
4. RoomieMatch filters out non-negotiable conflicts and ranks the rest by a transparent compatibility score.
5. Mutual likes create a **match** → chat → identity verification → safe first meeting → property visit → decision.

## 4. Target audience

| Segment | Why they need it |
|---|---|
| IT professionals (Powai, Andheri East, Thane) | Relocating for jobs; long hours, hybrid schedules; need someone with compatible routines. |
| Working professionals | Want to split rent in good areas without living with strangers who clash with their habits. |
| College students | First time away from home; tight budgets; need safe, compatible flatmates near campus. |
| People relocating to Mumbai | No local network; vulnerable to brokers and scams; need trust signals. |
| People with a flat and an empty room | Need a compatible person to fill a room quickly. |

## 5. User personas

### Persona 1 — Ananya, the relocating IT professional
- **26, Software engineer**, moving from Pune to Powai for a new job.
- Budget ₹18–22k for a room; hybrid work (3 days office).
- Sleeps by 11 PM, gym at 6:30 AM, vegetarian, non-smoker.
- **Pain:** Doesn't know anyone in Mumbai; WhatsApp groups feel unsafe; worried about late-night noise.
- **Goal:** A verified, quiet, vegetarian-friendly flatmate within 20 minutes of Hiranandani.
- **Non-negotiables:** No smoking indoors; female roommate.

### Persona 2 — Rahul, the postgraduate student
- **23, MBA student** near Andheri West.
- Budget ₹10–14k; irregular hours during exams; social but respects quiet hours.
- **Pain:** Budget is tight; previous flatmate never paid utilities on time.
- **Goal:** Someone with a similar budget and clear expectations on shared costs.
- **Non-negotiables:** Budget overlap; must be OK with occasional study groups at home.

### Persona 3 — Meera, the Bandra creative with a spare room
- **29, Content strategist**, holds a 2BHK lease in Bandra West and needs a flatmate.
- Has a cat; works from home; likes hosting small dinners on weekends.
- **Pain:** Applicants ghost after seeing the cat; past flatmate hated weekend guests.
- **Goal:** A pet-friendly, social-but-tidy flatmate who can move in within a month.
- **Non-negotiables:** Pet-friendly; cleaning at least every few days.

### Persona 4 — Sandeep, the budget-conscious commuter
- **27, Operations analyst**, works in BKC, considering Thane / Navi Mumbai for lower rent.
- Budget ₹9–13k; early riser for the commute; eggetarian; teetotaler.
- **Pain:** Doesn't want to discover after moving that the flatmate parties every Friday.
- **Goal:** Low-drama, early-to-bed flatmate near a station.
- **Non-negotiables:** No parties at home; budget under ₹13k.

## 6. Core features

| # | Feature | Description | Phase |
|---|---|---|---|
| F1 | Marketing site | Landing page explaining value, safety and FAQ. | **1 (done)** |
| F2 | Signup & login | Email + password with optional Indian mobile; JWT access tokens + rotating refresh sessions (implemented, Phase 2A). Phone OTP later. | 2A ✅ (API) |
| F3 | Profile builder | Basics, photos, budget, areas, move-in date, occupation. | 2 |
| F4 | Lifestyle profile | Own habits across 12+ lifestyle dimensions. | 2 |
| F5 | Lifestyle preferences | Desired roommate habits with Flexible / Important / Non-negotiable. | 2 |
| F6 | Discovery feed | Card stack filtered by non-negotiables, ranked by compatibility. | 3 |
| F7 | Like / pass & matching | Mutual like → match. | 3 |
| F8 | Compatibility breakdown | Explain *why* two people match or clash. | 3 |
| F9 | Real-time chat | 1:1 chat for matches (Socket.IO). | 4 |
| F10 | Verification | Phone OTP (later phase), government ID & selfie via partner (Phase 5). | 3+ / 5 |
| F11 | Meeting scheduler | Propose video call / public meetup / property visit. | 5 |
| F12 | Report & block | Report profiles, messages and listings; block users. | 3 |
| F13 | Room listings | Users and owners list rooms with photos. | 6 |
| F14 | Premium & payments | Subscriptions, featured/verified listings via Razorpay. | 7 |
| F15 | Admin console | Moderation queue, verification review, metrics. | 3+ |

## 7. MVP scope

The **MVP (end of Phase 4)** is the smallest product that delivers the core promise in Mumbai:

- Email + password signup/login (phone OTP as a fast follow).
- Profile + lifestyle profile + preferences with importance levels.
- Discovery feed with non-negotiable filtering and compatibility score.
- Like/pass, matches, and real-time 1:1 chat.
- Report & block, basic admin moderation.
- Phone verification badge.

**Explicitly out of MVP:** room listings, payments, ID verification, meeting scheduler, multi-city, native apps.

### Phase 1 (this phase) delivers
Product documentation, architecture, database design, design system, a production-grade responsive landing page with demo profile cards, and the backend foundation (Express + Sequelize + health check). **No** authentication, matching, chat, payments, verification or listings are implemented.

## 8. Future features

- Group matching (find two flatmates for a 3BHK).
- "Flat + flatmate" listings (I have a room, find me a person).
- Compatibility quiz with situational questions ("Your flatmate's friend stays over for a week…").
- House agreement templates (chores, guests, shared costs).
- Rent-split and shared-expense tracker.
- Move-out / "re-match" flow at agreement renewal.
- Additional cities: Bengaluru, Pune, Hyderabad, Delhi NCR, Chennai.
- Native mobile apps (React Native) sharing the same API.
- Referral programme and college ambassador programme.

## 9. Revenue model

| Stream | Description | Pricing hypothesis |
|---|---|---|
| **Free roommate matching** | Core matching, likes, chat are free — this drives the network effect. | ₹0 |
| **Verified property listings** | Owners/managers pay to get listings ownership-checked and badged. | ₹299–₹999 per listing |
| **Featured listings** | Boost a listing to the top of area searches for 7/14/30 days. | ₹199–₹799 |
| **Premium subscription** | See who liked you, advanced filters, unlimited likes, profile boost, read receipts. | ₹149–₹299 / month |
| **Assisted matching** | Concierge shortlists, verifies and coordinates visits for relocating professionals; later B2B with HR teams. | ₹1,999+ one-time |

> No payment functionality exists in Phase 1. Razorpay integration is planned for Phase 7.

## 10. User roles

| Role | Description | Capabilities | Phase |
|---|---|---|---|
| **User** | Person looking for a roommate or with a room to share. | Profile, lifestyle, discovery, like/pass, match, chat, report/block, meetings. | 2+ |
| **Listing manager** *(future)* | Property owner, broker or manager. | Create/manage listings, request verification, buy featured placement, respond to enquiries. | 6+ |
| **Administrator** | RoomieMatch staff. | Moderate reports, review verifications, suspend users, manage cities/localities, view metrics. | 3+ |

Roles are stored in `users.role` (`user`, `listing_manager`, `admin`). Fine-grained admin permissions can be introduced later with a `permissions` table if needed.

## 11. Functional requirements

### FR-1 Landing & marketing (Phase 1)
- FR-1.1 The site shows the value proposition, how it works, lifestyle matching explainer, sample (demo) profiles, safety roadmap, benefits and FAQ.
- FR-1.2 Demo profiles must be visibly labelled as fictional.
- FR-1.3 Safety features must be labelled as planned until live.
- FR-1.4 All navigation links and CTAs resolve to a real page or section (no dead links).

### FR-2 Accounts (Phase 2)
- FR-2.1 Users register and log in with email + password; an Indian mobile number is optional and unique. *(Implemented, Phase 2A.)*
- FR-2.2 Email and phone verification follow in a later phase; phone OTP login is planned.
- FR-2.3 Users can deactivate and request deletion of their account.

### FR-3 Profiles & lifestyle (Phase 2)
- FR-3.1 Users set first name, age (derived from DOB), gender, occupation, bio, photo.
- FR-3.2 Users set budget range (₹/month), preferred cities/localities, move-in date and stay duration.
- FR-3.3 Users describe their lifestyle across all supported dimensions.
- FR-3.4 Users set preferences per dimension, each with importance `flexible | important | non_negotiable`.
- FR-3.5 Profiles are hidden from discovery until a minimum completion threshold is met.

### FR-4 Discovery & matching (Phase 3)
- FR-4.1 Candidates violating any of the viewer's non-negotiables are excluded, and vice-versa (mutual).
- FR-4.2 Candidates must overlap on budget and at least one preferred locality/city.
- FR-4.3 Remaining candidates are ranked by a weighted compatibility score (important > flexible).
- FR-4.4 Users can like or pass; a mutual like creates a match exactly once.
- FR-4.5 A compatibility breakdown explains matching and conflicting habits.

### FR-5 Chat (Phase 4)
- FR-5.1 Only matched users can chat.
- FR-5.2 Messages are delivered in real time and persisted; history is paginated.
- FR-5.3 Unmatching or blocking closes the chat for both users.

### FR-6 Safety (Phase 3–5)
- FR-6.1 Users can report a profile, message or listing with a reason.
- FR-6.2 Users can block another user; blocked users never see each other again.
- FR-6.3 Admins review reports in a queue and can warn, suspend or ban.
- FR-6.4 Verification badges are shown only after a successful verification.

### FR-7 Meetings & decisions (Phase 5)
- FR-7.1 Matched users can propose a video call, public meetup or property visit.
- FR-7.2 Each participant can record their decision after meeting.

## 12. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Landing page LCP < 2.5 s on mid-range Android over 4G; API p95 < 300 ms for reads. |
| Availability | 99.5% monthly for API during MVP. |
| Scalability | Modular monolith supports ~100k users / 1M likes without re-architecture; stateless API servers scale horizontally; Redis for sessions/rate limiting/sockets. |
| Mobile-first | Every screen designed for 360 px width first. |
| Accessibility | WCAG 2.1 AA: colour contrast, keyboard navigation, focus states, reduced motion, semantic HTML. |
| SEO | Server-rendered marketing pages, metadata, OG images, sitemap, robots, structured data. |
| Localisation | English at launch; copy kept in data files to allow Hindi/Marathi later. Currency in INR, times in IST. |
| Maintainability | TypeScript end-to-end, linting, typed env config, documented conventions. |
| Observability | Structured JSON logs with request IDs; error tracking (Sentry) from Phase 2. |

## 13. Security requirements

- **Data protection:** Comply with India's **Digital Personal Data Protection Act, 2023** — explicit consent, purpose limitation, data-principal rights (access, correction, erasure), breach notification.
- **Identity documents** are never stored as ordinary profile fields. Raw ID numbers and document images stay with a regulated verification partner; we store only status, provider reference, document type, a masked value and a keyed fingerprint for duplicate detection. Full Aadhaar numbers are never stored.
- **Authentication:** bcrypt-hashed passwords, login lockouts and rate limits; short-lived JWT access tokens + rotating refresh tokens in httpOnly, Secure, SameSite cookies with reuse detection *(implemented, Phase 2A)*. Phone OTP to follow.
- **Authorisation:** Every resource access is checked against ownership or match membership; admins use separate, audited routes.
- **Transport:** HTTPS everywhere; HSTS; TLS to the database.
- **Input handling:** Schema validation (zod) on every request; parameterised queries via Sequelize; output encoding; strict CORS allowlist; Helmet security headers.
- **Abuse prevention:** Rate limiting (Redis), spam detection on chat, report/block from every profile and chat.
- **Location privacy:** Exact addresses never shown publicly; only locality.
- **Secrets:** Environment variables only; never committed; separate credentials per environment.
- **Payments:** Razorpay-hosted checkout; no card data touches our servers; webhook signatures verified.

## 14. Success metrics

| Stage | Metric | Target (first 6 months post-MVP, Mumbai) |
|---|---|---|
| Acquisition | Landing → signup conversion | ≥ 8% |
| Activation | Signups completing lifestyle profile | ≥ 60% |
| Engagement | Weekly active users / monthly active users | ≥ 35% |
| Matching | % of active users with ≥ 1 match in first 7 days | ≥ 40% |
| Conversation | % of matches with ≥ 5 messages exchanged | ≥ 30% |
| Outcome | Self-reported "moved in together" | 500 pairs |
| Quality | Moved-in pairs still together at 3 months (survey) | ≥ 80% |
| Trust | Reports per 1,000 active users | < 5 |
| Revenue (post Phase 7) | Premium conversion of MAU | 2–4% |
| North star | **Compatible move-ins per month** | Growth MoM |
