#!/usr/bin/env node
/**
 * RoomieMatch — manual-testing data for discovery & matching (Phase 3).
 *
 * Creates FICTIONAL users through the public REST API (no direct DB access, no backend code):
 * register → profile → lifestyle → preferences → likes / saves. Every account uses the reserved
 * example.com domain, has no phone number and a bio starting with "[Test data]".
 *
 * Safe to re-run: profile and lifestyle are create-or-replace, preferences are upserted, likes and
 * saves are idempotent, and existing accounts are logged into instead of re-registered.
 *
 *   API_URL=http://localhost:4000/api node scripts/seed-test-data.mjs
 *   npm run seed:test-data            (same, from the repo root)
 *
 * Never point this at a production API.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:4000/api").replace(/\/$/, "");
const PASSWORD = process.env.TEST_DATA_PASSWORD ?? "TestPassword123";
const EMAIL = (slug) => `rm-test.${slug}@example.com`;

const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

/* ------------------------------------------------------------------ */
/* Fictional cast                                                      */
/* ------------------------------------------------------------------ */

const baseLifestyle = {
  sleepTime: "23:00",
  wakeUpTime: "07:00",
  cleaningFrequency: "daily",
  smokingHabit: "never",
  drinkingHabit: "occasionally",
  workMode: "hybrid",
  guestFrequency: "rarely",
  partyFrequency: "rarely",
  noisePreference: "quiet",
  petPreference: "ok_with_pets",
  privacyPreference: "balanced",
  temperaturePreference: "moderate",
  hobbies: ["yoga", "cooking", "travel", "reading"],
};

const pref = (preferenceKey, preferenceValue, importanceLevel = "flexible", isNonNegotiable = false) => ({
  preferenceKey,
  preferenceValue,
  importanceLevel,
  isNonNegotiable,
});

/** Accepts anyone — used by candidates so only the main account's rules decide visibility. */
const relaxed = [
  pref("roommate_gender", "any"),
  pref("roommate_age_range", { min: 18, max: 60 }),
  pref("temperature_preference", ["cool", "moderate", "warm", "no_preference"]),
];

const profile = (o) => ({
  age: 27,
  gender: "female",
  occupation: "Software engineer",
  companyName: "Example Tech",
  bio: "[Test data] Fictional profile for testing RoomieMatch.",
  foodPreference: "vegetarian",
  roomRequirement: "either",
  moveInDate: inDays(30),
  budgetMin: 15000,
  budgetMax: 22000,
  city: "mumbai",
  preferredLocalities: ["andheri", "powai"],
  ...o,
});

/** The account you log in with. */
const MAIN = {
  slug: "main",
  fullName: "Asha Kulkarni",
  profile: profile({
    age: 26,
    occupation: "Product designer",
    companyName: "Example Studio",
    bio: "[Test data] Main test account. Early-ish sleeper, tidy, cooks on weekends.",
    budgetMin: 15000,
    budgetMax: 22000,
    preferredLocalities: ["andheri", "powai", "bandra"],
  }),
  lifestyle: baseLifestyle,
  preferences: [
    pref("smoking_habit", ["never", "outside_only"], "very_important", true), // non-negotiable → hides indoor smokers
    pref("cleaning_frequency", ["daily", "every_few_days"], "important"),
    pref("sleep_time", "23:00", "flexible"),
    pref("roommate_gender", "any"),
    pref("roommate_age_range", { min: 21, max: 35 }),
    pref("temperature_preference", ["cool", "moderate", "warm", "no_preference"]),
  ],
};

/**
 * `expect` documents what the main account should see. `likesMain` / `mainLikes` / `mainSaves`
 * set up the social state.
 */
