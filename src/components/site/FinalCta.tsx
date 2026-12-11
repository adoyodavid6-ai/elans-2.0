import Link from "next/link";
import { ButtonLink, Container } from "@/components/ui/primitives";

/** Closing note on inner pages: a plain line of text and two ways forward, not a coloured banner. */
export function FinalCta({ title = "Want to know where automation would pay back first?", body = "The free assessment takes about ten minutes and gives you a scored report. Or book a call and talk it through." }: { title?: string; body?: string }) {
  return (
    <section className="border-t border-line bg-sand" aria-labelledby="final-cta-h">
      <Container wide className="flex flex-col items-start gap-6 py-12 sm:py-14 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h2 id="final-cta-h" className="font-display text-[1.75rem] leading-tight text-heading">
            {title}
          </h2>
          <p className="mt-2 text-muted">{body}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <ButtonLink href="/assessment">Take the free assessment</ButtonLink>
          <ButtonLink href="/sessions" variant="secondary">
            Book a call
          </ButtonLink>
          <Link href="/contact" className="text-sm text-muted underline decoration-espresso/30 hover:text-espresso sm:ml-2">
            or send a message
          </Link>
        </div>
      </Container>
    </section>
  );
}
