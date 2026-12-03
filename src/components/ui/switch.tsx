'use client';

import * as React from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'group/switch flex h-11 w-[52px] shrink-0 items-center justify-center outline-none disabled:opacity-50',
        className
      )}
      {...props}
    >
      <span className="block h-6 w-10 rounded-full bg-[#8a8883] p-[3px] transition-colors group-focus-visible/switch:ring-3 group-focus-visible/switch:ring-ring/50 group-data-[state=checked]/switch:bg-primary">
        <SwitchPrimitive.Thumb className="block size-[18px] rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-4" />
      </span>
    </SwitchPrimitive.Root>
  );
}

export { Switch };
