import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ExpenseForm } from '@/components/quick-add/expense-form';
import { IncomeForm } from '@/components/quick-add/income-form';
import { ResponsiveModal } from '@/components/ui/responsive-modal';
import { toDateInput } from '@/lib/date';
import type { RecurringTemplate } from '@/types/movement';

type RecurringEditModalProps = { template: RecurringTemplate | null; onClose: () => void };

export function RecurringEditModal({ template, onClose }: RecurringEditModalProps) {
  const t = useTranslations('recurringTransaction');

  const handleSuccess = () => {
    onClose();
    toast.success(t('updatedToast'));
  };

  return (
    <ResponsiveModal
      open={!!template}
      onOpenChange={(open) => !open && onClose()}
      title={t('editTitle')}
    >
      {template && <EditForm template={template} onSuccess={handleSuccess} />}
    </ResponsiveModal>
  );
}

function EditForm({ template, onSuccess }: { template: RecurringTemplate; onSuccess: () => void }) {
  const values = {
    amount: template.amount,
    currency: template.currency,
    description: template.description,
    date: toDateInput(template.date),
    isRecurring: true,
    recurringDay: template.recurringDay,
  };

  if (template.type === 'income') {
    return <IncomeForm editId={template.id} initialValues={values} onSuccess={onSuccess} />;
  }
  return (
    <ExpenseForm
      editId={template.id}
      initialValues={{ ...values, categoryId: template.categoryId }}
      onSuccess={onSuccess}
    />
  );
}
