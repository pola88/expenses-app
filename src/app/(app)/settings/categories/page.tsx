'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import { useGetCategoriesWithUsage } from '@/actions/api-calls';
import { useDeleteCategory, useSaveCategory } from '@/actions/settings';
import { EmptyState } from '@/components/empty-state';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { CategoryForm } from '@/components/settings/category-form';
import { CategoryRow } from '@/components/settings/category-row';
import { SettingsCard, SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import type { Category } from '@/types/movement';

export default function CategoriasPage() {
  const t = useTranslations('settings.categories');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const { categories, isLoading } = useGetCategoriesWithUsage();

  const save = useSaveCategory((edited) => {
    setDialogOpen(false);
    toast.success(edited ? t('updated') : t('created'));
  });
  const remove = useDeleteCategory({
    onSuccess: () => toast.success(t('deleted')),
    onSettled: () => setConfirmDeleteId(null),
  });

  const openForm = (category: Category | null) => {
    setEditing(category);
    setDialogOpen(true);
  };

  return (
    <SettingsSection
      wide
      title={t('title')}
      description={t('description')}
      action={
        <Button size="md" onClick={() => openForm(null)}>
          <Plus /> {t('new')}
        </Button>
      }
    >
      {isLoading ? (
        <RowsSkeleton />
      ) : categories.length === 0 ? (
        <EmptyState title={t('empty')} description={t('emptyCta')} />
      ) : (
        <SettingsCard>
          <ul className="divide-y divide-border-soft">
            {categories.map((category) => (
              <CategoryRow
                key={category.id}
                category={category}
                confirming={confirmDeleteId === category.id}
                deleting={remove.isPending}
                onEdit={() => openForm(category)}
                onAskDelete={() => setConfirmDeleteId(category.id)}
                onDelete={() => remove.mutate(category.id)}
                onCancelDelete={() => setConfirmDeleteId(null)}
              />
            ))}
          </ul>
        </SettingsCard>
      )}

      <ResponsiveModal
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? t('editTitle') : t('newTitle')}
      >
        <CategoryForm
          key={editing?.id ?? 'new'}
          defaultValues={
            editing ? { name: editing.name, icon: editing.icon, color: editing.color } : undefined
          }
          onSubmit={(data) => save.mutate({ id: editing?.id, data })}
          isPending={save.isPending}
        />
      </ResponsiveModal>
    </SettingsSection>
  );
}
