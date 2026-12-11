'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { parseScope, type Scope } from '@/lib/scope';

/** Personal or household view, kept in the URL (`?scope=household`) next to the month. */
export function useScope() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const scope = parseScope(searchParams.get('scope'));

  const setScope = (next: Scope) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'personal') params.delete('scope');
    else params.set('scope', next);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  return { scope, setScope };
}
