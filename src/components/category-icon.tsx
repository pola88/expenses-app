import { cn } from '@/lib/utils';

type TileProps = {
  icon: string;
  /** Color pleno. El fondo usa el mismo color al 13% (hex + "22"). */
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
