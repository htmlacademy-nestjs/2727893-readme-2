import { compare, hash } from 'bcrypt';
import { PublicUser, User } from '@readme/shared-types';

export class UserEntity implements User {
  id!: string;
  email!: string;
  name!: string;
  passwordHash!: string;
  avatarId?: string;
  createdAt!: Date;

  constructor(user: User) {
    Object.assign(this, user);
  }

  async setPassword(password: string): Promise<void> {
    this.passwordHash = await hash(password, 10);
  }

  async comparePassword(password: string): Promise<boolean> {
    return compare(password, this.passwordHash);
  }

  getPasswordHash(): string {
    return this.passwordHash;
  }

  toPublic(): PublicUser {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      avatarId: this.avatarId,
      createdAt: this.createdAt,
    };
  }
}