const CANDIDATES = [
  {
    slug: "meera",
    fullName: "Meera Iyer",
    expect: "In discovery, top score (near-identical lifestyle). Already LIKES you → Like her for an instant match.",
    likesMain: true,
    profile: profile({ age: 25, occupation: "Data analyst", preferredLocalities: ["andheri"] }),
    lifestyle: { ...baseLifestyle, hobbies: ["yoga", "travel", "music"] },
  },
  {
    slug: "kabir",
    fullName: "Kabir Malhotra",
    expect: "In discovery, high score; cleans every few days.",
    profile: profile({ age: 28, gender: "male", occupation: "Consultant", preferredLocalities: ["powai"], budgetMin: 16000, budgetMax: 24000 }),
    lifestyle: { ...baseLifestyle, cleaningFrequency: "every_few_days", sleepTime: "23:30", hobbies: ["cricket", "cooking"] },
  },
  {
    slug: "zara",
    fullName: "Zara Khan",
    expect: "In discovery, medium score (night owl, remote, social drinker). Already LIKES you.",
    likesMain: true,
    profile: profile({ age: 27, occupation: "Content writer", preferredLocalities: ["bandra", "andheri"], foodPreference: "non_vegetarian" }),
    lifestyle: {
      ...baseLifestyle,
      sleepTime: "01:30",
      wakeUpTime: "09:30",
      workMode: "remote",
      drinkingHabit: "socially",
      guestFrequency: "occasionally",
      noisePreference: "moderate",
      hobbies: ["movies", "music", "travel"],
    },
  },
  {
    slug: "dev",
    fullName: "Dev Patel",
    expect: "In discovery, lower score: smokes outside only (allowed by your rule), weekly cleaning, office hours.",
    profile: profile({ age: 29, gender: "male", occupation: "Sales manager", preferredLocalities: ["andheri"], foodPreference: "eggetarian" }),
    lifestyle: { ...baseLifestyle, smokingHabit: "outside_only", cleaningFrequency: "weekly", workMode: "office", partyFrequency: "occasionally", hobbies: ["football", "gaming"] },
  },
  {
    slug: "nisha",
    fullName: "Nisha Rao",
    expect: "In discovery, good score; vegan, loves pets.",
    profile: profile({ age: 24, occupation: "Architect", preferredLocalities: ["powai", "bandra"], foodPreference: "vegan", moveInDate: inDays(60) }),
    lifestyle: { ...baseLifestyle, petPreference: "love_pets", hobbies: ["reading", "art", "yoga"] },
  },
  {
    slug: "rohit",
    fullName: "Rohit Verma",
    expect: "In discovery AND in Saved profiles (you saved him).",
    mainSaves: true,
    profile: profile({ age: 30, gender: "male", occupation: "Chef", preferredLocalities: ["andheri"], foodPreference: "non_vegetarian", roomRequirement: "have_room" }),
    lifestyle: { ...baseLifestyle, sleepTime: "00:30", wakeUpTime: "08:30", workMode: "irregular", hobbies: ["cooking", "travel"] },
  },
  {
    slug: "ananya",
    fullName: "Ananya Das",
    expect: "Already MATCHED with you → appears under Matches, not in discovery.",
    likesMain: true,
    mainLikes: true,
    profile: profile({ age: 26, occupation: "Teacher", preferredLocalities: ["powai"] }),
    lifestyle: { ...baseLifestyle, hobbies: ["reading", "cooking"] },
  },
  {
    slug: "arjun",
    fullName: "Arjun Nair",
    expect: "HIDDEN: smokes regularly, which breaks your non-negotiable smoking rule.",
    profile: profile({ age: 27, gender: "male", occupation: "Photographer", preferredLocalities: ["andheri"] }),
    lifestyle: { ...baseLifestyle, smokingHabit: "regularly", hobbies: ["photography", "travel"] },
  },
  {
    slug: "vikram",
    fullName: "Vikram Singh",
    expect: "HIDDEN: his non-negotiable is a male flatmate (checked both ways).",
    profile: profile({ age: 28, gender: "male", occupation: "Engineer", preferredLocalities: ["andheri"] }),
    lifestyle: baseLifestyle,
    preferences: [pref("roommate_gender", "male", "very_important", true), relaxed[1], relaxed[2]],
  },
  {
    slug: "priya",
    fullName: "Priya Menon",
    expect: "HIDDEN: only looking in Thane (no shared neighbourhood).",
    profile: profile({ age: 26, occupation: "Nurse", preferredLocalities: ["thane"] }),
    lifestyle: baseLifestyle,
  },
  {
    slug: "sameer",
    fullName: "Sameer Joshi",
    expect: "HIDDEN: budget ₹35,000–₹50,000 doesn't overlap yours.",
    profile: profile({ age: 31, gender: "male", occupation: "Banker", preferredLocalities: ["bandra"], budgetMin: 35000, budgetMax: 50000 }),
    lifestyle: baseLifestyle,
  },
];

/** Registered only — use it to see the "finish your profile" redirect. */
const INCOMPLETE = { slug: "incomplete", fullName: "Kiran Shah" };

/* ------------------------------------------------------------------ */
/* API helpers                                                         */
/* ------------------------------------------------------------------ */

async function call(method, path, { token, body } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new Error(`Can't reach the API at ${API_URL} (${error.cause?.code ?? error.message}). Is it running?`);
  }
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function fail(step, { status, json }) {
  const fields = (json.errors ?? []).map((e) => `${e.field}: ${e.message}`).join("; ");
  throw new Error(`${step} failed (${status} ${json.code ?? ""}): ${json.message ?? ""}${fields ? ` — ${fields}` : ""}`);
}

