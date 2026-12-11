import type { Metadata } from 'next';
import { Accent } from '@/components/site/accent';
import { ServiceList } from '@/features/services/service-list';

export const metadata: Metadata = {
  title: 'Services',
};

export default function ServicesPage() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-9 sm:py-20">
      <div className="flex max-w-2xl flex-col gap-3">
        <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-[44px]">
          Our <Accent>services</Accent>
        </h1>
        <p className="text-muted-foreground">
          Every treatment with its length and its price, so there are no
          surprises at the front desk.
        </p>
      </div>
      <ServiceList heading="h2" />
    </div>
  );
}
