import { cn } from '@/lib/utils';

type StatCardsProps = {
  items: { label: string; value: string }[];
  className?: string;
};

/** Tarjeta única dividida en columnas iguales, una por dato. */
export function StatCards({ items, className }: StatCardsProps) {
  return (
    <dl
      className={cn(
        'grid auto-cols-fr grid-flow-col divide-x rounded-2xl border bg-card md:rounded-[14px]',
        className
      )}
    >
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex min-w-0 flex-col gap-0.5 px-4 py-3 md:gap-1 md:px-5.5 md:py-4"
        >
          <dt className="text-xs text-muted-foreground md:text-[13px]">{label}</dt>
          <dd className="truncate font-mono text-[15px] font-medium tracking-[-0.02em] md:text-2xl">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
