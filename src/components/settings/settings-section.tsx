import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type SettingsSectionProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Sin límite de ancho (para listas). */
  wide?: boolean;
  children: ReactNode;
};

export function SettingsSection({
  title,
  description,
  action,
  wide,
  children,
}: SettingsSectionProps) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-4', !wide && 'max-w-[640px]')}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          {description && <p className="text-sm text-secondary-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SettingsCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-2xl border bg-card px-4 md:rounded-[14px] md:px-5', className)}>
      {children}
    </div>
  );
}
