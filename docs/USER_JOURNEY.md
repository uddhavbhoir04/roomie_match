# RoomieMatch — User Journey

This document maps the end-to-end journey from first visit to deciding whether to live together, and marks what is **implemented in Phase 1** versus **planned**.

## Legend

| Status | Meaning |
|---|---|
| ✅ **Phase 1** | Implemented and working now |
| 🟡 **Placeholder** | Page exists in Phase 1 but shows an honest "coming soon" state |
| ✅ **Phase 2** | Implemented end-to-end: API (2A) + screens (2B), covered by API and Playwright tests |
| ✅ **Phase 3** | Implemented end-to-end: API (3A) + screens (3B), covered by API, component and Playwright tests |
| ⏳ **Planned** | Designed, not built — target phase shown |

## Journey overview

```mermaid
flowchart LR
  A[1. Visit RoomieMatch] --> B[2. Understand the platform]
  B --> C[3. Click Find Your Roommate]
  C --> D[4. Register]
  D --> E[5. Complete profile]
  E --> F[6. Lifestyle & preferences]
  F --> G[7. Discover compatible people]
  G --> H{8. Like or pass}
  H -- pass --> G
  H -- like --> I{Mutual like?}
  I -- no --> G
  I -- yes --> J[9. Match]
  J --> K[10. Chat]
  K --> L[11. Verify identities]
  L --> M[12. Schedule meeting]
  M --> N[13. Visit property]
  N --> O{14. Live together?}
  O -- yes --> P([Move in])
  O -- no --> G

  classDef done fill:#E3F4EC,stroke:#279B72,color:#20243A;
  classDef soon fill:#FFE6E0,stroke:#FF7058,color:#20243A;
  classDef planned fill:#EFEAFD,stroke:#B9A7F5,color:#20243A;
  class A,B done;
  class C,D soon;
  class E,F,G,H,I,J,K,L,M,N,O,P planned;
```

## Step-by-step

| # | Step | What the user does | What RoomieMatch does | Status |
|---|---|---|---|---|
| 1 | **Visit RoomieMatch** | Lands on the homepage from search, Instagram, a friend or a college group. | Fast, mobile-first landing page; clear headline about lifestyle matching. | ✅ Phase 1 |
| 2 | **Understand the platform** | Scrolls through problem, how it works, lifestyle matching, demo profiles, safety, benefits and FAQ. | Explains importance levels (flexible / important / non-negotiable), shows clearly-labelled demo cards, states which safety features are planned. | ✅ Phase 1 |
| 3 | **Click "Find Your Roommate"** | Taps the hero or header CTA. | Routes to `/register` (`/get-started` redirects there). | ✅ Phase 2 |
| 4 | **Register** | Enters name, email, optional mobile number and password; agrees to terms & privacy. | `POST /api/v1/auth/register` creates the `users` row and an empty profile, returns an access token and sets the refresh cookie. `/register` and `/login` screens; session restored from the httpOnly cookie on reload. Phone OTP comes later. | ✅ Phase 2 |
| 5 | **Complete profile** | Adds age, gender, occupation, company, bio, food preference, room requirement, budget, preferred localities, move-in date. | `POST /api/v1/profile` / `PUT /profile/me` save `user_profiles` + `user_locations`; Onboarding steps 1–2 at `/onboarding`; edit later at `/profile/edit`. | ✅ Phase 2 |
| 6 | **Enter lifestyle preferences** | Describes own habits, then what they want in a roommate and how much each matters. | `POST /api/v1/lifestyle` and `POST /lifestyle/preferences` save answers plus importance levels and non-negotiable flags; completion reaches 100%. Onboarding steps 3–7; edit at `/profile/lifestyle`. | ✅ Phase 2 |
| 7 | **Platform discovers compatible people** | Opens `/discover`: a swipe deck with compatibility %, filters at `/discover/filters`. | `GET /api/v1/discovery`: filters by city + shared locality, budget overlap and **non-negotiables in both directions**, then ranks by weighted compatibility with an explanation ([MATCHING.md](MATCHING.md)). Computed per request; Redis caching is a later optimisation. | ✅ Phase 3 |
| 8 | **Like or pass** | Swipes, taps or uses ←/→ to like or pass; opens `/discover/profile/:id` for the full breakdown; saves or blocks. | `POST /api/v1/discovery/action` writes `user_likes` (idempotent per pair); `GET /discovery/profiles/:id` shows the breakdown; users can save profiles and block. | ✅ Phase 3 |
| 9 | **Both users match** | Sees an "It's a Match!" screen (only after the server confirms); finds matches at `/matches`. | On mutual like, creates exactly one `matches` row (ordered pair, row-locked transaction) with a snapshot score; `GET /matches`, unmatch. Chat room and notification come with Phase 4. | ✅ Phase 3 |
| 10 | **Users chat** | Messages the match; discusses rent split, house rules, move-in timing. | Real-time delivery via Socket.IO; persisted in `chat_messages`; report/block available in chat. | ⏳ Phase 4 |
| 11 | **Users verify identities** | Verifies phone (at signup) and optionally government ID + selfie. | Phone OTP verification and ID verification via a regulated partner (only status and masked reference stored in `verifications`). | ⏳ Later phase (phone) / Phase 5 (ID) |
| 12 | **Schedule a meeting** | Proposes a video call or a meetup in a public place. | `meeting_schedules` row with status flow `proposed → accepted → completed`; safety tips + "share plan with a friend". | ⏳ Phase 5 |
| 13 | **Visit the property** | Visits the flat together (one user's flat or a listing). | Meeting of type `property_visit`, optionally linked to a `room_listings` entry. | ⏳ Phase 5–6 |
| 14 | **Decide whether to live together** | Each person records yes / no / undecided. | Stores `proposer_decision` / `invitee_decision`; "yes + yes" prompts a move-in checklist; "no" returns both to discovery. Outcome feeds the north-star metric. | ⏳ Phase 5 |

## Emotional journey & design responses

| Stage | User feeling | Design response |
|---|---|---|
| Visit / understand | Sceptical ("another listing site?") | Lead with relatable conflicts and lifestyle-first messaging, not property photos. |
| Register | Cautious about sharing phone number | Explain why we need it; promise not to show it; DPDP-aligned consent copy. |
| Profile & lifestyle | Effort fatigue | Chunked steps, progress indicator, sensible defaults, skip non-essential fields. |
| Discovery | Excited, but overwhelmed | Show *why* someone fits (shared habits) above the fold; limit daily cards to keep quality high. |
| Match & chat | Hopeful but wary of strangers | Verified badges, report/block always one tap away, conversation starters around house rules. |
| Meet & visit | Anxious about safety | Public-place suggestions, share-plan feature, safety checklist. |
| Decide | Fear of making the wrong call | Compatibility recap and house-agreement template; it's OK to say no. |

## Phase 1 entry points (implemented)

| Route | Purpose |
|---|---|
| `/` | Landing page (sections: home, problem, how it works, lifestyle, demo profiles, safety, why, FAQ, CTA) |
| `/get-started` | "Coming soon" state for the main CTA |
| `/login` | "Coming soon" state for login |
| `/about`, `/contact` | Company pages |
| `/privacy`, `/terms` | Draft legal principles (clearly marked as drafts) |
