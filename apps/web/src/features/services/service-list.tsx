'use client';

import { useEffect, useState } from 'react';
import { formatPrice } from './format-price';

type Service = {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: number;
};

type ServicePage = {
  data: Service[];
};

export function ServiceList() {
  const [services, setServices] = useState<Service[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch('/api/v1/services', {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`The API answered ${response.status}`);
        }
        const page = (await response.json()) as ServicePage;
        setServices(page.data);
      } catch {
        // An aborted request belongs to a component that is gone.
        if (!controller.signal.aborted) {
          setFailed(true);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  if (failed) {
    return <p role="alert">The services could not be loaded.</p>;
  }
  if (services === null) {
    return <p>Loading the services…</p>;
  }
  return (
    <ul>
      {services.map((service) => (
        <li key={service.id}>
          <h3>{service.name}</h3>
          <p>{service.description}</p>
          <p>
            {service.durationMinutes} min · {formatPrice(service.priceCents)}
          </p>
        </li>
      ))}
    </ul>
  );
}
