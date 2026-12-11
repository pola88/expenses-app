'use client';

import { Sidebar } from './sidebar';
import { BottomNav } from './bottom-nav';
import { QuickAddSheet } from '@/components/quick-add/quick-add-sheet';
import { CurrentUserProvider } from '@/components/current-user-provider';

type Props = {
  user: { id: string; name: string; email: string; householdId: string };
  children: React.ReactNode;
};

export function AppShell({ user, children }: Props) {
  return (
    <CurrentUserProvider user={{ id: user.id, name: user.name }}>
      <div className="flex h-dvh bg-background">
        <div className="hidden md:flex">
          <Sidebar user={user} />
        </div>
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-background">
          <div className="flex-1 overflow-y-auto">{children}</div>
          <div className="md:hidden">
            <BottomNav />
          </div>
        </main>
        <QuickAddSheet />
      </div>
    </CurrentUserProvider>
  );
}
