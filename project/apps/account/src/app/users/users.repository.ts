import { Injectable } from '@nestjs/common';
import { MemoryRepository } from '@readme/shared-core';
import { UserEntity } from './user.entity';

@Injectable()
export class UsersRepository extends MemoryRepository<UserEntity> {
  async findByEmail(email: string): Promise<UserEntity | null> {
    return (
      [...this.records.values()].find((user) => user.email === email) ?? null
    );
  }
}
