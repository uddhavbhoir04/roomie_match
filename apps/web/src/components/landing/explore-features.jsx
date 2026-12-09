"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  HeartHandshake,
  Home,
  MessageCircle,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserRound,
} from "lucide-react";
import { ROUTES } from "@/lib/routes";

const CATEGORIES = ["All", "Matching", "Rooms", "Trust & Chat"];

const FEATURES = [
  {
    href: ROUTES.discover,
    title: "Discover Roommates",
    description: "Browse verified roommate seekers filtered by city, budget, and non-negotiables.",
    icon: Compass,
    tag: "Matching",
    category: "Matching",
    accent: "bg-[#FF7058]/12 text-[#FF7058]",
    bar: "from-[#FF7058] to-[#FF9B89]",
  },
  {
    href: ROUTES.recommendations,
    title: "Smart Recommendations",
    description: "See ranked matches with 12-category compatibility breakdowns and conflict alerts.",
    icon: Sparkles,
    tag: "AI-Free Scoring",
    category: "Matching",
    accent: "bg-[#B9A7F5]/20 text-[#5B47A8]",
    bar: "from-[#B9A7F5] to-[#8F7AE6]",
  },
  {
    href: ROUTES.discoverProperties,
    title: "Find Rooms & Flats",
    description: "Search approved rooms, PGs, and flatshares by locality, rent, and amenities.",
    icon: Home,
    tag: "Properties",
    category: "Rooms",
    accent: "bg-[#279B72]/15 text-[#279B72]",
    bar: "from-[#279B72] to-[#48C496]",
  },
  {
    href: ROUTES.createListing,
    title: "Post a Room",
    description: "List a spare room or shared flat in minutes with photos and house preferences.",
    icon: PlusCircle,
    tag: "Owners",
    category: "Rooms",
    accent: "bg-[#FF7058]/12 text-[#FF7058]",
    bar: "from-[#FF7058] to-[#FF9B89]",
  },
  {
    href: ROUTES.myListings,
    title: "My Listings",
    description: "Manage your posted rooms, mark availability, and track moderation status.",
    icon: Building2,
    tag: "Manage",
    category: "Rooms",
    accent: "bg-[#B9A7F5]/20 text-[#5B47A8]",
    bar: "from-[#B9A7F5] to-[#8F7AE6]",
  },
  {
    href: ROUTES.savedListings,
    title: "Saved Rooms",
    description: "Revisit bookmarked properties and compare rent, deposit, and move-in dates.",
    icon: Bookmark,
    tag: "Bookmarks",
    category: "Rooms",
    accent: "bg-[#279B72]/15 text-[#279B72]",
    bar: "from-[#279B72] to-[#48C496]",
  },
  {
    href: ROUTES.matches,
    title: "Mutual Matches",
    description: "Review your mutual matches and compatibility highlights in one place.",
    icon: HeartHandshake,
    tag: "Connections",
    category: "Matching",
    accent: "bg-[#FF7058]/12 text-[#FF7058]",
    bar: "from-[#FF7058] to-[#FF9B89]",
  },
  {
    href: ROUTES.chat,
    title: "Real-Time Chat",
    description: "Message mutual matches safely without sharing your personal phone number.",
    icon: MessageCircle,
    tag: "Messaging",
    category: "Trust & Chat",
    accent: "bg-[#279B72]/15 text-[#279B72]",
    bar: "from-[#279B72] to-[#48C496]",
  },
  {
    href: ROUTES.assistedMatching,
    title: "Assisted Matching",
    description: "Request personalized roommate suggestions reviewed by our matching team.",
    icon: UserCheck,
    tag: "Concierge",
    category: "Matching",
    accent: "bg-[#B9A7F5]/20 text-[#5B47A8]",
    bar: "from-[#B9A7F5] to-[#8F7AE6]",
  },
  {
    href: ROUTES.verification,
    title: "Identity Verification",
    description: "Verify your email and optional ID badge to build trust with potential flatmates.",
    icon: ShieldCheck,
    tag: "Verified",
    category: "Trust & Chat",
    accent: "bg-[#279B72]/15 text-[#279B72]",
    bar: "from-[#279B72] to-[#48C496]",
  },
  {
    href: ROUTES.safety,
    title: "Safety Guidelines",
    description: "Practical checklists for safe meetups, flat inspections, and scam prevention.",
    icon: ShieldCheck,
    tag: "Safety",
    category: "Trust & Chat",
    accent: "bg-[#FF7058]/12 text-[#FF7058]",
    bar: "from-[#FF7058] to-[#FF9B89]",
  },
  {
    href: ROUTES.profile,
    title: "Lifestyle Profile",
    description: "Update your sleep schedule, cleaning habits, food preferences, and boundaries.",
    icon: UserRound,
    tag: "Profile",
    category: "Trust & Chat",
    accent: "bg-[#B9A7F5]/20 text-[#5B47A8]",
    bar: "from-[#B9A7F5] to-[#8F7AE6]",
  },
];

