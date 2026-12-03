'use client';

import { useTranslations } from 'next-intl';
import { useTelegramLink } from '@/actions/settings';
import { RowsSkeleton } from '@/components/rows-skeleton';
import { SettingsCard, SettingsSection } from '@/components/settings/settings-section';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function TelegramPage() {
  const t = useTranslations('settings.telegram');
  const { linked, isLoading, generate, refresh } = useTelegramLink();

  if (isLoading) return <RowsSkeleton />;

  if (linked) {
    return (
      <SettingsSection title={t('title')}>
        <SettingsCard className="flex flex-col gap-1 py-4">
          <p className="text-sm font-medium text-income">{t('linkedTitle')}</p>
          <p className="text-[13px] text-secondary-foreground">{t('linkedDescription')}</p>
        </SettingsCard>
      </SettingsSection>
    );
  }

  const code = generate.data;
  const currentStep = code ? 2 : 1;
  const steps = [
    { n: 1, title: t('step1Title'), description: t('step1Description') },
    { n: 2, title: t('step2Title'), description: t('step2Description') },
    { n: 3, title: t('step3Title'), description: t('step3Description') },
  ];

  return (
    <SettingsSection title={t('title')} description={t('notLinkedDescription')}>
      <SettingsCard className="py-1.5">
        <ol className="divide-y divide-border-soft">
          {steps.map(({ n, title, description }) => (
            <li
              key={n}
              aria-current={n === currentStep ? 'step' : undefined}
              className="flex gap-3.5 py-4"
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold',
                  n === currentStep
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-secondary-foreground'
                )}
              >
                {n}
              </span>
              <div className="flex flex-col gap-1 pt-1">
                <span className="text-sm font-medium">{title}</span>
                <span className="text-[13px] text-secondary-foreground">{description}</span>
              </div>
            </li>
          ))}
        </ol>
      </SettingsCard>

      {code ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <code className="min-w-0 flex-1 truncate rounded-[9px] border bg-sidebar px-3 font-mono text-sm leading-[38px]">
              /start {code.code}
            </code>
            {code.deepLink && (
              <Button asChild size="md" className="h-10">
                <a href={code.deepLink} target="_blank" rel="noopener noreferrer">
                  {t('openInTelegram')}
                </a>
              </Button>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 text-[13px] text-secondary-foreground">
            <span>{t('expiresIn', { minutes: code.expiresInMinutes })}</span>
            <Button variant="outline" size="row" onClick={refresh} className="h-10 md:h-8">
              {t('checkStatus')}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          size="md"
          onClick={() => generate.mutate()}
          disabled={generate.isPending}
          className="h-11 self-start md:h-10"
        >
          {generate.isPending ? t('generating') : t('generateCode')}
        </Button>
      )}
    </SettingsSection>
  );
}
