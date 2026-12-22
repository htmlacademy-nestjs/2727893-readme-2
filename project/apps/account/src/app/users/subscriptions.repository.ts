import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SubscriptionRecord } from './subscription.schema';

export abstract class SubscriptionsRepository {
  abstract add(subscriberId: string, authorId: string): Promise<void>;
  abstract remove(subscriberId: string, authorId: string): Promise<void>;
  abstract following(subscriberId: string): Promise<string[]>;
  abstract countSubscribers(authorId: string): Promise<number>;
}

@Injectable()
export class MongoSubscriptionsRepository extends SubscriptionsRepository {
  constructor(
    @InjectModel(SubscriptionRecord.name)
    private readonly model: Model<SubscriptionRecord>,
  ) {
    super();
  }
  async add(subscriberId: string, authorId: string): Promise<void> {
    try {
      await this.model
        .updateOne(
          { _id: `${subscriberId}:${authorId}` },
          { $setOnInsert: { subscriberId, authorId } },
          { upsert: true },
        )
        .exec();
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  }
  async remove(subscriberId: string, authorId: string): Promise<void> {
    await this.model.deleteOne({ subscriberId, authorId }).exec();
  }
  async following(subscriberId: string): Promise<string[]> {
    return (await this.model.find({ subscriberId }).lean().exec()).map(
      (item) => item.authorId,
    );
  }
  async countSubscribers(authorId: string): Promise<number> {
    return this.model.countDocuments({ authorId }).exec();
  }
}
