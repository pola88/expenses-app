import { NextResponse } from 'next/server';
import { apiHandler } from '@/lib/api';
import { ConflictError } from '@/lib/errors';
import { renderInvoicePdf } from '@/lib/pdf/invoice-document';
import { invoiceService } from '@/services/invoice.service';

type Params = { params: Promise<{ id: string }> };

export const GET = (req: Request, { params }: Params) =>
  apiHandler(async (_, { householdId }) => {
    const { id } = await params;
    const invoice = await invoiceService.getById(id, householdId);
    if (!invoice.number || invoice.state === 'draft')
      throw new ConflictError('Emití la factura para descargar el PDF');
    const pdf = await renderInvoicePdf(invoice);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${invoice.number.replaceAll('/', '-')}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  })(req);
