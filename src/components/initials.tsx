import { cn } from '@/lib/utils';

const SIZES = {
  sm: 'size-[22px] bg-muted text-[9px]',
  md: 'size-[34px] bg-[#e2dfd8] text-xs',
  lg: 'size-10 bg-[#e2dfd8] text-[13px]',
};

type InitialsProps = {
  name: string | null;
  size?: keyof typeof SIZES;
};

export function Initials({ name, size = 'sm' }: InitialsProps) {
  return (
    <span
      title={name ?? undefined}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-semibold text-[#4a4945]',
        SIZES[size]
      )}
    >
      {getInitials(name)}
    </span>
  );
}

export function getInitials(name: string | null) {
  const words = (name ?? '').split(' ').filter(Boolean).slice(0, 2);
  return words.map((w) => w[0].toUpperCase()).join('') || '?';
}
