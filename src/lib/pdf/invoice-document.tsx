import { Document, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';
import { formatDateEn } from '@/lib/date';
import { formatAmountEn } from '@/lib/money';
import type { Invoice, Party } from '@/types/invoice';

const INK = '#1f2933';
const ACCENT = '#0f766e';
const TINT = '#f0f5f4';
const MUTED = '#6b7280';

const s = StyleSheet.create({
  page: {
    paddingTop: 44,
    paddingBottom: 40,
    fontFamily: 'Helvetica',
    fontSize: 9.5,
    lineHeight: 1.4,
    color: INK,
  },
  stripe: { position: 'absolute', top: 0, left: 0, right: 0, height: 8, backgroundColor: ACCENT },
  body: { paddingHorizontal: 48 },
  bold: { fontFamily: 'Helvetica-Bold' },
  label: { fontSize: 8, color: MUTED, marginBottom: 3 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28 },
  issuer: { width: 270 },
  issuerName: { fontFamily: 'Helvetica-Bold', fontSize: 15, marginBottom: 4 },
  heading: { alignItems: 'flex-end', maxWidth: 210 },
  kind: { fontSize: 9, color: ACCENT, letterSpacing: 2, marginBottom: 4 },
  number: { fontFamily: 'Helvetica-Bold', fontSize: 15, textAlign: 'right' },
  cancelled: { fontFamily: 'Helvetica-Bold', color: '#b91c1c', marginTop: 4 },
  summary: { flexDirection: 'row', backgroundColor: TINT, borderRadius: 6, padding: 14 },
  billTo: { flex: 1, paddingRight: 16 },
  dates: { width: 110 },
  date: { marginBottom: 8 },
  due: { width: 120, alignItems: 'flex-end' },
  dueValue: { fontFamily: 'Helvetica-Bold', fontSize: 13, color: ACCENT, textAlign: 'right' },
  table: { marginTop: 24 },
  head: {
    flexDirection: 'row',
    paddingBottom: 6,
    borderBottomWidth: 1.5,
    borderColor: ACCENT,
    fontSize: 8,
    color: MUTED,
  },
  row: { flexDirection: 'row', paddingVertical: 9 },
  striped: { backgroundColor: '#fafbfb' },
  description: { flex: 1, paddingRight: 8 },
  quantity: { width: 50, textAlign: 'right' },
  rate: { width: 95, textAlign: 'right' },
  amount: { width: 105, textAlign: 'right' },
  totals: { width: 230, alignSelf: 'flex-end', marginTop: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  amountDue: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1.5,
    borderColor: ACCENT,
    fontFamily: 'Helvetica-Bold',
    fontSize: 12,
  },
});

function PartyLines({ party }: { party: Party }) {
  const cityLine = [party.city, party.state, party.postalCode].filter(Boolean).join(', ');
  const fields = party.taxId
    ? [{ label: 'Tax ID', value: party.taxId }, ...party.customFields]
    : party.customFields;
  return (
    <>
      <Text>{party.address}</Text>
      <Text>{cityLine}</Text>
      <Text>{party.country}</Text>
      {fields.map(({ label, value }, i) => (
        <Text key={i}>
          {label}: {value}
        </Text>
      ))}
    </>
  );
}

function DateBlock({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.date}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.bold}>{formatDateEn(value)}</Text>
    </View>
  );
}

function TotalRow({ label, value, due }: { label: string; value: string; due?: boolean }) {
  return (
    <View style={due ? [s.totalRow, s.amountDue] : s.totalRow}>
      <Text>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

function InvoiceDocument({ invoice }: { invoice: Invoice }) {
  const { issuer, client } = invoice;
  const money = (value: string) => `${invoice.currency} ${formatAmountEn(value)}`;

  return (
    <Document title={invoice.number ?? 'Invoice'}>
      <Page size="A4" style={s.page}>
        <View style={s.stripe} fixed />
        <View style={s.body}>
          <View style={s.header}>
            <View style={s.issuer}>
              {issuer && (
                <>
                  <Text style={s.issuerName}>{issuer.name}</Text>
                  <PartyLines party={issuer} />
                  {issuer.email && <Text style={{ color: ACCENT }}>{issuer.email}</Text>}
                </>
              )}
            </View>
            <View style={s.heading}>
              <Text style={s.kind}>INVOICE</Text>
              <Text style={s.number}>{invoice.number}</Text>
              {invoice.state === 'cancelled' && <Text style={s.cancelled}>CANCELLED</Text>}
            </View>
          </View>

          <View style={s.summary}>
            <View style={s.billTo}>
              <Text style={s.label}>Bill to</Text>
              <Text style={s.bold}>{client.name}</Text>
              <PartyLines party={client} />
            </View>
            <View style={s.dates}>
              <DateBlock label="Issue date" value={invoice.date} />
              <DateBlock label="Due date" value={invoice.dueDate} />
            </View>
            <View style={s.due}>
              <Text style={s.label}>Amount due</Text>
              <Text style={s.dueValue}>{money(invoice.balance)}</Text>
            </View>
          </View>

          <View style={s.table}>
            <View style={s.head}>
              <Text style={s.description}>Item</Text>
              <Text style={s.quantity}>Qty</Text>
              <Text style={s.rate}>Unit price</Text>
              <Text style={s.amount}>Amount ({invoice.currency})</Text>
            </View>
            {invoice.lines.map((line, i) => (
              <View key={line.id} style={i % 2 ? [s.row, s.striped] : s.row} wrap={false}>
                <Text style={s.description}>{line.description}</Text>
                <Text style={s.quantity}>{line.quantity}</Text>
                <Text style={s.rate}>{formatAmountEn(line.rate)}</Text>
                <Text style={s.amount}>{formatAmountEn(line.amount)}</Text>
              </View>
            ))}
          </View>

          <View style={s.totals} wrap={false}>
            <TotalRow label="Total" value={money(invoice.total)} />
            <TotalRow label="Paid" value={money(invoice.paid)} />
            <TotalRow label="Amount due" value={money(invoice.balance)} due />
          </View>
        </View>
      </Page>
    </Document>
  );
}

export function renderInvoicePdf(invoice: Invoice) {
  return renderToBuffer(<InvoiceDocument invoice={invoice} />);
}
