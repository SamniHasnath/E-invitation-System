import { Injectable } from '@nestjs/common';
import { Prisma, Role, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** Public-safe view of a user — never includes passwordHash. */
export type SafeUser = Pick<User, 'id' | 'name' | 'email' | 'role' | 'isActive' | 'emailVerified' | 'createdAt'>;

export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  emailVerified: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findSafeById(id: string) {
    return this.prisma.user.findUnique({ where: { id }, select: SAFE_USER_SELECT });
  }

  /** Role is a parameter for internal callers only (seed). Public registration hard-codes CUSTOMER. */
  create(data: { name: string; email: string; passwordHash: string; role: Role; emailVerified?: boolean }) {
    return this.prisma.user.create({
      data: { ...data, email: data.email.trim().toLowerCase(), emailVerifiedAt: data.emailVerified ? new Date() : null },
    });
  }

  toSafe(user: User): SafeUser {
    const { id, name, email, role, isActive, emailVerified, createdAt } = user;
    return { id, name, email, role, isActive, emailVerified, createdAt };
  }
}
