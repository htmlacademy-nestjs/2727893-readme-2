import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'subscriptions', versionKey: false })
export class SubscriptionRecord {
  @Prop({ type: String, required: true }) _id!: string;
  @Prop({ required: true }) subscriberId!: string;
  @Prop({ required: true, index: true }) authorId!: string;
  @Prop({ type: Date, default: Date.now }) createdAt!: Date;
}
export const SubscriptionSchema =
  SchemaFactory.createForClass(SubscriptionRecord);
SubscriptionSchema.index({ subscriberId: 1, authorId: 1 }, { unique: true });
