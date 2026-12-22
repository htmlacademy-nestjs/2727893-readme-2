import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AccessAuthModule } from '@readme/shared-auth';
import { DatabaseModule } from './database.module';
import { FileRecord, FileSchema } from './files/file.schema';
import { MongoFilesRepository } from './files/mongo-files.repository';
import { FilesController } from './files/files.controller';
import { FilesRepository } from './files/files.repository';
import { FilesService } from './files/files.service';

@Module({
  imports: [
    DatabaseModule,
    AccessAuthModule,
    MongooseModule.forFeature([{ name: FileRecord.name, schema: FileSchema }]),
  ],
  controllers: [FilesController],
  providers: [
    { provide: FilesRepository, useClass: MongoFilesRepository },
    FilesService,
  ],
})
export class AppModule {}
