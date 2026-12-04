import { useFieldArray, type UseFormReturn } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useInvoiceItems } from '@/actions/invoices';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { invoiceTotal } from '@/lib/invoice';
import { formatMoney } from '@/lib/money';
import type { InvoiceItem } from '@/types/invoice';
import type { InvoiceFormValues } from './invoice-form';
import { LineDescriptionInput } from './line-description-input';

export function InvoiceLinesField({ form }: { form: UseFormReturn<InvoiceFormValues> }) {
  const t = useTranslations('invoices.form');
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitted },
  } = form;
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  const { items } = useInvoiceItems();
  const [currency, lines] = watch(['currency', 'lines']);
  const available = items.filter((item) => !item.archivedAt && item.currency === currency);

  const selectItem = (i: number, item: InvoiceItem) => {
    const options = { shouldDirty: true, shouldValidate: isSubmitted };
    setValue(`lines.${i}.description`, item.description, options);
    setValue(`lines.${i}.rate`, item.rate, options);
  };

  return (
    <div className="flex flex-col gap-3">
      {fields.map((field, i) => {
        const error = errors.lines?.[i];
        return (
          <div key={field.id} className="flex items-end gap-2 border-b border-border-soft pb-3">
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 md:grid-cols-[1fr_90px_130px]">
              <Field
                label={t('description')}
                htmlFor={`lines.${i}.description`}
                className="col-span-2 md:col-span-1"
              >
                <LineDescriptionInput
                  registration={register(`lines.${i}.description`)}
                  value={lines[i]?.description ?? ''}
                  items={available}
                  onSelect={(item) => selectItem(i, item)}
                  invalid={!!error?.description}
                  placeholder={available.length > 0 ? t('descriptionPlaceholder') : ''}
                />
              </Field>
              <Field label={t('quantity')} htmlFor={`lines.${i}.quantity`}>
                <Input
                  {...register(`lines.${i}.quantity`)}
                  id={`lines.${i}.quantity`}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  aria-invalid={!!error?.quantity}
                />
              </Field>
              <Field label={t('rate')} htmlFor={`lines.${i}.rate`}>
                <Input
                  {...register(`lines.${i}.rate`)}
                  id={`lines.${i}.rate`}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  aria-invalid={!!error?.rate}
                />
              </Field>
            </div>
            <Button
              variant="ghost"
              className="size-11 md:size-10"
              aria-label={t('removeLine')}
              disabled={fields.length === 1}
              onClick={() => remove(i)}
              type="button"
            >
              <Trash2 />
            </Button>
          </div>
        );
      })}
      {errors.lines && <p className="text-xs text-destructive">{t('invalidLines')}</p>}

      <div className="flex flex-col gap-2 md:flex-row">
        <Button
          type="button"
          variant="outline"
          className="h-11 md:h-10"
          onClick={() => append({ description: '', quantity: '1', rate: '' })}
        >
          <Plus /> {t('addLine')}
        </Button>
      </div>

      <div className="flex justify-between pt-2 text-sm font-semibold">
        <span>{t('total')}</span>
        <span className="font-mono">{formatMoney(invoiceTotal(lines), currency)}</span>
      </div>
    </div>
  );
}
