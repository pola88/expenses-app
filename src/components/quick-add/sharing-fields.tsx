'use client';

import { useTranslations } from 'next-intl';
import { useGetHousehold } from '@/actions/api-calls';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { formatMoney } from '@/lib/money';
import { equalSplit, type SplitEntry } from '@/lib/split';
import { useSplitPreview } from '@/lib/hooks/useSplitPreview';

export type SharingValue = { shared: boolean; split?: SplitEntry[]; settled: boolean };

type SharingFieldsProps = {
  kind: 'expense' | 'income' | 'exchange';
  /** Amount being split (for an exchange, what is given). */
  amount?: string;
  currency: 'ARS' | 'USD';
  value: SharingValue;
  onChange: (value: SharingValue) => void;
  /** Only who loaded a movement can change whether it is shared. */
  scopeLocked?: boolean;
};

export function SharingFields({
  kind,
  amount,
  currency,
  value,
  onChange,
  scopeLocked,
}: SharingFieldsProps) {
  const t = useTranslations('quickAdd.sharing');
  const { household } = useGetHousehold();
  const members = household?.members ?? [];
  const split = value.split ?? equalSplit(members.map((m) => m.id));
  const preview = useSplitPreview(amount, split);

  // Wait for the members; alone in the household there is nothing to share
  if (!household || (members.length < 2 && !value.shared)) return null;

  const setPercent = (userId: string, percent: string) =>
    onChange({
      ...value,
      split: split.map((s) => (s.userId === userId ? { ...s, percent } : s)),
    });

  return (
    <div className="flex flex-col gap-3 rounded-xl border px-3 py-2.5">
      <label className="flex items-center justify-between gap-3 text-sm font-medium">
        <span className="flex flex-col">
          {t('share')}
          {scopeLocked && (
            <span className="text-xs font-normal text-muted-foreground">{t('lockedNote')}</span>
          )}
        </span>
        <Switch
          checked={value.shared}
          disabled={scopeLocked}
          onCheckedChange={(shared) =>
            onChange({
              shared,
              split: shared ? split : undefined,
              settled: shared && value.settled,
            })
          }
        />
      </label>

      {value.shared && (
        <>
          <p className="text-xs text-muted-foreground">{t(`payerNote.${kind}`)}</p>
          <ul className="flex flex-col gap-2">
            {split.map((entry) => {
              const member = members.find((m) => m.id === entry.userId);
              const part = preview.parts.get(entry.userId);
              return (
                <li key={entry.userId} className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {member?.name ?? t('formerMember')}
                  </span>
                  <span className="w-24 text-right font-mono text-xs text-muted-foreground">
                    {part ? formatMoney(part, currency) : '—'}
                  </span>
                  <div className="flex w-24 items-center gap-1">
                    <Input
                      value={entry.percent}
                      onChange={(e) => setPercent(entry.userId, e.target.value)}
                      aria-label={t('percentOf', { name: member?.name ?? '' })}
                      inputMode="decimal"
                      className="h-9 text-right font-mono"
                    />
                    <span className="text-xs text-muted-foreground">%</span>
                  </div>
                </li>
              );
            })}
          </ul>
          {!preview.complete && (
            <p className="text-xs text-destructive">
              {preview.total ? t('mustAddUp', { total: preview.total }) : t('invalidPercent')}
            </p>
          )}

          <label className="flex items-center justify-between gap-3 border-t pt-2 text-sm">
            <span className="flex flex-col">
              {t('settled')}
              <span className="text-xs text-muted-foreground">{t(`settledNote.${kind}`)}</span>
            </span>
            <Switch
              checked={value.settled}
              onCheckedChange={(settled) => onChange({ ...value, split, settled })}
            />
          </label>
        </>
      )}
    </div>
  );
}
