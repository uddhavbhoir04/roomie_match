import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faqs } from "@/data/faq";
import { siteConfig } from "@/lib/site-config";

import { SectionHeading } from "./section-heading";

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="section-y">
      <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <SectionHeading
          id="faq-heading"
          align="left"
          eyebrow="FAQ"
          title="Questions, answered"
          description={
            <>
              Can&apos;t find what you&apos;re looking for? Write to us at{" "}
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="font-medium text-coral-ink underline underline-offset-4"
              >
                {siteConfig.contactEmail}
              </a>
              .
            </>
          }
        />

        <Accordion type="single" collapsible className="rounded-3xl bg-white px-5 shadow-soft ring-1 ring-ink/5 sm:px-7">
          {faqs.map((faq, i) => (
            <AccordionItem key={faq.question} value={`faq-${i}`} className="border-border">
              <AccordionTrigger className="py-5 text-base font-semibold text-ink hover:no-underline sm:text-[1.0625rem]">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-[0.9375rem] leading-relaxed text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
