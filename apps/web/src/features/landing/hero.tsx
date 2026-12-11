import Link from 'next/link';
import { Check } from 'lucide-react';
import { Accent } from '@/components/site/accent';
import { Button } from '@/components/ui/button';

export function Hero() {
  return (
    <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pt-12 pb-16 sm:px-9 lg:grid-cols-2 lg:pt-16 lg:pb-24">
      <div className="flex flex-col gap-6">
        <p className="inline-flex items-center gap-2 self-start rounded-full bg-accent px-3.5 py-1.5 text-[13px] font-bold text-accent-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
          Gentle care for the whole family
        </p>
        <h1 className="text-[clamp(38px,5vw,60px)] leading-[1.05] font-extrabold tracking-[-1.5px]">
          A Healthy <Accent>Smile</Accent>
          <br />
          Starts With One Visit.
        </h1>
        <p className="max-w-md text-muted-foreground">
          Gentle, modern dentistry: check-ups, fillings, whitening and root
          canal treatment, with the same calm care for children. We explain
          everything and rush nothing.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/services">Explore services</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/#contact">Opening hours</Link>
          </Button>
        </div>
      </div>
      <HeroPicture />
    </section>
  );
}

function HeroPicture() {
  return (
    <div
      aria-hidden="true"
      className="relative h-80 overflow-hidden rounded-3xl bg-secondary sm:h-96 lg:h-[480px]"
    >
      <span className="absolute -top-16 -right-16 size-64 rounded-full bg-background/60" />
      <span className="absolute -bottom-24 -left-12 size-80 rounded-full bg-primary/10" />
      <span className="absolute top-1/2 left-1/2 flex size-32 -translate-1/2 items-center justify-center rounded-[36px] bg-primary shadow-float sm:size-48">
        <span className="size-12 rounded-[50%_50%_45%_45%] bg-white sm:size-20" />
      </span>
      <div className="absolute top-6 left-6 flex items-center gap-3 rounded-xl bg-card px-4 py-3 shadow-float">
        <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Check className="size-5" />
        </span>
        <p className="text-sm leading-tight">
          <span className="block font-bold">Check-up complete</span>
          <span className="text-muted-foreground">No cavities this time</span>
        </p>
      </div>
      <div className="absolute right-6 bottom-6 rounded-xl bg-card px-4 py-3 shadow-float">
        <p className="text-sm leading-tight">
          <span className="block text-muted-foreground">Open on Saturday</span>
          <span className="font-bold">9:00 to 13:00</span>
        </p>
      </div>
    </div>
  );
}
