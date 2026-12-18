import { FileMetadata, Repository } from '@readme/shared-types';

export abstract class FilesRepository implements Repository<FileMetadata> {
  abstract findById(id: string): Promise<FileMetadata | null>;
  abstract findAll(): Promise<FileMetadata[]>;
  abstract save(file: FileMetadata): Promise<FileMetadata>;
  abstract delete(id: string): Promise<boolean>;
}
