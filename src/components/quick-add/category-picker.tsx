import { useTranslations } from 'next-intl';
import { useGetCategories } from '@/actions/api-calls';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type CategoryPickerProps = { value?: string; onChange: (id: string) => void };

export function CategoryPicker({ value, onChange }: CategoryPickerProps) {
  const t = useTranslations('quickAdd.expense');
  const { categories, isLoading } = useGetCategories();

  if (isLoading) return <Skeleton className="h-20 rounded-[10px]" />;
  if (categories.length === 0) {
    return <p className="text-[13px] text-muted-foreground">{t('noCategories')}</p>;
  }

  return (
    <div
      role="group"
      aria-label={t('category')}
      className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto p-px"
    >
      {categories.map(({ id, name, color }) => {
        const selected = id === value;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(id)}
            style={selected ? { backgroundColor: `${color}1F` } : undefined}
            className={cn(
              'flex h-10 items-center gap-1.5 rounded-[10px] border px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:h-[34px] md:rounded-lg md:text-[13px]',
              selected ? 'border-foreground font-semibold' : 'border-border bg-card'
            )}
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-[2px]"
              style={{ backgroundColor: color }}
            />
            {name}
          </button>
        );
      })}
    </div>
  );
}
