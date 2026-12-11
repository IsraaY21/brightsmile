import type { ReactNode } from 'react';

interface SectionHeadingProps {
  eyebrow: string;
  children: ReactNode;
}

export function SectionHeading({ eyebrow, children }: SectionHeadingProps) {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-3 text-center">
      <p className="text-[13px] font-extrabold tracking-[1.5px] text-primary uppercase">
        {eyebrow}
      </p>
      <h2 className="text-[32px] leading-[1.08] font-extrabold tracking-tight sm:text-[40px]">
        {children}
      </h2>
    </div>
  );
}
