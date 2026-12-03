import type { ReactNode } from 'react';

type PageHeaderProps = { title: string; children?: ReactNode; action?: ReactNode };

export function PageHeader({ title, children, action }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-center md:gap-5">
        <h1 className="text-lg font-semibold tracking-[-0.01em] md:text-[22px]">{title}</h1>
        {children}
      </div>
      {action}
    </header>
  );
}

export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-4 px-4.5 pt-4 pb-6 md:gap-5 md:px-6 md:pt-7 md:pb-9 lg:px-9">
      {children}
    </div>
  );
}
