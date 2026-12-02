# RoomieMatch — Matching Engine (Phase 3A)

How RoomieMatch decides **who you see** in discovery and **how compatible** two people are.

- Code: `apps/api/src/modules/matching/`
  - `matching.config.ts`: every tunable (weights, scales, matrices, thresholds).
  - `similarity.ts`: value similarity.
  - `hard-constraints.ts`: hard filters.
  - `scoring.ts`: the weighted score and the explanations.
  - `subjects.repository.ts`: database loading and the SQL prefilter.
  - `matching.service.ts`: the entry point other modules use.
- Tests: `apps/api/tests/scoring.test.ts`.

All scoring is **pure** and **server-side**. No endpoint accepts a score from a client.

---

## 1. Pipeline

```
GET /discovery
  │
  ├─ 1. Viewer must be 100% complete           → else 403 PROFILE_INCOMPLETE
  │
  ├─ 2. SQL prefilter (cheap, indexed)
  │     active · not deleted · 100% complete · not me
  │     same city · ≥1 shared locality · budgets overlap
  │     not already liked/passed by me · no block either way · no existing match
  │     + optional query filters (locality, budget, sleepTime, smoking, drinking, workMode, pets)
  │     newest first, capped at DISCOVERY_CANDIDATE_POOL (500)
  │
  ├─ 3. Hard constraints, BOTH directions, on fresh rows (never cached)
  │
  ├─ 4. Weighted compatibility score + explanation
  │
  └─ 5. min/maxCompatibility filter → sort → paginate
```

## 2. Hard constraints

A pair that violates any of these is **never recommended**, in either direction. The same checks guard like/pass, profile view and save, so the API can't be used to get around them.

| Constraint | Rule |
|---|---|
| City | Both users' `city` must be equal |
| Locality | At least one preferred locality in common |
| Budget | Ranges must overlap: `max(minA, minB) ≤ min(maxA, maxB)` |
| Pet allergy | `allergic` ↔ `have_pets` is always excluded (mandatory incompatibility) |
| Non-negotiables | For **every** preference either user marked `isNonNegotiable`, the **other** user's actual value must be acceptable |
| Missing data | If the other user has no value for a key you marked non-negotiable, the pair is **excluded**, never assumed compatible |

How a non-negotiable is checked, by key:

| Preference key | Compared with the other user's… | Satisfied when |
|---|---|---|
| `sleep_time`, `wakeup_time` | sleep / wake time | Within **±60 min** of an acceptable time (across midnight) |
| `cleaning_frequency`, `smoking_habit`, `drinking_habit`, `work_mode`, `guest_frequency`, `party_frequency`, `noise_preference`, `pet_preference`, `privacy_preference` | lifestyle answer | Value is in the acceptable list |
| `temperature_preference` | temperature answer | In the list, or they answered `no_preference` |
| `food_preference` | profile food preference | In the list |
| `roommate_gender` | profile gender | List contains `any` or their gender |
| `roommate_age_range` | profile age | `min ≤ age ≤ max` |

**Example (from the spec).** User A has `smoking_habit = "never"`, non-negotiable. User B smokes `regularly`.
- B never appears for A.
- A never appears for B either: the constraint is checked both ways.

A preference **is never compared with its owner's own habit.** A user who smokes outside but wants a non-smoking roommate is judged on the other person's habit only.

## 3. Category weights

| Category | Weight | Inputs |
|---|---:|---|
| `sleep` | 20 | bedtime, wake-up time |
| `cleaning` | 15 | cleaning frequency |
| `budget` | 15 | budget ranges |
| `smokingDrinking` | 15 | smoking (60%), drinking (40%) |
| `guestsParties` | 10 | guests, parties, noise, privacy (25% each) |
| `workRoutine` | 10 | work mode |
| `food` | 5 | food preference |
| `pets` | 5 | pet preference |
| `hobbies` | 5 | hobbies |
| **Total** | **100** | asserted at startup |

