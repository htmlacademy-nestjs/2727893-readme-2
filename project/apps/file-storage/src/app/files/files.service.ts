import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { resolve } from 'node:path';
import { newId } from '@readme/shared-core';
import { FilesRepository } from './files.repository';

export interface UploadedImage {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

@Injectable()
export class FilesService {
  constructor(private readonly files: FilesRepository) {}

  async upload(file: UploadedImage, kind: 'avatar' | 'photo' = 'photo') {
    if (!file) throw new BadRequestException('Image file is required');
    const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const isPng = file.buffer.subarray(0, 8).equals(png);
    const isJpeg = file.buffer
      .subarray(0, 3)
      .equals(Buffer.from([255, 216, 255]));
    const mimeType = isPng ? 'image/png' : isJpeg ? 'image/jpeg' : null;
    if (!mimeType || file.mimetype !== mimeType) {
      throw new BadRequestException('Only JPEG and PNG images are supported');
    }
    const limit = kind === 'avatar' ? 500 * 1024 : 1024 * 1024;
    if (file.buffer.length > limit)
      throw new BadRequestException(`Maximum image size is ${limit} bytes`);
    const id = newId();
    const directory = resolve(process.env.UPLOAD_DIR ?? 'uploads');
    await mkdir(directory, { recursive: true });
    const path = resolve(directory, `${id}.${isPng ? 'png' : 'jpg'}`);
    await writeFile(path, file.buffer, { flag: 'wx' });
    await this.files.save({
      id,
      originalName: file.originalname,
      mimeType,
      size: file.buffer.length,
      path,
      createdAt: new Date(),
    });
    return this.getById(id);
  }

  async download(id: string) {
    const file = await this.files.findById(id);
    if (!file) throw new NotFoundException('File not found');
    return new StreamableFile(createReadStream(file.path), {
      type: file.mimeType,
      length: file.size,
    });
  }

  async getById(id: string) {
    const file = await this.files.findById(id);
    if (!file) throw new NotFoundException('File not found');
    const { id: fileId, originalName, mimeType, size, createdAt } = file;
    return { id: fileId, originalName, mimeType, size, createdAt };
  }
}
