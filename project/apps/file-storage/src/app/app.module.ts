import { Module } from '@nestjs/common';
import { FilesController } from './files/files.controller';
import { FilesRepository } from './files/files.repository';
import { FilesService } from './files/files.service';

@Module({
  controllers: [FilesController],
  providers: [FilesRepository, FilesService],
})
export class AppModule {}