Weights live in `CATEGORY_WEIGHTS`, and sub-weights in `CATEGORY_ATTRIBUTES`. Change them there only.

## 4. Per-attribute scoring

### 4.1 Directional rule (both directions)

For each attribute *k*, `dir(A→B)` = how well **B's actual habit** fits **what A wants**:

1. **If A has a preference for *k*:**
   - `base` = best similarity between any value A accepts and B's habit.
   - If `base = 100`, the score is **100**.
   - Otherwise the mismatch is scaled by A's importance:

     | Importance | Score |
     |---|---|
     | `flexible` | `100 − (100 − base) × 0.5` (half the penalty) |
     | `important` | `base` |
     | `very_important` | `base × 0.6` (harsher) |

2. **If A has no preference:** the similarity between A's habit and B's habit.

```
attribute(k) = ( dir(A→B) + dir(B→A) ) / 2
```

This makes the score **symmetric**. Both users see the same number, and the match snapshot is the same for both.

### 4.2 Similarity tables

**Times (sleep, wake):** the circular difference, so 23:30 vs 00:30 is 60 minutes.

| Difference | 0 | ≤ 1 h | ≤ 2 h | ≤ 3 h | more |
|---|---:|---:|---:|---:|---:|
| Score | 100 | 85 | 65 | 40 | 20 |

The sleep category is the mean of the bedtime and wake-up scores.

**Ordinal scales** (score by steps apart):

| Attribute | Order | 0 / 1 / 2 / 3 steps |
|---|---|---|
| Cleaning | daily → every_few_days → weekly → rarely | 100 / 75 / 40 / 40 |
| Drinking | never → occasionally → socially → regularly | 100 / 70 / 40 / 15 |
| Guests, parties | never → rarely → occasionally → often | 100 / 70 / 40 / 15 |
| Noise | quiet → moderate → lively | 100 / 60 / 20 |
| Privacy | very_private → balanced → social | 100 / 70 / 35 |

**Smoking** (indoor and outdoor are treated separately):

|  | never | outside_only | occasionally | regularly |
|---|---:|---:|---:|---:|
| never | 100 | 70 | 30 | 10 |
| outside_only | | 100 | 60 | 40 |
| occasionally | | | 100 | 70 |
| regularly | | | | 100 |

**Work mode:**
- Same mode: 100.
- `office` ↔ `hybrid`, `hybrid` ↔ `remote`, `office`/`hybrid` ↔ `student`: 85.
- `office` ↔ `remote`, `remote` ↔ `irregular`: 70–75.
- `night_shift` ↔ `office`/`hybrid`/`remote`/`student`: 40 (opposite sleep hours). `night_shift` ↔ `irregular`: 60.
- Remaining `irregular` pairs: 60–65.

**Food:**
- Same: 100. `no_preference` with anything: 90.
- Within the vegetarian family (vegetarian, eggetarian, vegan, jain): 70–85.
- `eggetarian` ↔ `non_vegetarian`: 60. `vegetarian` ↔ `non_vegetarian`: 40. `vegan`/`jain` ↔ `non_vegetarian`: 30.

**Pets:**

|  | have | love | ok | no_pets | allergic |
|---|---:|---:|---:|---:|---:|
| have_pets | 100 | 100 | 85 | 15 | **hard fail** |
| love_pets | | 100 | 90 | 50 | 40 |
| ok_with_pets | | | 100 | 75 | 70 |
| no_pets | | | | 100 | 100 |

**Budget** (not directional):
```
overlap  = min(maxA, maxB) − max(minA, minB)          (< 0 → hard fail)
budget   = max(40, 100 × overlap / narrower range)     (narrower range of 0 → 100)
```

**Hobbies:** compared case-insensitively.
```
hobbies = 100 × shared / min(|A|, |B|)      (null if either list is empty)
```

## 5. Final score and missing data

```
score = round( Σ category_score × weight  +  50 × missing_weight ) / 100
```

