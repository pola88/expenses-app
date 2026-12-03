'use client';

import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { parseMonthParam, monthToParam } from '@/lib/month';

/** `compact`: versión chica para usar al lado del título en desktop. */
export function MonthNavigator({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selected = parseMonthParam(searchParams.get('month'));
  const month = selected.toLocaleDateString('es-AR', {
    month: 'long',
    timeZone: 'UTC',
  });
  const label = `${month} ${selected.getUTCFullYear()}`;

  const navigate = (delta: -1 | 1) => {
    const next = new Date(Date.UTC(selected.getUTCFullYear(), selected.getUTCMonth() + delta, 1));
    const params = new URLSearchParams(searchParams.toString());
    params.set('month', monthToParam(next));
    router.push(`${pathname}?${params.toString()}`);
  };

  const buttonClass = cn(
    'size-11 rounded-xl',
    compact ? 'md:size-7 md:rounded-[7px]' : 'md:size-8'
  );

  return (
    <div
      className={cn(
        'flex w-full items-center justify-between',
        compact ? 'md:w-auto md:gap-1' : 'md:w-80'
      )}
    >
      <Button
        variant="outline"
        size="icon"
        aria-label={t('prevMonth')}
        onClick={() => navigate(-1)}
        className={buttonClass}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span
        className={cn(
          'inline-block text-center text-lg font-semibold first-letter:uppercase',
          compact ? 'md:min-w-[130px] md:text-sm md:font-medium' : 'md:text-[22px]'
        )}
      >
        {label}
      </span>
      <Button
        variant="outline"
        size="icon"
        aria-label={t('nextMonth')}
        onClick={() => navigate(1)}
        className={buttonClass}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
