import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'files', versionKey: false })
export class FileRecord {
  @Prop({ type: String, required: true }) _id!: string;
  @Prop({ required: true }) originalName!: string;
  @Prop({ required: true, enum: ['image/jpeg', 'image/png'] })
  mimeType!: string;
  @Prop({ required: true, min: 0 }) size!: number;
  @Prop({ required: true }) path!: string;
  @Prop({ type: Date, default: Date.now }) createdAt!: Date;
}
export const FileSchema = SchemaFactory.createForClass(FileRecord);
