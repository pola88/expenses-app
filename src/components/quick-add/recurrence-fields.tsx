import { useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { MyToggle } from '@/components/toggle';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { MONTH_DAYS } from '@/lib/constants';
import { dayOfMonth, formatDate, todayInput } from '@/lib/date';
import { cn } from '@/lib/utils';

type RecurrenceFieldsProps = {
  date: string;
  dateRegistration: UseFormRegisterReturn;
  isRecurring: boolean;
  recurringDay?: number;
  onChange: (isRecurring: boolean, day?: number) => void;
  error?: string;
  /** En mobile arranca resumido en una línea, salvo que se esté editando. */
  startOpen: boolean;
};

export function RecurrenceFields({
  date,
  dateRegistration,
  isRecurring,
  recurringDay,
  onChange,
  error,
  startOpen,
}: RecurrenceFieldsProps) {
  const t = useTranslations('quickAdd.recurrence');
  const [open, setOpen] = useState(startOpen);

  const types = [
    { value: 'variable', label: t('variable') },
    { value: 'recurring', label: t('recurring') },
  ];
  const dateLabel = date ? formatDate(date) : '';

  return (
    <>
      {!open && (
        <div className="flex items-center justify-between px-0.5 text-sm text-secondary-foreground md:hidden">
          <span>
            {date === todayInput() ? t('today', { date: dateLabel }) : dateLabel} · {t('variable')}
          </span>
          <button type="button" onClick={() => setOpen(true)} className="min-h-11 px-2 underline">
            {t('change')}
          </button>
        </div>
      )}
      <div className={cn('grid grid-cols-2 gap-3', !open && 'hidden md:grid')}>
        <Field label={t('type')}>
          <MyToggle
            label={t('type')}
            items={types}
            currentValue={isRecurring ? 'recurring' : 'variable'}
            onChange={(v) =>
              v === 'recurring' ? onChange(true, recurringDay ?? dayOfMonth(date)) : onChange(false)
            }
            fullWidth
          />
        </Field>
        {isRecurring ? (
          <Field label={t('day')} htmlFor="recurringDay" error={error}>
            <NativeSelect
              id="recurringDay"
              value={recurringDay}
              onChange={(e) => onChange(true, parseInt(e.target.value, 10))}
            >
              {MONTH_DAYS.map((day) => (
                <option key={day} value={day}>
                  {t('dayOption', { day })}
                </option>
              ))}
            </NativeSelect>
          </Field>
        ) : (
          <Field label={t('date')} htmlFor="date">
            <Input {...dateRegistration} id="date" type="date" required />
          </Field>
        )}
      </div>
    </>
  );
}