/** Registers, or logs in if the account already exists. Returns { token, userId }. */
async function account(slug, fullName) {
  const email = EMAIL(slug);
  let r = await call("POST", "/v1/auth/register", { body: { fullName, email, password: PASSWORD } });
  if (r.status === 409) r = await call("POST", "/v1/auth/login", { body: { email, password: PASSWORD } });
  if (r.status === 429) fail(`${email}: auth rate limit hit — wait 15 minutes or raise AUTH_RATE_LIMIT_MAX locally`, r);
  if (r.status >= 300) fail(`${email}: register/login`, r);
  return { email, token: r.json.data.accessToken, userId: r.json.data.user.id };
}

async function complete(person) {
  const acc = await account(person.slug, person.fullName);
  const steps = [
    ["profile", "/v1/profile", person.profile],
    ["lifestyle", "/v1/lifestyle", person.lifestyle],
    ["preferences", "/v1/lifestyle/preferences", { preferences: person.preferences ?? relaxed }],
  ];
  for (const [name, path, body] of steps) {
    const r = await call("POST", path, { token: acc.token, body });
    if (r.status >= 300) fail(`${acc.email}: ${name}`, r);
  }
  const c = await call("GET", "/v1/profile/completion", { token: acc.token });
  if (c.json.data?.completionPercentage !== 100) fail(`${acc.email}: completion is ${c.json.data?.completionPercentage}%`, c);
  return acc;
}

async function like(from, to) {
  const r = await call("POST", "/v1/discovery/action", { token: from.token, body: { targetUserId: to.userId, action: "LIKE" } });
  if (r.status === 409) return "already matched";
  if (r.status >= 300) fail(`${from.email} → like ${to.email}`, r);
  return r.json.data.isMatch ? "match" : "liked";
}

/* ------------------------------------------------------------------ */
/* Run                                                                 */
/* ------------------------------------------------------------------ */

async function main() {
  const health = await call("GET", "/health");
  if (health.status !== 200) fail(`Health check at ${API_URL}/health`, health);
  console.log(`Seeding fictional test data via ${API_URL}\n`);

  const me = await complete(MAIN);
  console.log(`✓ main account   ${me.email}`);

  const people = {};
  for (const c of CANDIDATES) {
    people[c.slug] = await complete(c);
    console.log(`✓ ${c.fullName.padEnd(15)} ${people[c.slug].email}`);
  }
  const inc = await account(INCOMPLETE.slug, INCOMPLETE.fullName);
  console.log(`✓ incomplete     ${inc.email} (registered only)`);

  // Social state. Candidates like first, so the main account's like on Ananya creates the match.
  for (const c of CANDIDATES.filter((c) => c.likesMain)) await like(people[c.slug], me);
  for (const c of CANDIDATES.filter((c) => c.mainLikes)) console.log(`✓ you ↔ ${c.fullName}: ${await like(me, people[c.slug])}`);
  for (const c of CANDIDATES.filter((c) => c.mainSaves)) {
    const r = await call("POST", `/v1/saved-profiles/${people[c.slug].userId}`, { token: me.token });
    if (r.status >= 300) fail(`save ${c.fullName}`, r);
    console.log(`✓ saved ${c.fullName}`);
  }

  // Show what the main account sees right now (scores come from the server).
  const d = await call("GET", "/v1/discovery?limit=50", { token: me.token });
  if (d.status >= 300) fail("discovery check", d);
  const stats = (await call("GET", "/v1/discovery/stats", { token: me.token })).json.data;
  console.log(`\nDiscovery for ${MAIN.fullName} (${d.json.data.pagination.total} profiles):`);
  for (const p of d.json.data.profiles) console.log(`  ${String(p.compatibility.compatibilityScore).padStart(3)}%  ${p.displayName}`);
  console.log(`Stats: ${stats.totalLikesReceived} likes received, ${stats.totalMatches} matches, ${stats.totalSavedProfiles} saved\n`);

  console.log("What to expect:");
  for (const c of CANDIDATES) console.log(`  • ${c.fullName}: ${c.expect}`);
  console.log(`  • ${INCOMPLETE.fullName}: logging in sends you to onboarding; /discover redirects there too.`);

  console.log(`\nLog in at the web app with:\n  ${me.email}\n  ${PASSWORD}\n(Every test account uses the same password.)`);
  console.log("\nNote: likes, passes and unmatches you make while testing are kept. A pair that unmatched can't match again.");
}

main().catch((error) => {
  console.error(`\n✗ ${error.message}`);
  process.exit(1);
});
