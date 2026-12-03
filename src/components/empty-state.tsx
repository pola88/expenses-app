type EmptyStateProps = { title: string; description: string };

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border bg-card px-4 py-12 text-center md:rounded-[14px]">
      <p className="text-sm font-medium">{title}</p>
      <p className="text-[13px] text-muted-foreground">{description}</p>
    </div>
  );
}
