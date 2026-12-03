'use client';

import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useIsDesktop } from '@/lib/hooks/useIsDesktop';
import { cn } from '@/lib/utils';

type ResponsiveModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** En mobile el título queda solo para lectores de pantalla. */
  hideTitleOnMobile?: boolean;
  children: ReactNode;
};

/** Diálogo centrado en desktop, hoja inferior en mobile. */
export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  hideTitleOnMobile,
  children,
}: ResponsiveModalProps) {
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          aria-describedby={undefined}
          className="max-h-[92dvh] grid-cols-[minmax(0,1fr)] gap-4.5 overflow-y-auto rounded-2xl px-6 pt-5.5 pb-6 sm:max-w-[480px]"
        >
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
          </DialogHeader>
          {children}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[92dvh] overflow-y-auto rounded-t-3xl px-4.5 pt-2.5 pb-7.5"
      >
        <SheetHeader className="p-0">
          <span aria-hidden="true" className="mx-auto h-1 w-9 rounded-full bg-input" />
          <SheetTitle className={cn('mt-3 text-lg font-semibold', hideTitleOnMobile && 'sr-only')}>
            {title}
          </SheetTitle>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}
