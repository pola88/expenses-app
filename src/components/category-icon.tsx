import { cn } from '@/lib/utils';

type TileProps = {
  icon: string;
  /** Solid color. The background uses the same color at 13% (hex + "22"). */
  color?: string;
  className?: string;
};

export function CategoryIcon({ icon, color, className }: TileProps) {
  return (
    <span
      aria-hidden="true"
      style={color ? { backgroundColor: `${color}22`, color } : undefined}
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-[10px] text-base font-semibold md:size-[30px] md:rounded-lg md:text-sm',
        className
      )}
    >
      {icon}
    </span>
  );
}
