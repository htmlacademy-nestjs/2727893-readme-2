import { ConflictException, Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UsersRepository } from './users.repository';
import { UserEntity } from './user.entity';
import { UserRecord } from './user.schema';

@Injectable()
export class MongoUsersRepository
  extends UsersRepository
  implements OnModuleInit
{
  constructor(
    @InjectModel(UserRecord.name) private readonly model: Model<UserRecord>,
  ) {
    super();
  }

  async onModuleInit(): Promise<void> {
    await this.model.init();
  }

  private toEntity(record: UserRecord): UserEntity {
    return new UserEntity({
      id: record._id,
      email: record.email,
      name: record.name,
      passwordHash: record.passwordHash,
      avatarId: record.avatarId,
      createdAt: record.createdAt,
    });
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const record = await this.model
      .findOne({ email })
      .select('+passwordHash')
      .lean()
      .exec();
    return record ? this.toEntity(record) : null;
  }

  async findById(id: string): Promise<UserEntity | null> {
    const record = await this.model
      .findById(id)
      .select('+passwordHash')
      .lean()
      .exec();
    return record ? this.toEntity(record) : null;
  }

  async findAll(): Promise<UserEntity[]> {
    return (await this.model.find().select('+passwordHash').lean().exec()).map(
      (record) => this.toEntity(record),
    );
  }

  async save(user: UserEntity): Promise<UserEntity> {
    try {
      await this.model
        .findByIdAndUpdate(
          user.id,
          {
            $set: {
              email: user.email,
              name: user.name,
              passwordHash: user.passwordHash,
              avatarId: user.avatarId,
              createdAt: user.createdAt,
            },
          },
          { upsert: true, runValidators: true },
        )
        .exec();
      return user;
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException('Email is already registered');
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    return (await this.model.deleteOne({ _id: id }).exec()).deletedCount > 0;
  }
}
