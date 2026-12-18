import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'refresh_sessions', versionKey: false })
export class RefreshSession {
  @Prop({ type: String, required: true }) _id!: string;
  @Prop({ required: true, index: true }) userId!: string;
  @Prop({ required: true }) tokenHash!: string;
  @Prop({ type: Date, required: true, expires: 0 }) expiresAt!: Date;
}
export const RefreshSessionSchema =
  SchemaFactory.createForClass(RefreshSession);
