import { TelegramLink } from '@prisma/client';
import {
  getWalletSummary,
  getCategoryBreakdown,
  type WalletSummary,
} from '@/services/wallet.service';
import { formatMoney } from '@/lib/money';
import { ensureRecurringSynced } from '@/services/recurring.service';
import { sendMessage } from '../client';
import { linkCtx } from '../sharing';

type Pair = { ARS: string; USD: string };
const both = (pair: Pair) => `${formatMoney(pair.ARS, 'ARS')} · ${formatMoney(pair.USD, 'USD')}`;

function monthLines(month: WalletSummary['month'], withSettlements: boolean) {
  return [
    `Ingresos: ${both(month.incomes)}`,
    `Gastos: ${both(month.expenses)}`,
    `Cambios: ${both(month.exchanges)}`,
    ...(withSettlements ? [`Deudas: ${both(month.settlements)}`] : []),
    `Resultado: ${both(month.net)}`,
  ];
}

export async function handleResumen(link: TelegramLink) {
  const ctx = linkCtx(link);
  const now = new Date();
  // The queries run in parallel, so we sync first so all of them see the same data.
  await ensureRecurringSynced(ctx);
  const [personal, household, breakdown] = await Promise.all([
    getWalletSummary('personal', ctx, now),
    getWalletSummary('household', ctx, now),
    getCategoryBreakdown('personal', ctx, now),
  ]);

  const monthLabel = now.toLocaleDateString('es-AR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const lines = [
    `📊 Resumen de ${monthLabel}`,
    '',
    '👤 Personal',
    ...monthLines(personal.month, true),
  ];

  const withSpend = breakdown.filter((c) => c.ARS !== '0.00' || c.USD !== '0.00');
  if (withSpend.length > 0) {
    lines.push('', 'Por categoría:');
    for (const cat of withSpend) {
      const parts = [];
      if (cat.ARS !== '0.00') parts.push(formatMoney(cat.ARS, 'ARS'));
      if (cat.USD !== '0.00') parts.push(formatMoney(cat.USD, 'USD'));
      lines.push(`${cat.icon} ${cat.name} — ${parts.join(' · ')}`);
    }
  }

  lines.push('', '🏠 Hogar', ...monthLines(household.month, false));

  if (personal.balance) lines.push('', `Saldo: ${both(personal.balance)}`);

  await sendMessage(link.telegramChatId, lines.join('\n'));
}
