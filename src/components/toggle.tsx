'use client';

import { useId } from 'react';
import { motion } from 'framer-motion';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

type Item<T extends string> = {
  label: string;
  value: T;
};

type MyToggleProps<T extends string> = {
  items: Item<T>[];
  currentValue: T;
  onChange: (value: T) => void;
  label?: string;
  /** Las opciones ocupan todo el ancho, en partes iguales. */
  fullWidth?: boolean;
  /** Para códigos de moneda. */
  mono?: boolean;
  className?: string;
};

export function MyToggle<T extends string>({
  className,
  items,
  currentValue,
  onChange,
  label,
  fullWidth,
  mono,
}: MyToggleProps<T>) {
  // Unique per instance so multiple switches on the same page don't share the animated pill
  const pillId = useId();

  return (
    <ToggleGroup
      type="single"
      value={currentValue}
      aria-label={label}
      // Radix emits '' when clicking the active item; keep one option always selected
      onValueChange={(v) => v && onChange(v as T)}
      spacing={0}
      className={cn('rounded-[9px] bg-muted p-[3px]', fullWidth && 'w-full', className)}
    >
      {items.map(({ value, label: itemLabel }) => {
        const active = currentValue === value;
        return (
          <ToggleGroupItem
            key={value}
            value={value}
            // The animated pill marks the active item, so drop the toggle's own bg states
            className={cn(
              'relative h-[38px] rounded-[7px]! px-3! text-[13px] font-medium md:h-[30px]',
              'hover:bg-transparent data-[state=on]:bg-transparent',
              fullWidth && 'min-w-0 flex-1 px-1!',
              mono && 'font-mono text-xs font-semibold',
              active ? 'text-foreground' : 'text-secondary-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                className="absolute inset-0 rounded-[7px] bg-card shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
            <span className="relative truncate">{itemLabel}</span>
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
