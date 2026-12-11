'use client';

import type { Service } from '@brightsmile/api-client';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { api } from '@/lib/api';
import { CARD_GRID } from './card-grid';
import { ServiceCard } from './service-card';
import { ServicesSkeleton } from './services-skeleton';

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; services: Service[] };

interface ServiceListProps {
  heading: 'h2' | 'h3';
  limit?: number;
}

export function ServiceList({ heading, limit }: ServiceListProps) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const { data: page, response } = await api.GET('/api/v1/services', {
          params: { query: { pageSize: limit } },
          signal: controller.signal,
        });
        if (!page) {
          throw new Error(`The API answered ${response.status}`);
        }
        setState({ status: 'loaded', services: page.data });
      } catch {
        // An aborted request belongs to a component that is gone.
        if (!controller.signal.aborted) {
          setState({ status: 'failed' });
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [limit, attempt]);

  function retry() {
    setState({ status: 'loading' });
    setAttempt((current) => current + 1);
  }

  if (state.status === 'loading') {
    return <ServicesSkeleton cards={limit ?? 6} />;
  }
  if (state.status === 'failed') {
    return (
      <ErrorState
        text="We can't load our services right now. Try again in a moment."
        onRetry={retry}
      />
    );
  }
  if (state.services.length === 0) {
    return (
      <EmptyState
        title="No services yet"
        text="There are no services to show yet. Come back soon."
      />
    );
  }
  return (
    <ul className={CARD_GRID}>
      {state.services.map((service, index) => (
        <ServiceCard
          key={service.id}
          service={service}
          position={index + 1}
          heading={heading}
        />
      ))}
    </ul>
  );
}
