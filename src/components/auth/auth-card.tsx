import type { ReactNode } from 'react';
import Link from 'next/link';

type AuthCardProps = {
  title: string;
  subtitle: string;
  footer: { text: string; link: string; href: string };
  children: ReactNode;
};

export function AuthCard({ title, subtitle, footer, children }: AuthCardProps) {
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-4.5 rounded-2xl border bg-card p-6 shadow-[0_8px_24px_rgba(0,0,0,0.05)] md:p-7">
      <div className="flex flex-col gap-1">
        <h1 className="text-[22px] font-semibold">{title}</h1>
        <p className="text-sm text-secondary-foreground">{subtitle}</p>
      </div>
      {children}
      <p className="text-center text-sm text-secondary-foreground">
        {footer.text}{' '}
        <Link href={footer.href} className="text-foreground underline hover:text-muted-foreground">
          {footer.link}
        </Link>
      </p>
    </div>
  );
}

export function AuthError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  );
}
