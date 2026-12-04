'use client';

import { useInvoiceItems } from '@/actions/invoices';
import { CatalogSection } from '@/components/settings/catalog-section';
import { InvoiceItemForm } from '@/components/settings/invoice-item-form';
import { formatMoney } from '@/lib/money';

export default function InvoiceItemsPage() {
  const invoiceItems = useInvoiceItems();

  return (
    <CatalogSection
      namespace="settings.invoiceItems"
      items={invoiceItems.items}
      catalog={invoiceItems}
      title={(item) => item.description}
      detail={(item) => formatMoney(item.rate, item.currency)}
      form={({ item, ...props }) => (
        <InvoiceItemForm key={item?.id ?? 'new'} defaultValues={item} {...props} />
      )}
    />
  );
}
