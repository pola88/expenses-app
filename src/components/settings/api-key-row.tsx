import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { formatFullDate } from '@/lib/date';
import type { ApiKey } from '@/types/api-key';

type ApiKeyRowProps = {
  apiKey: ApiKey;
  confirming: boolean;
  revoking: boolean;
  onAskRevoke: () => void;
  onRevoke: () => void;
  onCancelRevoke: () => void;
};

export function ApiKeyRow({
  apiKey,
  confirming,
  revoking,
  onAskRevoke,
  onRevoke,
  onCancelRevoke,
}: ApiKeyRowProps) {
  const t = useTranslations('settings.api');

  return (
    <li className="flex items-center gap-3.5 py-3" onMouseLeave={onCancelRevoke}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{apiKey.name}</span>
        <span className="truncate text-xs text-muted-foreground md:text-[13px]">
          <code className="font-mono">{apiKey.prefix}…</code>
          {' · '}
          {t('createdAt', { date: formatFullDate(apiKey.createdAt) })}
          {' · '}
          {apiKey.lastUsedAt
            ? t('lastUsed', { date: formatFullDate(apiKey.lastUsedAt) })
            : t('neverUsed')}
        </span>
      </div>
      <Button
        variant={confirming ? 'destructive' : 'outline'}
        size="row"
        disabled={revoking}
        onClick={confirming ? onRevoke : onAskRevoke}
        className="h-10 shrink-0 text-expense hover:text-expense md:h-[30px]"
      >
        {confirming ? t('revokeConfirm') : t('revoke')}
      </Button>
    </li>
  );
}
