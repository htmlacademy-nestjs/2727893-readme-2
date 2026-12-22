import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { newId } from '@readme/shared-core';
import { UserEntity } from './user.entity';
import { UsersRepository } from './users.repository';
import { LoginUserDto, RegisterUserDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  async register(dto: RegisterUserDto) {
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
    return user.toPublic();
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
    return user.toPublic();
  }
}
