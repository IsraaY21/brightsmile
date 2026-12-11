import Link from 'next/link';
import { Accent } from '@/components/site/accent';
import { SectionHeading } from '@/components/site/section-heading';
import { Button } from '@/components/ui/button';
import { Hero } from '@/features/landing/hero';
import { ServiceList } from '@/features/services/service-list';

export default function HomePage() {
  return (
    <>
      <Hero />
      <section className="bg-muted">
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-14 sm:px-9 sm:py-20">
          <SectionHeading eyebrow="What we do">
            Complete care for <Accent>every smile</Accent>.
          </SectionHeading>
          <ServiceList heading="h3" limit={3} />
          <Button asChild variant="outline" className="self-center">
            <Link href="/services">See all services</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
