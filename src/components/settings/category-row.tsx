import { useTranslations } from 'next-intl';
import type { CategoryWithUsage } from '@/actions/api-calls';
import { CategoryIcon } from '@/components/category-icon';
import { Button } from '@/components/ui/button';

type CategoryRowProps = {
  category: CategoryWithUsage;
  confirming: boolean;
  deleting: boolean;
  onEdit: () => void;
  onAskDelete: () => void;
  onDelete: () => void;
  onCancelDelete: () => void;
};

export function CategoryRow({
  category,
  confirming,
  deleting,
  onEdit,
  onAskDelete,
  onDelete,
  onCancelDelete,
}: CategoryRowProps) {
  const t = useTranslations('settings.categories');

  return (
    <li className="flex items-center gap-3.5 py-2.5" onMouseLeave={onCancelDelete}>
      <CategoryIcon
        icon={category.icon}
        color={category.color}
        className="size-[34px] rounded-[9px] text-base md:size-[34px]"
      />
      <div className="flex min-w-0 flex-1 flex-col md:flex-row md:items-center md:gap-4">
        <span className="truncate text-sm font-medium md:flex-1">{category.name}</span>
        <span className="text-xs text-muted-foreground md:w-40 md:text-[13px]">
          {t('usage', { count: category._count.expenses })}
        </span>
      </div>
      <div className="flex shrink-0 gap-1.5">
        <Button variant="outline" size="row" className="h-10 md:h-[30px]" onClick={onEdit}>
          {t('edit')}
        </Button>
        <Button
          variant={confirming ? 'destructive' : 'outline'}
          size="row"
          disabled={deleting}
          onClick={confirming ? onDelete : onAskDelete}
          className="h-10 text-expense hover:text-expense md:h-[30px]"
        >
          {confirming ? t('deleteConfirm') : t('delete')}
        </Button>
      </div>
    </li>
  );
}
