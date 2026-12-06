import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { auth } from '@/lib/auth';
import { BadRequestError, ConflictError, NotFoundError } from '@/lib/errors';
import { apiKeyService } from '@/services/api-key.service';

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function err(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function validationError(error: ZodError) {
  return NextResponse.json(
    { error: 'Validation error', details: error.flatten() },
    { status: 400 }
  );
}

function handleError(e: unknown) {
  if (e instanceof ZodError) return validationError(e);
  if (e instanceof BadRequestError) return err(e.message, 400);
  if (e instanceof NotFoundError) return err(e.message, 404);
  if (e instanceof ConflictError) return err(e.message, 409);

  console.error('[API Error]', e);
  return err('Error interno del servidor', 500);
}

export function apiHandler(
  handler: (req: Request, ctx: { householdId: string; userId: string }) => Promise<NextResponse>
) {
  return async (req: Request) => {
    try {
      const session = await auth();

      if (!session?.user?.id) {
        return err('No autenticado', 401);
      }

      if (!session.user.householdId) {
        return err('Sin household asignado', 403);
      }

      return await handler(req, {
        householdId: session.user.householdId,
        userId: session.user.id,
      });
    } catch (e) {
      return handleError(e);
    }
  };
}

/**
 * Public API wrapper: authenticates with `Authorization: Bearer <key>` (never query string).
 * `householdId` is the owner's current one, resolved on each request; null if they have none.
 */
export function apiKeyHandler(
  handler: (
    req: Request,
    ctx: { householdId: string | null; userId: string }
  ) => Promise<NextResponse>
) {
  return async (req: Request) => {
    try {
      const [scheme, key] = req.headers.get('authorization')?.split(' ') ?? [];
      const owner = scheme === 'Bearer' && key ? await apiKeyService.authenticate(key) : null;
      if (!owner) return err('Invalid API key', 401);

      return await handler(req, owner);
    } catch (e) {
      return handleError(e);
    }
  };
}
