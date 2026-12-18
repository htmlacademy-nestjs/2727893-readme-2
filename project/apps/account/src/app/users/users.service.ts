import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { newId } from '@readme/shared-core';
import { FileMetadataClient } from '@readme/shared-core';
import { SubscriptionsRepository } from './subscriptions.repository';
import { UserEntity } from './user.entity';
import { UsersRepository } from './users.repository';
import { LoginUserDto, RegisterUserDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly subscriptions: SubscriptionsRepository,
    private readonly files: FileMetadataClient,
  ) {}

  async register(dto: RegisterUserDto) {
    if (dto.avatarId) await this.files.validateImage(dto.avatarId, 500 * 1024);
    if (await this.users.findByEmail(dto.email)) {
      throw new ConflictException('Email is already registered');
    }
    const user = new UserEntity({
      id: newId(),
      email: dto.email,
      name: dto.name,
      avatarId: dto.avatarId,
      passwordHash: '',
      createdAt: new Date(),
    });
    await user.setPassword(dto.password);
    await this.users.save(user);
    return { ...user.toPublic(), subscribersCount: 0 };
  }

  async login(dto: LoginUserDto) {
    const user = await this.users.findByEmail(dto.email);
    if (!user || !(await user.comparePassword(dto.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return user.toPublic();
  }

  async getById(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return {
      ...user.toPublic(),
      subscribersCount: await this.subscriptions.countSubscribers(id),
    };
  }

  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.users.findById(id);
    if (!user || !(await user.comparePassword(currentPassword)))
      throw new UnauthorizedException('Current password is incorrect');
    await user.setPassword(newPassword);
    await this.users.save(user);
  }

  async subscribe(subscriberId: string, authorId: string): Promise<void> {
    if (subscriberId === authorId)
      throw new BadRequestException('Cannot subscribe to yourself');
    if (!(await this.users.findById(authorId)))
      throw new NotFoundException('User not found');
    await this.subscriptions.add(subscriberId, authorId);
  }

  async unsubscribe(subscriberId: string, authorId: string): Promise<void> {
    await this.subscriptions.remove(subscriberId, authorId);
  }
  async following(subscriberId: string): Promise<string[]> {
    return this.subscriptions.following(subscriberId);
  }
}
