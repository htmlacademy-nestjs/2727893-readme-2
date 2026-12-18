import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FileMetadata } from '@readme/shared-types';
import { FilesRepository } from './files.repository';
import { FileRecord } from './file.schema';

@Injectable()
export class MongoFilesRepository extends FilesRepository {
  constructor(
    @InjectModel(FileRecord.name) private readonly model: Model<FileRecord>,
  ) {
    super();
  }
  private toEntity(record: FileRecord): FileMetadata {
    const { _id, ...file } = record;
    return { ...file, id: _id };
  }
  async findById(id: string) {
    const record = await this.model.findById(id).lean().exec();
    return record ? this.toEntity(record) : null;
  }
  async findAll() {
    return (await this.model.find().lean().exec()).map((record) =>
      this.toEntity(record),
    );
  }
  async save(file: FileMetadata) {
    const { id, ...data } = file;
    await this.model
      .updateOne(
        { _id: id },
        { $set: data },
        { upsert: true, runValidators: true },
      )
      .exec();
    return file;
  }
  async delete(id: string) {
    return (await this.model.deleteOne({ _id: id }).exec()).deletedCount > 0;
  }
}
