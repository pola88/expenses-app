export function Brand({ name }: { name: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex size-[26px] shrink-0 items-center justify-center rounded-[7px] bg-primary text-[13px] font-bold text-primary-foreground"
      >
        $
      </span>
      <span className="truncate text-[15px] font-semibold">{name}</span>
    </div>
  );
}
