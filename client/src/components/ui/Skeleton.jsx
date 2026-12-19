import { cn } from '../../utils/cn';

export function Skeleton({ className }) {
  return (
    <div className={cn('animate-pulse rounded-xl bg-muted/70', className)} />
  );
}
