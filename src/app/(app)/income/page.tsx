import { redirect } from 'next/navigation';

/** Income is now a filter on Transactions. The route is kept for old links. */
export default function IncomePage() {
  redirect('/transactions?type=income');
}
