import { Check } from 'lucide-react';

export const ORDER_STEPS = [
  'Order Submitted',
  'Design Review',
  'Design Approved',
  'Design Changes Requested',
  'Printing Started',
  'Printing Completed',
  'Ready For Delivery',
  'Delivered',
];

export function OrderTimeline({ currentStatus }) {
  const activeIdx = Math.max(0, ORDER_STEPS.indexOf(currentStatus));

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="flex min-w-[680px] items-start justify-between gap-2">
        {ORDER_STEPS.map((step, idx) => {
          const isCompleted = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          const isWarning =
            step === 'Design Changes Requested' && currentStatus === step;

          return (
            <div key={step} className="flex flex-1 flex-col items-center text-center relative">
              {idx < ORDER_STEPS.length - 1 && (
                <div
                  className={`absolute top-3.5 left-1/2 w-full h-[2px] -z-0 ${
                    idx < activeIdx ? 'bg-emerald-500' : 'bg-border'
                  }`}
                />
              )}

              <div
                className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold transition-all ${
                  isWarning
                    ? 'border-amber-500 bg-amber-500/20 text-amber-400'
                    : isCurrent
                    ? 'border-primary bg-primary text-primary-foreground ring-4 ring-primary/20'
                    : isCompleted
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : 'border-border bg-card text-muted-foreground'
                }`}
              >
                {isCompleted ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </div>

              <span
                className={`mt-2 text-[11px] leading-tight max-w-[85px] ${
                  isCurrent
                    ? 'font-semibold text-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
