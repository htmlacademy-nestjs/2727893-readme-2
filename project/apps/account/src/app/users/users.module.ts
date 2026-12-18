import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserRecord, UserSchema } from './user.schema';
import { MongoUsersRepository } from './mongo-users.repository';
import { AccessAuthModule } from '@readme/shared-auth';
import { FileMetadataClient } from '@readme/shared-core';
import { SubscriptionRecord, SubscriptionSchema } from './subscription.schema';
import {
  MongoSubscriptionsRepository,
  SubscriptionsRepository,
} from './subscriptions.repository';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UsersRepository } from './users.repository';

@Module({
  imports: [
    AccessAuthModule,
    MongooseModule.forFeature([
      { name: UserRecord.name, schema: UserSchema },
      { name: SubscriptionRecord.name, schema: SubscriptionSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    { provide: UsersRepository, useClass: MongoUsersRepository },
    FileMetadataClient,
    {
      provide: SubscriptionsRepository,
      useClass: MongoSubscriptionsRepository,
    },
  ],
  exports: [UsersService],
})
export class UsersModule {}
