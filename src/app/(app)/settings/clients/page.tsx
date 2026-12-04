'use client';

import { useClients } from '@/actions/invoices';
import { CatalogSection } from '@/components/settings/catalog-section';
import { PartyForm } from '@/components/settings/party-form';

export default function ClientsPage() {
  const clients = useClients();

  return (
    <CatalogSection
      namespace="settings.clients"
      items={clients.items}
      catalog={clients}
      title={(client) => client.name}
      detail={(client) => `${client.city}, ${client.country}`}
      form={({ item, ...props }) => (
        <PartyForm key={item?.id ?? 'new'} defaultValues={item} {...props} />
      )}
    />
  );
}
