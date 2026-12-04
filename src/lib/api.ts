import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { auth } from '@/lib/auth';
import { BadRequestError, ConflictError, NotFoundError } from '@/lib/errors';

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
      if (e instanceof ZodError) return validationError(e);
      if (e instanceof BadRequestError) return err(e.message, 400);
      if (e instanceof NotFoundError) return err(e.message, 404);
      if (e instanceof ConflictError) return err(e.message, 409);

      console.error('[API Error]', e);
      return err('Error interno del servidor', 500);
    }
  };
}
