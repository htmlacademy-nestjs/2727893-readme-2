import { Repository } from '@readme/shared-types';
import { UserEntity } from './user.entity';

export abstract class UsersRepository implements Repository<UserEntity> {
  abstract findByEmail(email: string): Promise<UserEntity | null>;
  abstract findById(id: string): Promise<UserEntity | null>;
  abstract findAll(): Promise<UserEntity[]>;
  abstract save(user: UserEntity): Promise<UserEntity>;
  abstract delete(id: string): Promise<boolean>;
}
