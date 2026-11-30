export interface FaqItem {
  question: string;
  answer: string;
}

export const faqs: FaqItem[] = [
  {
    question: "How does RoomieMatch matching work?",
    answer:
      "You share your budget, preferred areas and everyday habits — sleep and wake-up times, cleaning, food, smoking and drinking, pets, guests, work schedule and privacy. For each preference you choose how much it matters: flexible, important or non-negotiable. Non-negotiables act as filters, while everything else is weighed to estimate how comfortably two people could share a home. Matching is being built now and is not live yet.",
  },
  {
    question: "Is RoomieMatch free?",
    answer:
      "Finding and matching with compatible roommates will be free. In the future we plan optional paid extras — such as verified and featured property listings, premium subscriptions and assisted matching — but the core roommate search stays free.",
  },
  {
    question: "Will profiles be identity-verified?",
    answer:
      "Phone verification and optional government-ID verification are on our roadmap and are not available yet. When they launch, verification will be handled through a regulated verification partner and we will only show a verified badge — your ID documents will never be shown on your profile.",
  },
  {
    question: "Can I list a room or flat?",
    answer:
      "Not yet. Property listings for flats with a spare room — and later, verified listings from owners and managers — are planned for a future release. For now we are focused on helping people find compatible roommates.",
  },
  {
    question: "How do I connect with a roommate?",
    answer:
      "When both of you like each other's profiles, it's a match and in-app chat opens up. You can then plan a safe first meeting and visit the property together before deciding. Chat and meeting scheduling are planned for upcoming releases.",
  },
  {
    question: "Does RoomieMatch guarantee we'll get along?",
    answer:
      "No platform can guarantee that. Compatibility scores show how closely your stated habits and preferences line up, which helps you avoid obvious conflicts. We always recommend meeting in person, visiting the flat together and agreeing on house rules before signing an agreement.",
  },
  {
    question: "Which cities do you support?",
    answer:
      "We are starting with Mumbai — Andheri, Powai, Bandra, Thane and Navi Mumbai — and will expand to other Indian cities after launch.",
  },
];
