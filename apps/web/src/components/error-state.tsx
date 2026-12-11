'use client';

import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  text: string;
  onRetry: () => void;
}

export function ErrorState({ text, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-6"
    >
      <p className="font-bold text-destructive">{text}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RotateCw data-icon="inline-start" />
        Try again
      </Button>
    </div>
  );
}
