import { TelegramLink } from '@prisma/client';
import Decimal from 'decimal.js';
import { getWalletBalance } from '@/services/wallet.service';
import { getDebts } from '@/services/debt.service';
import { formatMoney } from '@/lib/money';
import { sendMessage } from '../client';
import { linkCtx } from '../sharing';

export async function handleSaldo(link: TelegramLink) {
  const ctx = linkCtx(link);
  const [balance, debts] = await Promise.all([getWalletBalance(ctx), getDebts(ctx)]);

  const lines = [
    `💰 Saldo actual`,
    formatMoney(balance.ARS, 'ARS'),
    formatMoney(balance.USD, 'USD'),
  ];

  for (const debt of debts) {
    const name = debt.name ?? 'Alguien';
    for (const currency of ['ARS', 'USD'] as const) {
      const amount = new Decimal(debt[currency]);
      if (amount.isZero()) continue;
      const money = formatMoney(amount.abs().toFixed(2), currency);
      lines.push(amount.gt(0) ? `🟢 ${name} te debe ${money}` : `🔴 Le debés ${money} a ${name}`);
    }
  }

  await sendMessage(link.telegramChatId, lines.join('\n'));
}
