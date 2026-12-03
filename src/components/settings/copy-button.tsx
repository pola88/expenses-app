'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function CopyButton({ text }: { text: string }) {
  const t = useTranslations('settings.household');
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      variant="outline"
      size="md"
      onClick={handleCopy}
      className={cn('h-10 font-medium', copied && 'text-income hover:text-income')}
    >
      {copied ? t('copied') : t('copy')}
    </Button>
  );
}
