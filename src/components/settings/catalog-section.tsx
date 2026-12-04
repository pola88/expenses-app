'use client';

import { useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';
import type { useClients, useInvoiceItems } from '@/actions/invoices';
import { EmptyState } from '@/components/empty-state';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { SettingsCard, SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import { ResponsiveModal } from '@/components/ui/responsive-modal';

type Entry = { id: string; archivedAt: string | null };
type Catalog = ReturnType<typeof useClients> | ReturnType<typeof useInvoiceItems>;

type CatalogSectionProps<T extends Entry> = {
  namespace: 'settings.clients' | 'settings.invoiceItems';
  items: T[];
  catalog: Pick<Catalog, 'isLoading' | 'save' | 'archive'>;
  title: (item: T) => string;
  detail: (item: T) => string;
  form: (props: { item?: T; onSubmit: (data: object) => void; isPending: boolean }) => ReactNode;
};

/** Lista de /settings con alta, edición y archivado. */
export function CatalogSection<T extends Entry>({
  namespace,
  items,
  catalog: { isLoading, save, archive },
  title,
  detail,
  form,
}: CatalogSectionProps<T>) {
  const t = useTranslations(namespace);
  const tCatalog = useTranslations('settings.catalog');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<T>();

  const openForm = (item?: T) => {
    setEditing(item);
    setOpen(true);
  };
  const submit = (data: object) =>
    save.mutate(
      { id: editing?.id, data },
      {
        onSuccess: () => {
          setOpen(false);
          toast.success(tCatalog('saved'));
        },
      }
    );
  // Los archivados van al final
  const sorted = [...items].sort((a, b) => Number(!!a.archivedAt) - Number(!!b.archivedAt));

  return (
    <SettingsSection
      wide
      title={t('title')}
      description={t('description')}
      action={
        <Button size="md" onClick={() => openForm()}>
          <Plus /> {t('new')}
        </Button>
      }
    >
      {isLoading ? (
        <RowsSkeleton />
      ) : sorted.length === 0 ? (
        <EmptyState title={t('empty')} description={t('emptyCta')} />
      ) : (
        <SettingsCard>
          <ul className="divide-y divide-border-soft">
            {sorted.map((item) => (
              <li key={item.id} className="flex items-center gap-3.5 py-2.5">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{title(item)}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {item.archivedAt ? tCatalog('archived') : detail(item)}
                  </span>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button
                    variant="outline"
                    size="row"
                    className="h-10 md:h-[30px]"
                    onClick={() => openForm(item)}
                  >
                    {tCatalog('edit')}
                  </Button>
                  <Button
                    variant="outline"
                    size="row"
                    className="h-10 md:h-[30px]"
                    disabled={archive.isPending}
                    onClick={() => archive.mutate({ id: item.id, archived: !item.archivedAt })}
                  >
                    {item.archivedAt ? tCatalog('restore') : tCatalog('archive')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </SettingsCard>
      )}

      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title={editing ? t('editTitle') : t('new')}
      >
        {form({ item: editing, onSubmit: submit, isPending: save.isPending })}
      </ResponsiveModal>
    </SettingsSection>
  );
}
