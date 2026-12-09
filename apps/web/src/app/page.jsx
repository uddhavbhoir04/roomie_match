import { Benefits } from "@/components/landing/benefits";
import { CtaBanner } from "@/components/landing/cta-banner";
import { DemoProfiles } from "@/components/landing/demo-profiles";
import { ExploreFeatures } from "@/components/landing/explore-features";
import { Faq } from "@/components/landing/faq";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LifestyleMatching } from "@/components/landing/lifestyle-matching";
import { ProblemSection } from "@/components/landing/problem-section";
import { TrustSafety } from "@/components/landing/trust-safety";
import { SiteShell } from "@/components/layout/site-shell";
import { faqs } from "@/data/faq";
import { siteConfig } from "@/lib/site-config";
const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "Organization",
            name: siteConfig.name,
            url: siteConfig.url,
            slogan: siteConfig.tagline,
        },
        {
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
        },
    ],
};
export default function HomePage() {
    return (<SiteShell>
      <script type="application/ld+json" 
    // Static, trusted content only — escape "<" defensively.
    dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}/>
      <Hero />
      <ExploreFeatures />
      <ProblemSection />
      <HowItWorks />
      <LifestyleMatching />
      <DemoProfiles />
      <TrustSafety />
      <Benefits />
      <Faq />
      <CtaBanner />
    </SiteShell>);
}
