import type { Service } from '@brightsmile/api-client';
import { formatDuration } from './format-duration';
import { formatPrice } from './format-price';

interface ServiceCardProps {
  service: Service;
  position: number;
  heading: 'h2' | 'h3';
}

export function ServiceCard({
  service,
  position,
  heading: Heading,
}: ServiceCardProps) {
  return (
    <li className="flex flex-col gap-2.5 rounded-2xl border bg-card p-6">
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-[14px] bg-accent text-[15px] font-extrabold text-accent-foreground"
      >
        {String(position).padStart(2, '0')}
      </span>
      <Heading className="text-[17px] font-extrabold">{service.name}</Heading>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {service.description}
      </p>
      <p className="mt-auto pt-2 text-sm font-bold">
        {formatDuration(service.durationMinutes)} ·{' '}
        {formatPrice(service.priceCents)}
      </p>
    </li>
  );
}
