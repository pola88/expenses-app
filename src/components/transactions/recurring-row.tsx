import { useTranslations } from 'next-intl';
import { CategoryIcon } from '@/components/category-icon';
import { getInitials } from '@/components/initials';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { formatAmount, formatShortAmount } from '@/lib/money';
import { getTemplateName } from '@/lib/hooks/useRecurring';
import type { RecurringTemplate } from '@/types/movement';
import { cn } from '@/lib/utils';

type RecurringRowProps = {
  template: RecurringTemplate;
  disabled: boolean;
  onEdit: () => void;
  onToggle: () => void;
};

export function RecurringRow({ template, disabled, onEdit, onToggle }: RecurringRowProps) {
  const t = useTranslations('recurringTransaction');
  const { recurringActive: active, amount, currency } = template;
  const isExpense = template.type === 'expense';
  const name = getTemplateName(template);
  const sign = isExpense ? '−' : '+';
  const toggleLabel = active ? t('pauseItem', { name }) : t('resumeItem', { name });

  const content = (
    <>
      <CategoryIcon
        icon={isExpense ? template.category.icon : '↑'}
        color={isExpense ? template.category.color : undefined}
        className={cn(!isExpense && 'bg-income-tint text-income', !active && 'opacity-50')}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn('truncate text-sm font-medium', !active && 'text-secondary-foreground')}
        >
          {name}
        </span>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate">
            {t('day', { day: template.recurringDay })} ·{' '}
            {isExpense ? template.category.name : getInitials(template.user.name)}
          </span>
          {!active && (
            <span className="rounded-[5px] bg-muted px-1.5 py-px font-medium text-secondary-foreground">
              {t('paused')}
            </span>
          )}
        </span>
      </span>
      <span
        className={cn(
          'text-right font-mono text-[13px] font-medium whitespace-nowrap md:text-sm',
          !active ? 'text-muted-foreground' : isExpense ? 'text-expense' : 'text-income'
        )}
      >
        <span className="md:hidden">{`${sign} ${formatShortAmount(amount, currency)}`}</span>
        <span className="hidden md:inline">{`${sign} ${formatAmount(amount)}`}</span>{' '}
        <span className="block text-[11px] text-muted-foreground md:inline">{currency}</span>
      </span>
    </>
  );

  return (
    <li className="flex items-center gap-2 py-1.5 md:gap-3 md:py-3">
      {/* Desktop: buttons. Mobile: tapping the row edits and the switch pauses. */}
      <div className="hidden min-w-0 flex-1 items-center gap-3 md:flex">{content}</div>
      <button
        type="button"
        onClick={onEdit}
        aria-label={t('editItem', { name })}
        className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 text-left md:hidden"
      >
        {content}
      </button>

      <div className="hidden w-[150px] shrink-0 justify-end gap-1.5 md:flex">
        <Button variant="outline" size="row" onClick={onEdit}>
          {t('edit')}
        </Button>
        <Button
          variant="outline"
          size="row"
          disabled={disabled}
          aria-label={toggleLabel}
          onClick={onToggle}
          className={cn(active && 'text-expense hover:text-expense')}
        >
          {active ? t('pause') : t('resume')}
        </Button>
      </div>
      <Switch
        checked={active}
        disabled={disabled}
        onCheckedChange={onToggle}
        aria-label={toggleLabel}
        className="md:hidden"
      />
    </li>
  );
}
