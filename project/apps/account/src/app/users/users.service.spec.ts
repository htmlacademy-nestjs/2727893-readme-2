import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersRepository } from './users.repository';
import { FileMetadataClient, MemoryRepository } from '@readme/shared-core';
import { ConfigService } from '@nestjs/config';
import { SubscriptionsRepository } from './subscriptions.repository';
import { UserEntity } from './user.entity';

class TestUsersRepository
  extends MemoryRepository<UserEntity>
  implements UsersRepository
{
  async findByEmail(email: string) {
    return (await this.findAll()).find((user) => user.email === email) ?? null;
  }
}

describe('UsersService', () => {
  let service: UsersService;
  let repository: UsersRepository;
  const data = {
    email: 'reader@example.com',
    name: 'Test Reader',
    password: 'secret12',
  };

  beforeEach(() => {
    repository = new TestUsersRepository();
    const subscriptions: SubscriptionsRepository = {
      add: async () => undefined,
      remove: async () => undefined,
      following: async () => [],
      countSubscribers: async () => 0,
    };
    service = new UsersService(
      repository,
      subscriptions,
      new FileMetadataClient(new ConfigService()),
    );
  });

  it('hashes the password and never exposes it in public responses', async () => {
    const user = await service.register(data);
    const stored = await repository.findById(user.id);
    expect(stored?.getPasswordHash()).not.toBe(data.password);
    expect(await stored?.comparePassword(data.password)).toBe(true);
    expect(user).not.toHaveProperty('passwordHash');
    expect(await service.getById(user.id)).not.toHaveProperty('passwordHash');
    expect(await service.login(data)).not.toHaveProperty('passwordHash');
  });

  it('rejects duplicate email and invalid credentials', async () => {
    await service.register(data);
    await expect(service.register(data)).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(
      service.login({ ...data, password: 'wrong123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(
      service.login({ ...data, email: 'unknown@example.com' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
