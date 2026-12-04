import { apiHandler, ok } from '@/lib/api';
import { archiveSchema, clientSchema } from '@/dtos/invoice.dto';
import { clientService } from '@/services/client.service';

type Params = { params: Promise<{ id: string }> };

/** With `{ archived }` it archives or restores. Otherwise it edits the data. */
export const PATCH = (req: Request, { params }: Params) =>
  apiHandler(async (req, { householdId }) => {
    const { id } = await params;
    const body = await req.json();
    const archive = archiveSchema.safeParse(body);
    if (archive.success) {
      return ok(await clientService.setArchived(id, archive.data.archived, householdId));
    }
    return ok(await clientService.update(id, clientSchema.parse(body), householdId));
  })(req);
