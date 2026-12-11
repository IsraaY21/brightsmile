import type { ReactNode } from 'react';

export function Accent({ children }: { children: ReactNode }) {
  return (
    <span className="font-serif font-normal text-primary italic">
      {children}
    </span>
  );
}
