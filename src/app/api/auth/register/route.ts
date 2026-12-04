import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { registerSchema } from '@/dtos/auth.dto';
import { hashPassword } from '@/lib/password';

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { name, email, password, householdName, householdId } = parsed.data;
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return NextResponse.json({ error: 'No se pudo crear la cuenta' }, { status: 409 });

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      household: householdId
        ? { connect: { id: householdId } }
        : householdName
          ? { create: { name: householdName } }
          : undefined,
    },
  });
  return NextResponse.json({ id: user.id }, { status: 201 });
}
