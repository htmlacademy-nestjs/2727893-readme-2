import { Injectable } from '@nestjs/common';
import { MemoryRepository } from '@readme/shared-core';
import { FileMetadata } from '@readme/shared-types';

@Injectable()
export class FilesRepository extends MemoryRepository<FileMetadata> {}
