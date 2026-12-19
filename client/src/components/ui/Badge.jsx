import { cn } from '../../utils/cn';

const VARIANTS = {
  default: 'bg-primary/15 text-primary border-primary/25',
  secondary: 'bg-secondary text-secondary-foreground border-border',
  success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  danger: 'bg-red-500/15 text-red-400 border-red-500/30',
  info: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
};

export function Badge({ className, variant = 'default', ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        VARIANTS[variant] || VARIANTS.default,
        className
      )}
      {...props}
    />
  );
}