- A category with no data on either side gets **`null`** in `breakdown`, is listed in `missingCategories`, and counts as a **neutral 50**. Missing answers can never push the score up.
- Inside a category, a missing sub-attribute (e.g. drinking unknown, smoking known) also counts as 50.
- In practice discovery only shows 100%-complete profiles, so only optional answers can be missing (hobbies, temperature).

## 6. Explanations

| Field | Rule |
|---|---|
| `strengths` | Up to 3 categories scoring **≥ 85**, highest first, as fixed sentences ("Similar sleep schedules") |
| `potentialConflicts` | Categories scoring **≤ 50**, plus each of **the viewer's own** `important`/`very_important` preferences the other person doesn't fully meet ("Doesn't fully match your smoking preference") |
| `explanation` | One or two sentences from the top strengths: "You share similar sleeping and cleaning habits." |

The other person's preferences and dealbreakers are **never** described to the viewer.

## 7. Worked example

Vikram and Rohan are fictional test users. This is the exact pair from the Phase 3A smoke test.

| | Vikram | Rohan |
|---|---|---|
| Budget | ₹16,000–21,000 | ₹15,000–20,000 |
| Localities | andheri | andheri, goregaon |
| Sleep / wake | 00:30 / 08:30 | 01:00 / 09:00 |
| Cleaning | every_few_days | weekly |
| Preferences | smoking ∈ {never, outside_only} **non-negotiable**; cleaning ∈ {daily, every_few_days} *important*; bedtime 00:30 *flexible* | none relevant |

**Hard constraints.**
- Same city and a shared locality (andheri).
- Budgets overlap by ₹4,000.
- Rohan never smokes, so Vikram's non-negotiable is met. The pair passes.

**Sleep.**
- Bedtime:
  - dir(V→R) uses Vikram's preference: 00:30 vs 01:00 → 85, then flexible → 92.5.
  - dir(R→V) is habit vs habit: 85.
  - Mean: 88.75.
- Wake: 85 both ways.
- Category: (88.75 + 85) / 2 = **86.9**, shown as 87.

**Cleaning.**
- dir(V→R): the best accepted value is every_few_days vs weekly, 1 step = 75; important → 75.
- dir(R→V): weekly vs every_few_days = 75.
- Category: **75**.

**Budget.** 100 × 4,000 / 5,000 = **80**.

**Hobbies.** {gaming, football} vs {gaming, cooking}: 1 shared / 2 = **50**.

**Other categories.** Smoking & drinking, guests & parties, work, food and pets all match: **100**.

```
(86.9×20 + 75×15 + 80×15 + 100×15 + 100×10 + 100×10 + 100×5 + 100×5 + 50×5) / 100 = 88
```

- Strengths: smoking/drinking, social habits, work routine.
- Conflicts: "Few shared interests", and "Doesn't fully match your cleaning preference" (shown to Vikram only).

## 8. Caching and Redis

Redis isn't configured in this project, so Phase 3A **does not introduce it.** Every discovery request:
- prefilters with indexed SQL;
- loads at most `DISCOVERY_CANDIDATE_POOL` candidates (default 500) with 5 bulk queries;
- scores them in memory, which is a few milliseconds for 500.

**Optional enhancement when traffic grows:**
- Cache **scores only**, keyed by the pair and both users' `updated_at`, for example `score:{lowId}:{highId}:{vA}:{vB}` with a TTL of about 24 h.
- Invalidate a user's keys when their profile, lifestyle or preferences change, or rely on the version in the key.
- **Never cache hard-constraint decisions or profile data.** Constraints must always be checked on fresh rows, as they are today.
- Move the rate-limit store to Redis at the same time.

## 9. Tuning

Change values only in `matching.config.ts`, then run `npm test -w apps/api`. `scoring.test.ts` pins every threshold, so intended changes need matching test updates. Weights must still sum to 100; the API refuses to start otherwise.
