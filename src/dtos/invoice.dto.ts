import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);
const money = z
  .string()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, 'Monto inválido')
  .refine((v) => /[1-9]/.test(v), 'Tiene que ser mayor a 0');
const currency = z.enum(['ARS', 'USD']);

const addressFields = {
  name: text(120),
  address: text(200),
  city: text(100),
  state: optionalText(100),
  postalCode: optionalText(20),
  country: text(100),
  taxId: optionalText(50),
  customFields: z
    .array(z.object({ label: text(50), value: text(100) }))
    .max(10)
    .nullish()
    // Older invoices don't have this field
    .transform((v) => v ?? []),
};
const email = z.string().trim().email().max(200);

export const issuerSchema = z.object({ ...addressFields, email });
export const clientSchema = z.object({
  ...addressFields,
  email: z
    .union([email, z.literal('')])
    .nullish()
    .transform((v) => v || null),
});
/** Data frozen on an issued invoice. */
export const partySchema = clientSchema;

export const invoiceItemSchema = z.object({ description: text(200), rate: money, currency });
export const archiveSchema = z.object({ archived: z.boolean() });

const invoiceFields = z.object({
  clientId: z.string().min(1),
  /** Empty: assigned automatically on issue. Uppercased, so "inv-1" and "INV-1" are the same. */
  number: z
    .string()
    .trim()
    .toUpperCase()
    .max(30)
    .regex(/^[A-Z0-9._/-]*$/, 'Número inválido')
    .nullish()
    .transform((v) => v || null),
  currency,
  date: z.coerce.date(),
  dueDate: z.coerce.date(),
  recurringDay: z.number().int().min(1).max(31).nullish(),
  lines: z
    .array(
      z.object({
        description: text(200),
        quantity: z
          .string()
          .regex(/^\d{1,4}(\.\d{1,2})?$/, 'Cantidad inválida')
          .refine((v) => /[1-9]/.test(v), 'Tiene que ser mayor a 0'),
        rate: money,
      })
    )
    .min(1)
    .max(50),
});
const dueAfterDate = {
  check: (d: { date: Date; dueDate: Date }) => d.dueDate >= d.date,
  error: { message: 'El vencimiento no puede ser anterior a la fecha', path: ['dueDate'] },
};

export const updateInvoiceSchema = invoiceFields.refine(dueAfterDate.check, dueAfterDate.error);
export const createInvoiceSchema = invoiceFields
  .extend({ isRecurring: z.boolean().default(false) })
  .refine(dueAfterDate.check, dueAfterDate.error)
  .refine((d) => !d.isRecurring || !!d.recurringDay, {
    message: 'Elegí un día',
    path: ['recurringDay'],
  });

export const nextNumberSchema = z.object({
  date: z.coerce.date(),
  invoiceId: z.string().min(1).optional(),
});

/** Today's date according to the browser. */
export const duplicateInvoiceSchema = z.object({ date: z.coerce.date() });
export const recurringActiveSchema = z.object({ active: z.boolean() });

export const createPaymentSchema = z
  .object({
    amount: money,
    date: z.coerce.date(),
    incomeMode: z.enum(['create', 'link', 'none']),
    incomeId: z.string().min(1).optional(),
  })
  .refine((d) => d.incomeMode !== 'link' || !!d.incomeId, {
    message: 'Elegí un ingreso',
    path: ['incomeId'],
  });

export type IssuerInput = z.infer<typeof issuerSchema>;
export type ClientInput = z.infer<typeof clientSchema>;
export type InvoiceItemInput = z.infer<typeof invoiceItemSchema>;
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type UpdateInvoiceInput = z.infer<typeof updateInvoiceSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
