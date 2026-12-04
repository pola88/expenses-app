import type { ChangePasswordInput } from '@/dtos/auth.dto';
import { BadRequestError, NotFoundError } from '@/lib/errors';
import { hashPassword, verifyPassword } from '@/lib/password';
import { userRepository } from '@/repositories/user.repository';

export const accountService = {
  async changePassword(userId: string, { currentPassword, newPassword }: ChangePasswordInput) {
    const user = await userRepository.findPasswordHash(userId);
    if (!user?.passwordHash) throw new NotFoundError('Usuario no encontrado');

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestError('La contraseña actual no es correcta');

    await userRepository.updatePasswordHash(userId, await hashPassword(newPassword));
  },
};