export function ExploreFeatures() {
  const trackRef = useRef(null);
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeIndex, setActiveIndex] = useState(0);

  const visibleFeatures =
    activeCategory === "All"
      ? FEATURES
      : FEATURES.filter((f) => f.category === activeCategory);

  function scrollByCard(direction) {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  function scrollToIndex(index) {
    const el = trackRef.current;
    if (!el) return;
    const child = el.children[index];
    if (child) {
      el.scrollTo({ left: child.offsetLeft, behavior: "smooth" });
      setActiveIndex(index);
    }
  }

  function handleScroll() {
    const el = trackRef.current;
    if (!el || !el.children.length) return;
    const scrollLeft = el.scrollLeft;
    let closest = 0;
    let minDist = Infinity;
    for (let i = 0; i < el.children.length; i++) {
      const dist = Math.abs(el.children[i].offsetLeft - scrollLeft);
      if (dist < minDist) {
        minDist = dist;
        closest = i;
      }
    }
    setActiveIndex(closest);
  }

  function selectCategory(cat) {
    setActiveCategory(cat);
    setActiveIndex(0);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  }

  return (
    <section
      id="explore"
      aria-labelledby="explore-heading"
      className="bg-gradient-to-b from-[#F5F0EA]/70 to-[#FFF9F4] py-16 sm:py-20"
    >
      <div className="container-page space-y-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF7058]">
              Everything in one place
            </p>
            <h2
              id="explore-heading"
              className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-[#20243A] sm:text-4xl"
            >
              Explore RoomieMatch
            </h2>
            <p className="mt-2.5 text-base text-[#73778A]">
              Swipe through roommate matching, smart compatibility, room listings, and real-time
              chat.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 rounded-full bg-white p-1.5 shadow-sm ring-1 ring-[#20243A]/10">
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => selectCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#20243A] text-white shadow-sm"
                        : "text-[#73778A] hover:text-[#20243A]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                aria-label="Previous features"
                className="inline-flex size-10 items-center justify-center rounded-full border border-[#20243A]/15 bg-white text-[#20243A] shadow-sm transition hover:border-[#FF7058] hover:text-[#FF7058]"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Next features"
                className="inline-flex size-10 items-center justify-center rounded-full border border-[#20243A]/15 bg-white text-[#20243A] shadow-sm transition hover:border-[#FF7058] hover:text-[#FF7058]"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Slider Track */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {visibleFeatures.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative flex w-[84%] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-3xl border border-[#20243A]/10 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#FF7058]/40 hover:shadow-md sm:w-[47%] lg:w-[31%] xl:w-[23.5%]"
            >
              <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${item.bar}`} />

              <div className="space-y-4 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex size-12 items-center justify-center rounded-2xl ${item.accent}`}
                  >
                    <item.icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-[#F5F0EA] px-3 py-1 text-[11px] font-semibold text-[#73778A]">
                    {item.tag}
                  </span>
                </div>

                <div>
                  <h3 className="font-heading text-lg font-bold text-[#20243A] transition-colors group-hover:text-[#FF7058]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#73778A]">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#20243A]/8 pt-4">
                <span className="text-xs font-bold text-[#20243A] group-hover:text-[#FF7058]">
                  Open feature
                </span>
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-[#FFF9F4] text-[#20243A] transition group-hover:bg-[#FF7058] group-hover:text-white">
                  <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Mobile arrows + Dot indicators */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Slide indicators">
            {visibleFeatures.map((item, idx) => (
              <button
                key={item.href}
                type="button"
                onClick={() => scrollToIndex(idx)}
                aria-label={`Go to ${item.title}`}
                aria-selected={activeIndex === idx}
                className={`h-2 rounded-full transition-all ${
                  activeIndex === idx ? "w-6 bg-[#FF7058]" : "w-2 bg-[#20243A]/20 hover:bg-[#20243A]/40"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Previous features"
              className="inline-flex size-9 items-center justify-center rounded-full border border-[#20243A]/15 bg-white text-[#20243A]"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Next features"
              className="inline-flex size-9 items-center justify-center rounded-full border border-[#20243A]/15 bg-white text-[#20243A]"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
